import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gte, isNull, or } from "drizzle-orm";
import { brand } from "@/config/brand";
import { type Database, schema as s } from "@/db";
import type { Method } from "@/domain/checkout";
import { ledgerTotal } from "@/domain/membership";
import {
  type LinkTarget,
  linkSubject,
  paidParts,
  parseLinkSubject,
  type ReceiptFacts,
  receiptText,
} from "@/domain/receipt";
import { shortDate } from "@/domain/schedule";
import { shopClock, shopDate, shopDayStart } from "@/domain/time";
import { linkMessage } from "@/domain/whatsapp-bot";
import { telegramConfigured } from "./chat/telegram";
import { wahaNumber, waMeLink } from "./chat/waha";
import { getReceipt } from "./checkout";
import { authSecret } from "./env";

/*
 * Receipts in chat. A customer links a chat to a booking (deep link on the ticket
 * page), to their member card's phone (deep link on the card) or to the phone they
 * share in Telegram. When a visit ends, every linked chat gets the receipt through
 * the outbox, so the admin log shows it and a later WhatsApp adapter can reuse it.
 */

export type ChatChannel = "telegram" | "whatsapp";

/* ── Deep-link tokens ─────────────────────────────────────────────────── */

const SIG_LENGTH = 16;

function sign(subject: string): string {
  return createHmac("sha256", authSecret())
    .update(`chat-link:${subject}`)
    .digest("base64url")
    .slice(0, SIG_LENGTH);
}

/** A signed `/start` payload (49 characters of A-Z a-z 0-9 _ -, under Telegram's 64). */
export function linkToken(target: LinkTarget): string {
  const subject = linkSubject(target);
  return `${subject}${sign(subject)}`;
}

/** The target a payload points at, or null when it is unsigned, forged or not a link. */
export function readLinkToken(token: string): LinkTarget | null {
  const subject = token.slice(0, 33);
  const target = parseLinkSubject(subject);
  if (!target) return null;
  const given = Buffer.from(token.slice(33));
  const expected = Buffer.from(sign(subject));
  return given.length === expected.length && timingSafeEqual(given, expected) ? target : null;
}

/** The t.me link that opens the bot and links the chat to this target. */
export function telegramLink(target: LinkTarget | "struk"): string {
  const payload = target === "struk" ? "struk" : linkToken(target);
  return `https://t.me/${brand.telegramBot}?start=${payload}`;
}

/** Where the "send my receipt" buttons point, per channel; null for a channel that is off. */
export function receiptTargets(target: LinkTarget): { whatsapp: string | null; telegram: string | null } {
  const number = wahaNumber();
  return {
    whatsapp: number ? waMeLink(number, linkMessage(linkToken(target))) : null,
    telegram: telegramConfigured() ? telegramLink(target) : null,
  };
}

/* ── Links ────────────────────────────────────────────────────────────── */

type Chat = { channel: ChatChannel; chatId: string };

export async function linkBooking(db: Database, chat: Chat, bookingId: string) {
  await db
    .insert(s.chatLinks)
    .values({ ...chat, bookingId })
    .onConflictDoNothing();
}

export async function linkPhone(db: Database, chat: Chat, phone: string) {
  await db
    .insert(s.chatLinks)
    .values({ ...chat, phone })
    .onConflictDoNothing();
}

/** "/stop": the chat gets no more receipts. Returns how many links were removed. */
export async function unlinkChat(db: Database, chat: Chat): Promise<number> {
  const removed = await db
    .delete(s.chatLinks)
    .where(and(eq(s.chatLinks.channel, chat.channel), eq(s.chatLinks.chatId, chat.chatId)))
    .returning({ id: s.chatLinks.id });
  return removed.length;
}

/** The customer behind a booking: first name and the visit's queue entry, if it has one yet. */
export async function bookingOwner(db: Database, bookingId: string) {
  const [row] = await db
    .select({ name: s.customers.name, entryId: s.queueEntries.id })
    .from(s.bookings)
    .innerJoin(s.customers, eq(s.bookings.customerId, s.customers.id))
    .leftJoin(s.queueEntries, eq(s.queueEntries.bookingId, s.bookings.id))
    .where(eq(s.bookings.id, bookingId));
  return row ? { name: firstName(row.name), entryId: row.entryId } : null;
}

/** A member's first name and phone, for linking their card. */
export async function memberContact(db: Database, memberId: string) {
  const [row] = await db
    .select({ name: s.customers.name, phone: s.customers.phone })
    .from(s.members)
    .innerJoin(s.customers, eq(s.members.customerId, s.customers.id))
    .where(eq(s.members.id, memberId));
  return row?.phone ? { name: firstName(row.name), phone: row.phone } : null;
}

/** Who owns a phone number (first name), and their last finished visit today, if any. */
export async function phoneOwner(db: Database, phone: string, now: Date) {
  const [customer] = await db
    .select({ id: s.customers.id, name: s.customers.name })
    .from(s.customers)
    .where(eq(s.customers.phone, phone));
  if (!customer) return null;
  const [visit] = await db
    .select({ id: s.queueEntries.id })
    .from(s.queueEntries)
    .where(
      and(
        eq(s.queueEntries.customerId, customer.id),
        eq(s.queueEntries.status, "done"),
        gte(s.queueEntries.finishedAt, shopDayStart(shopDate(now))),
      ),
    )
    .orderBy(desc(s.queueEntries.finishedAt))
    .limit(1);
  return { name: firstName(customer.name), todayEntryId: visit?.id ?? null };
}

/* ── The receipt ──────────────────────────────────────────────────────── */

