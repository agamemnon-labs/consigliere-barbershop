/**
 * Rules for the WhatsApp chatbot that runs through WAHA (an unofficial WhatsApp Web
 * gateway). A number on WhatsApp Web gets banned when it behaves like a spammer, so
 * the bot only ever answers people who wrote first, reads before it types, types at
 * a human pace and keeps a brake on how much it sends. Pure functions.
 */
import { normalizePhone } from "./booking";

/* ── Chat ids ─────────────────────────────────────────────────────────── */

/** A one-to-one chat: a phone id (…@c.us) or WhatsApp's hidden id (…@lid). Groups, Status and channels are not. */
export function isDirectChat(chatId: string): boolean {
  return /^\d{5,20}@(c\.us|lid)$/.test(chatId);
}

/** "6281234567890@c.us" → "6281234567890" when it is an Indonesian mobile number. */
export function phoneOfChatId(chatId: string): string | null {
  const match = /^(\d+)@(c\.us|s\.whatsapp\.net)$/.exec(chatId);
  return match?.[1] ? normalizePhone(match[1]) : null;
}

/** The chat id WhatsApp knows a phone by. */
export function chatIdOfPhone(phone: string): string {
  return `${phone}@c.us`;
}

/**
 * A WhatsApp chat id for staff screens, with the middle hidden: "0812-••••-7890".
 * Hidden ids (…@lid) show only their last four digits.
 */
export function maskChatId(chatId: string): string {
  const phone = phoneOfChatId(chatId) ?? normalizePhone(chatId);
  if (phone) {
    const local = `0${phone.slice(2)}`;
    return `${local.slice(0, 4)}-••••-${local.slice(-4)}`;
  }
  const digits = chatId.replace(/\D/g, "");
  return `••••${digits.slice(-4)}`;
}

/* ── Commands ─────────────────────────────────────────────────────────── */

export type WhatsAppCommand =
  /** "STRUK", or the prefilled message from a ticket or member card that carries a signed code. */
  { kind: "link"; token: string | null } | { kind: "stop" };

/** The prefilled message the "Kirim struk ke WhatsApp" button opens. */
export function linkMessage(token: string): string {
  return `STRUK ${token}`;
}

/** A receipt command in a message, or null when it is a normal chat message. */
export function readCommand(text: string): WhatsAppCommand | null {
  const t = text.trim();
  if (/^\/?(stop|berhenti)( struk)?$/i.test(t)) return { kind: "stop" };
  const link = /^\/?struk(?:\s+([A-Za-z0-9_-]{40,80}))?$/i.exec(t);
  if (link) return { kind: "link", token: link[1] ?? null };
  return null;
}

/* ── Pace ─────────────────────────────────────────────────────────────── */

/** Answering a message more than this late (WAHA catching up after a restart) would only confuse. */
export const STALE_AFTER_SECONDS = 10 * 60;

export function isStale(sentAtSeconds: number, now: Date): boolean {
  return now.getTime() / 1000 - sentAtSeconds > STALE_AFTER_SECONDS;
}

/**
 * How long the bot "types" before a reply of this length: about a fast thumb's pace,
 * between 1.5 and 7 seconds, never the same twice. `random` is 0..1.
 */
export function typingDelayMs(replyLength: number, random: number): number {
  const base = Math.min(7000, Math.max(1500, 900 + replyLength * 30));
  const jitter = 0.8 + random * 0.4;
  return Math.round(Math.min(7000, Math.max(1500, base * jitter)));
}

/** A pause between reading a message and starting to type: 0.6 to 1.8 seconds. */
export function readDelayMs(random: number): number {
  return Math.round(600 + random * 1200);
}

/** One chat sending this many messages within a minute is a flood (or another bot): stop answering it for now. */
export const FLOOD_PER_MINUTE = 6;

/**
 * Whether the bot may answer one more message. `chatLastMinute` counts this chat's
 * answered messages in the last minute; `allLastHour` counts every WhatsApp reply in
 * the last hour.
 */
export function replyAllowed(load: {
  chatLastMinute: number;
  allLastHour: number;
  perHour: number;
}): boolean {
  return load.chatLastMinute < FLOOD_PER_MINUTE && load.allLastHour < load.perHour;
}
