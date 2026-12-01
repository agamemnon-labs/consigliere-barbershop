import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";

/*
 * Telegram channel. Telegram calls our webhook with each update; we answer the
 * message in the webhook's own response (a `sendMessage` method body), so a normal
 * reply needs no outbound call at all. Only private chats are answered. Receipts
 * are the one thing sent on our own initiative (`sendTelegramMessage`).
 */

export type TelegramMessage =
  | { kind: "text"; chatId: string; text: string }
  /** "/start <payload>" from a deep link, or "/struk" (payload "struk"). */
  | { kind: "start"; chatId: string; payload: string }
  /** "/stop": no more receipts in this chat. */
  | { kind: "stop"; chatId: string }
  /** A shared contact. `own` is true only when it is the sender's own number. */
  | { kind: "contact"; chatId: string; phone: string; own: boolean };

/** The one message worth answering in an update, or null. Exported for tests. */
export function readUpdate(update: unknown): TelegramMessage | null {
  if (!update || typeof update !== "object") return null;
  const message = (update as { message?: unknown }).message;
  if (!message || typeof message !== "object") return null;
  const m = message as {
    text?: unknown;
    chat?: { id?: unknown; type?: unknown };
    from?: { id?: unknown };
    contact?: { phone_number?: unknown; user_id?: unknown };
  };
  if (m.chat?.type !== "private") return null;
  if (typeof m.chat.id !== "number" && typeof m.chat.id !== "string") return null;
  const chatId = String(m.chat.id);

  if (m.contact && typeof m.contact.phone_number === "string") {
    const own = m.contact.user_id !== undefined && m.contact.user_id === m.from?.id;
    return { kind: "contact", chatId, phone: m.contact.phone_number, own };
  }
  if (typeof m.text !== "string") return null;
  const command = /^\/(\w+)(?:@\w+)?(?:\s+(\S+))?/.exec(m.text.trim());
  if (command?.[1] === "start") {
    // A bare "/start" is someone opening the bot for the first time: greet them.
    return command[2]
      ? { kind: "start", chatId, payload: command[2] }
      : { kind: "text", chatId, text: "halo" };
  }
  if (command?.[1] === "struk") return { kind: "start", chatId, payload: "struk" };
  if (command?.[1] === "stop") return { kind: "stop", chatId };
  return { kind: "text", chatId, text: m.text };
}

/** Constant-time check of the X-Telegram-Bot-Api-Secret-Token header. */
export function secretMatches(header: string | null, expected: string): boolean {
  if (!header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The webhook response body that makes Telegram send our reply. */
export function replyBody(chatId: string, text: string, markup?: ReplyMarkup) {
  return {
    method: "sendMessage",
    chat_id: chatId,
    text,
    link_preview_options: { is_disabled: true },
    ...(markup ? { reply_markup: markup } : {}),
  };
}

export type ReplyMarkup =
  | {
      keyboard: { text: string; request_contact?: boolean }[][];
      one_time_keyboard?: boolean;
      resize_keyboard?: boolean;
    }
  | { remove_keyboard: true };

/** A one-button keyboard that shares the sender's own phone number. */
export function shareContactKeyboard(label: string): ReplyMarkup {
  return {
    keyboard: [[{ text: label, request_contact: true }]],
    one_time_keyboard: true,
    resize_keyboard: true,
  };
}

export function telegramConfigured(): boolean {
  const e = env();
  return Boolean(e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_WEBHOOK_SECRET);
}

export class TelegramError extends Error {
  override name = "TelegramError";
}

async function call<T>(method: string, body: object, fetchImpl: typeof fetch = fetch): Promise<T> {
  const token = env().TELEGRAM_BOT_TOKEN;
  if (!token) throw new TelegramError("TELEGRAM_BOT_TOKEN belum diisi.");
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    description?: string;
  } | null;
  if (!json?.ok) throw new TelegramError(json?.description ?? `Telegram menjawab ${res.status}`);
  return json.result as T;
}

/** Points the bot at this deployment's webhook. Safe to run again. */
export async function connectWebhook(origin: string, fetchImpl?: typeof fetch): Promise<string> {
  const secret = env().TELEGRAM_WEBHOOK_SECRET;
  if (!secret) throw new TelegramError("TELEGRAM_WEBHOOK_SECRET belum diisi.");
  const url = `${origin}/api/telegram`;
  if (!url.startsWith("https://")) throw new TelegramError("Telegram butuh alamat https.");
  await call(
    "setWebhook",
    { url, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true },
    fetchImpl,
  );
  return url;
}

/** Sends one message outside a webhook reply (a receipt). Returns Telegram's message id. */
export async function sendTelegramMessage(
  chatId: string,
  text: string,
  fetchImpl?: typeof fetch,
): Promise<string> {
  const { method: _, ...body } = replyBody(chatId, text);
  const sent = await call<{ message_id: number }>("sendMessage", body, fetchImpl);
  return String(sent.message_id);
}

export type WebhookStatus = {
  url: string;
  pending: number;
  lastError: string | null;
  username: string | null;
};

/** What Telegram has on file for the bot, or null when the bot isn't configured. */
export async function webhookStatus(fetchImpl?: typeof fetch): Promise<WebhookStatus | null> {
  if (!env().TELEGRAM_BOT_TOKEN) return null;
  const [info, me] = await Promise.all([
    call<{ url: string; pending_update_count: number; last_error_message?: string }>(
      "getWebhookInfo",
      {},
      fetchImpl,
    ),
    call<{ username?: string }>("getMe", {}, fetchImpl),
  ]);
  return {
    url: info.url,
    pending: info.pending_update_count,
    lastError: info.last_error_message ?? null,
    username: me.username ?? null,
  };
}