export type VisitReceipt = {
  facts: ReceiptFacts;
  text: string;
  /** Who should get it: chats linked to this booking or this phone. */
  bookingId: string | null;
  phone: string | null;
};

/**
 * The receipt for one finished visit: the counter bill, the online prepayment, or
 * both (an online booking with extras billed at the counter). Null until the visit
 * is done and paid.
 */
export async function visitReceipt(
  db: Database,
  entryId: string,
  siteUrl: string,
): Promise<VisitReceipt | null> {
  const [row] = await db
    .select({ entry: s.queueEntries, branch: s.branches.name, barber: s.barbers.name })
    .from(s.queueEntries)
    .innerJoin(s.branches, eq(s.queueEntries.branchId, s.branches.id))
    .innerJoin(s.barbers, eq(s.queueEntries.barberId, s.barbers.id))
    .where(eq(s.queueEntries.id, entryId));
  if (row?.entry.status !== "done") return null;
  const { entry } = row;

  const [txRow] = await db
    .select({ id: s.transactions.id })
    .from(s.transactions)
    .where(eq(s.transactions.queueEntryId, entry.id));
  const counter = txRow ? await getReceipt(db, txRow.id) : null;
  const [booking] = entry.bookingId
    ? await db
        .select()
        .from(s.bookings)
        .where(and(eq(s.bookings.id, entry.bookingId), eq(s.bookings.status, "paid")))
    : [];
  if (!counter && !booking) return null;

  const customerId = counter?.tx.customerId ?? entry.customerId;
  const [customer] = customerId
    ? await db
        .select({ name: s.customers.name, phone: s.customers.phone, memberId: s.members.id })
        .from(s.customers)
        .leftJoin(s.members, eq(s.members.customerId, s.customers.id))
        .where(eq(s.customers.id, customerId))
    : [];
  const memberId = counter?.tx.memberId ?? customer?.memberId ?? null;
  const points = memberId
    ? ledgerTotal(
        await db
          .select({ delta: s.pointLedger.delta })
          .from(s.pointLedger)
          .where(eq(s.pointLedger.memberId, memberId)),
      )
    : 0;

  // Points for the online part are written on their own row when the visit ends without a counter bill.
  const onlineEarned =
    memberId && booking
      ? ledgerTotal(
          await db
            .select({ delta: s.pointLedger.delta })
            .from(s.pointLedger)
            .where(and(eq(s.pointLedger.bookingId, booking.id), isNull(s.pointLedger.transactionId))),
        )
      : 0;

  const at = counter?.tx.createdAt ?? entry.finishedAt ?? booking?.paidAt ?? new Date();
  const prepaid = booking?.amount ?? 0;
  const fromBalance = booking?.paidWithBalance ? prepaid : 0;
  const facts: ReceiptFacts = {
    brandName: brand.name,
    name: customer ? firstName(customer.name) : (entry.displayName ?? null),
    branch: row.branch,
    barber: row.barber,
    when: `${shortDate(shopDate(at))}, ${shopClock(at)}`,
    items: [
      ...(booking?.services ?? []).map((i) => ({ name: i.name, price: i.price })),
      ...(counter?.tx.items ?? []).map((i) => ({ name: i.name, price: i.price })),
    ],
    discounts: counter?.tx.discounts ?? 0,
    pointsRedeemed: counter?.pointsRedeemed ?? 0,
    total: prepaid + (counter?.tx.total ?? 0),
    paid: paidParts({
      method: (counter?.tx.method as Method | undefined) ?? null,
      counterTotal: (counter?.tx.total ?? 0) + fromBalance,
      creditUsed: counter?.creditUsed ?? 0,
      balanceUsed: (counter?.balanceUsed ?? 0) + fromBalance,
      online: prepaid - fromBalance,
    }),
    member: memberId ? { earned: (counter?.pointsEarned ?? 0) + onlineEarned, points } : null,
    url: counter ? `${siteUrl}/struk/${counter.tx.id}` : `${siteUrl}/tiket/${booking?.id}`,
  };
  return {
    facts,
    text: receiptText(facts),
    bookingId: entry.bookingId,
    phone: customer?.phone ?? null,
  };
}

/**
 * Writes the receipt for a finished visit to the outbox, once per linked chat.
 * Returns the outbox ids to deliver; empty when nobody asked for it.
 */
export async function queueVisitReceipt(db: Database, entryId: string, siteUrl: string): Promise<string[]> {
  const receipt = await visitReceipt(db, entryId, siteUrl);
  if (!receipt) return [];
  const targets = [
    receipt.bookingId ? eq(s.chatLinks.bookingId, receipt.bookingId) : null,
    receipt.phone ? eq(s.chatLinks.phone, receipt.phone) : null,
  ].filter((x) => x !== null);
  if (targets.length === 0) return [];
  const links = await db
    .select({ channel: s.chatLinks.channel, chatId: s.chatLinks.chatId })
    .from(s.chatLinks)
    .where(or(...targets));
  // One receipt per chat, even when it is linked to both the booking and the phone.
  const chats = new Map<string, Chat>();
  for (const link of links) {
    chats.set(`${link.channel}:${link.chatId}`, {
      channel: link.channel as ChatChannel,
      chatId: link.chatId,
    });
  }
  if (chats.size === 0) return [];
  const rows = await db
    .insert(s.outbox)
    .values(
      [...chats.values()].map((chat) => ({
        channel: chat.channel,
        kind: "receipt",
        to: chat.chatId,
        body: receipt.text,
        status: "pending" as const,
      })),
    )
    .returning({ id: s.outbox.id });
  return rows.map((r) => r.id);
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0]?.slice(0, 20) ?? name;
}
