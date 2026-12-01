import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { type Database, schema as s } from "@/db";
import { phoneLabel } from "@/domain/booking";
import { chatIdOfPhone, isStale, phoneOfChatId, readCommand, replyAllowed } from "@/domain/whatsapp-bot";
import {
  bookingOwner,
  linkBooking,
  linkPhone,
  memberContact,
  phoneOwner,
  readLinkToken,
  unlinkChat,
  visitReceipt,
} from "@/server/receipts";
import { type Answer, ask } from "./answer";
import { replyLikeHuman, type WahaClient, type WahaMessage } from "./waha";

/*
 * One incoming WhatsApp message, start to finish: who sent it, whether it is a
 * receipt command (STRUK, STOP) or a question for the chat brain, and the reply,
 * sent at a human pace. Runs after the webhook has already answered WAHA.
 */

const STOP_HINT = "Mau berhenti? Ketik STOP.";
const MEDIA_REPLY = "Maaf, Kak, aku baru bisa baca pesan teks. Tulis pertanyaannya, ya.";

type Deps = {
  client: WahaClient;
  now: Date;
  siteUrl: string;
  perHour: number;
  /** When not empty, only these numbers (62…) get answers; everyone else gets silence. */
  answerOnly?: Set<string>;
  /** Swappable for tests. */
  ask?: typeof ask;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
};

export type Handled =
  | { kind: "ignored"; why: "stale" | "empty" | "duplicate" | "brake" | "limit" | "not_listed" }
  | { kind: "replied"; text: string };

export async function handleWhatsApp(db: Database, msg: WahaMessage, deps: Deps): Promise<Handled> {
  const { client, now } = deps;
  if (isStale(msg.sentAt, now)) return { kind: "ignored", why: "stale" };

  // WhatsApp may hide the number behind a "…@lid" id; WAHA can usually tell us the number.
  let phone = phoneOfChatId(msg.from);
  if (!phone && msg.from.endsWith("@lid")) {
    try {
      const pn = await client.phoneOfLid(msg.from);
      phone = pn ? phoneOfChatId(pn) : null;
    } catch {
      phone = null;
    }
  }
  if (deps.answerOnly?.size && !(phone && deps.answerOnly.has(phone)))
    return { kind: "ignored", why: "not_listed" };

  // One id per person in our records, whichever id WhatsApp used this time.
  const chatId = phone ? chatIdOfPhone(phone) : msg.from;
  const chat = { channel: "whatsapp" as const, chatId };

  const text = msg.text.trim();
  if (!text && !msg.hasMedia) return { kind: "ignored", why: "empty" };

  // WAHA retries a webhook it thinks failed: a message we already logged is never answered twice.
  if (await seenBefore(db, msg.id)) return { kind: "ignored", why: "duplicate" };

  // The brake: a flooding chat (or another bot) and a busy hour both get silence.
  if (!(await underBrake(db, chatId, now, deps.perHour))) return { kind: "ignored", why: "brake" };

  let reply: string;
  const command = text ? readCommand(text) : null;
  if (!text) {
    reply = MEDIA_REPLY;
    await record(db, chatId, msg.id, "[media]", reply, now);
  } else if (command?.kind === "stop") {
    const removed = await unlinkChat(db, chat);
    reply = removed
      ? "Oke, struk tidak dikirim ke sini lagi. Ketik STRUK kalau mau sambung lagi."
      : "Chat ini memang belum menerima struk. Ketik STRUK untuk mulai.";
    await record(db, chatId, msg.id, "STOP", reply, now);
  } else if (command?.kind === "link") {
    reply = await onLink(db, chat, command.token, phone, deps.siteUrl, now);
    // The signed code stays out of the log.
    await record(db, chatId, msg.id, "STRUK", reply, now);
  } else {
    const answer: Answer = await (deps.ask ?? ask)(db, {
      channel: "whatsapp",
      chatId,
      text,
      now,
      siteUrl: deps.siteUrl,
      externalId: msg.id,
    });
    // Past the daily limit the bot stays quiet instead of repeating itself.
    if (answer.brain === "limit") return { kind: "ignored", why: "limit" };
    reply = answer.text;
  }

  await replyLikeHuman(client, msg.from, reply, { sleep: deps.sleep, random: deps.random });
  return { kind: "replied", text: reply };
}

