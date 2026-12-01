import "server-only";
import type { Database } from "@/db";
import { normalizePhone, phoneLabel } from "@/domain/booking";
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
import { type ReplyMarkup, shareContactKeyboard } from "./telegram";

/*
 * The receipt part of the Telegram bot: linking a chat (deep link or shared
 * contact) and unlinking it. Everything else goes to the chat brain.
 */

export type BotReply = { text: string; markup?: ReplyMarkup };

const STOP_HINT = "Mau berhenti? Ketik /stop.";
const SHARE_LABEL = "Bagikan nomor HP";
const close: ReplyMarkup = { remove_keyboard: true };

/** "/start <payload>" or "/struk". */
export async function onStart(
  db: Database,
  chatId: string,
  payload: string,
  siteUrl: string,
): Promise<BotReply> {
  const chat = { channel: "telegram" as const, chatId };
  if (payload === "struk") {
    return {
      text: "Biar struk dikirim ke sini tiap selesai bayar, bagikan nomor HP-mu lewat tombol di bawah. Pakai nomor yang sama dengan yang Kakak kasih ke kasir.",
      markup: shareContactKeyboard(SHARE_LABEL),
    };
  }

  const target = readLinkToken(payload);
  if (target?.kind === "booking") {
    const owner = await bookingOwner(db, target.id);
    if (owner) {
      await linkBooking(db, chat, target.id);
      const done = owner.entryId ? await visitReceipt(db, owner.entryId, siteUrl) : null;
      if (done) return { text: `Sip, Kak ${owner.name}. Ini struknya:\n\n${done.text}` };
      return {
        text: `Sip, Kak ${owner.name}. Struk kunjungan ini dikirim ke sini setelah selesai bayar.\n\n${STOP_HINT}`,
      };
    }
  }
  if (target?.kind === "member") {
    const member = await memberContact(db, target.id);
    if (member) {
      await linkPhone(db, chat, member.phone);
      return {
        text: `Sip, Kak ${member.name}. Tiap selesai bayar, struk dan poinmu dikirim ke sini.\n\n${STOP_HINT}`,
      };
    }
  }
  return {
    text: "Link-nya sudah tidak berlaku. Buka lagi dari tiket atau kartu member, atau ketik /struk untuk sambung pakai nomor HP.",
  };
}

/** A shared contact: link the chat to the sender's own number. */
export async function onContact(
  db: Database,
  chatId: string,
  contact: { phone: string; own: boolean },
  siteUrl: string,
  now: Date,
): Promise<BotReply> {
  if (!contact.own) {
    return {
      text: "Itu nomor orang lain. Bagikan nomor Kakak sendiri lewat tombol di bawah, ya.",
      markup: shareContactKeyboard(SHARE_LABEL),
    };
  }
  const phone = normalizePhone(contact.phone);
  if (!phone) {
    return { text: "Nomor ini belum bisa dipakai. Struk cuma bisa ke nomor HP Indonesia.", markup: close };
  }
  await linkPhone(db, { channel: "telegram", chatId }, phone);
  const owner = await phoneOwner(db, phone, now);
  const hello = owner ? `Sip, Kak ${owner.name}.` : "Sip.";
  const linked = `${hello} Nomor ${phoneLabel(phone)} sudah tersambung. Tiap selesai bayar di kasir, struknya dikirim ke sini.`;
  const today = owner?.todayEntryId ? await visitReceipt(db, owner.todayEntryId, siteUrl) : null;
  return {
    text: today ? `${linked}\n\nIni struk hari ini:\n\n${today.text}` : `${linked}\n\n${STOP_HINT}`,
    markup: close,
  };
}

/** "/stop". */
export async function onStop(db: Database, chatId: string): Promise<BotReply> {
  const removed = await unlinkChat(db, { channel: "telegram", chatId });
  return {
    text: removed
      ? "Oke, struk tidak dikirim ke sini lagi. Ketik /struk kalau mau sambung lagi."
      : "Chat ini memang belum menerima struk. Ketik /struk untuk mulai.",
    markup: close,
  };
}
