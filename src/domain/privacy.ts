import { normalizePhone } from "./booking.ts";

/*
 * Masking for logs and lists that show what customers typed or where messages went.
 * The public demo lets anyone open the back office, so anything a real person sent
 * (the Telegram bot, later WhatsApp) must never show a whole number or address there.
 */

/** "0812-••••-7890": enough for staff to recognise a number, not enough to use it. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
  if (local.length < 8) return "••••";
  return `${local.slice(0, 4)}-••••-${local.slice(-4)}`;
}

/** "••••5821": a chat id (Telegram user id) reduced to its last digits. */
export function maskId(id: string): string {
  return `••••${id.slice(-4)}`;
}

const PHONE_LIKE = /(?:\+?62|\b0)[\s-]?8[\d\s.-]{7,16}\d/g;
const EMAIL = /[\w.+-]+@([\w-]+\.[\w.-]+)/g;
const CODE = /\b\d{6}\b/g;

/** A message body with phone numbers, email addresses and 6-digit codes hidden. */
export function redactContacts(text: string): string {
  return text
    .replace(PHONE_LIKE, (m) => (normalizePhone(m) ? maskPhone(m) : m))
    .replace(EMAIL, (_m, domain: string) => `•••@${domain}`)
    .replace(CODE, "••••••");
}