async function onLink(
  db: Database,
  chat: { channel: "whatsapp"; chatId: string },
  token: string | null,
  phone: string | null,
  siteUrl: string,
  now: Date,
): Promise<string> {
  if (token) {
    const target = readLinkToken(token);
    if (target?.kind === "booking") {
      const owner = await bookingOwner(db, target.id);
      if (owner) {
        await linkBooking(db, chat, target.id);
        const done = owner.entryId ? await visitReceipt(db, owner.entryId, siteUrl) : null;
        if (done) return `Sip, Kak ${owner.name}. Ini struknya:\n\n${done.text}`;
        return `Sip, Kak ${owner.name}. Struk kunjungan ini dikirim ke sini setelah selesai bayar.\n\n${STOP_HINT}`;
      }
    }
    if (target?.kind === "member") {
      const member = await memberContact(db, target.id);
      if (member) {
        await linkPhone(db, chat, member.phone);
        return `Sip, Kak ${member.name}. Tiap selesai bayar, struk dan poinmu dikirim ke sini.\n\n${STOP_HINT}`;
      }
    }
    return "Kodenya sudah tidak berlaku. Buka lagi dari tiket atau kartu member, atau ketik STRUK untuk sambung pakai nomor WhatsApp ini.";
  }

  // Plain "STRUK": WhatsApp itself vouches for the sender's number, so link that.
  if (!phone) {
    return "Nomor WhatsApp ini belum kebaca sistem kami. Tekan Kirim struk ke WhatsApp dari tiket atau kartu member, ya.";
  }
  await linkPhone(db, chat, phone);
  const owner = await phoneOwner(db, phone, now);
  const hello = owner ? `Sip, Kak ${owner.name}.` : "Sip.";
  const linked = `${hello} Nomor ${phoneLabel(phone)} sudah tersambung. Tiap selesai bayar di kasir, struknya dikirim ke sini.`;
  const today = owner?.todayEntryId ? await visitReceipt(db, owner.todayEntryId, siteUrl) : null;
  return today ? `${linked}\n\nIni struk hari ini:\n\n${today.text}` : `${linked}\n\n${STOP_HINT}`;
}

/** Writes a command and its reply to the chat log, like the brain does for questions. */
async function record(
  db: Database,
  chatId: string,
  externalId: string,
  userText: string,
  reply: string,
  now: Date,
) {
  await db.insert(s.chatMessages).values([
    { channel: "whatsapp", chatId, role: "user", body: userText, externalId, createdAt: now },
    {
      channel: "whatsapp",
      chatId,
      role: "bot",
      body: reply,
      brain: "rules",
      createdAt: new Date(now.getTime() + 1),
    },
  ]);
}

async function seenBefore(db: Database, externalId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: s.chatMessages.id })
    .from(s.chatMessages)
    .where(and(eq(s.chatMessages.channel, "whatsapp"), eq(s.chatMessages.externalId, externalId)))
    .limit(1);
  return Boolean(row);
}

async function underBrake(db: Database, chatId: string, now: Date, perHour: number): Promise<boolean> {
  const minuteAgo = new Date(now.getTime() - 60_000);
  const hourAgo = new Date(now.getTime() - 3_600_000);
  const [[mine], [all]] = await Promise.all([
    db
      .select({ n: count() })
      .from(s.chatMessages)
      .where(
        and(
          eq(s.chatMessages.channel, "whatsapp"),
          eq(s.chatMessages.chatId, chatId),
          eq(s.chatMessages.role, "user"),
          gte(s.chatMessages.createdAt, minuteAgo),
        ),
      ),
    db
      .select({ n: count() })
      .from(s.chatMessages)
      .where(
        and(
          eq(s.chatMessages.channel, "whatsapp"),
          eq(s.chatMessages.role, "bot"),
          gte(s.chatMessages.createdAt, hourAgo),
        ),
      ),
  ]);
  return replyAllowed({ chatLastMinute: mine?.n ?? 0, allLastHour: all?.n ?? 0, perHour });
}
