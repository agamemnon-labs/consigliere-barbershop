import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isDirectChat, readDelayMs, typingDelayMs } from "@/domain/whatsapp-bot";
import { env } from "@/server/env";

/*
 * WhatsApp channel through WAHA, a self-hosted WhatsApp Web gateway (unofficial,
 * used for the portfolio demo because Meta's Cloud API needs business verification).
 * WAHA runs on our own VPS behind HTTPS and only answers requests with our API key.
 * It calls /api/whatsapp with each new message, signed with HMAC-SHA512; we answer
 * through its HTTP API. Nothing here runs unless WAHA_URL, WAHA_API_KEY and
 * WAHA_WEBHOOK_SECRET are all set.
 */

export function wahaConfigured(): boolean {
  const e = env();
  return Boolean(e.WAHA_URL && e.WAHA_API_KEY && e.WAHA_WEBHOOK_SECRET);
}

/** The bot's number (62…) when the channel is on and the number is known, for wa.me links. */
export function wahaNumber(): string | null {
  return wahaConfigured() ? (env().WAHA_NUMBER ?? null) : null;
}

/** "https://wa.me/62…?text=…": opens WhatsApp with a message to the bot ready to send. */
export function waMeLink(number: string, text?: string): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/* ── Webhook ──────────────────────────────────────────────────────────── */

/** Constant-time check of X-Webhook-Hmac: HMAC-SHA512 of the raw body, hex. */
export function signatureMatches(rawBody: string, header: string | null, key: string): boolean {
  if (!header || !/^[0-9a-f]{128}$/i.test(header)) return false;
  const expected = createHmac("sha512", key).update(rawBody, "utf8").digest();
  const given = Buffer.from(header, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export type WahaMessage = {
  id: string;
  /** The chat to answer in: "62…@c.us" or "…@lid". */
  from: string;
  text: string;
  hasMedia: boolean;
  /** When the customer sent it, in Unix seconds. */
  sentAt: number;
};

/**
 * The one message worth answering in a WAHA webhook body, or null. Only new
 * messages in one-to-one chats that someone else wrote: never our own, never a
 * group, Status or channel. Exported for tests.
 */
export function readWebhook(body: unknown, session: string): WahaMessage | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { event?: unknown; session?: unknown; payload?: unknown };
  if (b.event !== "message" || b.session !== session) return null;
  const p = b.payload as {
    id?: unknown;
    from?: unknown;
    fromMe?: unknown;
    body?: unknown;
    hasMedia?: unknown;
    timestamp?: unknown;
  } | null;
  if (!p || typeof p !== "object") return null;
  if (p.fromMe !== false) return null;
  if (typeof p.from !== "string" || !isDirectChat(p.from)) return null;
  if (typeof p.id !== "string" || typeof p.timestamp !== "number") return null;
  return {
    id: p.id,
    from: p.from,
    text: typeof p.body === "string" ? p.body : "",
    hasMedia: p.hasMedia === true,
    sentAt: p.timestamp,
  };
}

/* ── API client ───────────────────────────────────────────────────────── */

export class WahaError extends Error {
  override name = "WahaError";
}

export type WahaClient = {
  sendSeen(chatId: string): Promise<void>;
  startTyping(chatId: string): Promise<void>;
  stopTyping(chatId: string): Promise<void>;
  /** Returns WhatsApp's message id. */
  sendText(chatId: string, text: string): Promise<string>;
  /** The phone chat id ("62…@c.us") behind a hidden "…@lid" id, when WhatsApp shares it. */
  phoneOfLid(lid: string): Promise<string | null>;
  /** The session's state ("WORKING", "SCAN_QR_CODE", …) and the number it is logged in as. */
  status(): Promise<{ status: string; me: string | null }>;
};

export function wahaClient(
  cfg: { url: string; apiKey: string; session: string },
  fetchImpl: typeof fetch = fetch,
): WahaClient {
  const base = cfg.url.replace(/\/+$/, "");
  async function call<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
    const res = await fetchImpl(`${base}${path}`, {
      method,
      headers: {
        "x-api-key": cfg.apiKey,
        accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
      // Never follow a redirect: the key must only ever go to our own WAHA.
      redirect: "error",
    });
    const data = (await res.json().catch(() => null)) as T | null;
    if (!res.ok) {
      // WAHA's error text, never the request (it carries the key in a header only).
      const why = (data as { message?: unknown } | null)?.message;
      throw new WahaError(
        `WAHA menjawab ${res.status}${typeof why === "string" ? `: ${why.slice(0, 160)}` : ""}`,
      );
    }
    return data as T;
  }
  const chat = (chatId: string) => ({ session: cfg.session, chatId });
  const s = encodeURIComponent(cfg.session);
  return {
    async sendSeen(chatId) {
      await call("POST", "/api/sendSeen", chat(chatId));
    },
    async startTyping(chatId) {
      await call("POST", "/api/startTyping", chat(chatId));
    },
    async stopTyping(chatId) {
      await call("POST", "/api/stopTyping", chat(chatId));
    },
    async sendText(chatId, text) {
      const sent = await call<{ id?: unknown } | null>("POST", "/api/sendText", {
        ...chat(chatId),
        text,
        linkPreview: false,
      });
      // A string on the socket engines, { _serialized } on the browser one.
      const id = sent?.id;
      if (typeof id === "string") return id;
      const serialized = (id as { _serialized?: unknown } | null | undefined)?._serialized;
      return typeof serialized === "string" ? serialized : "";
    },
    async phoneOfLid(lid) {
      const found = await call<{ pn?: unknown } | null>("GET", `/api/${s}/lids/${encodeURIComponent(lid)}`);
      return typeof found?.pn === "string" ? found.pn : null;
    },
    async status() {
      const info = await call<{ status?: unknown; me?: { id?: unknown } | null }>(
        "GET",
        `/api/sessions/${s}`,
      );
      return {
        status: typeof info.status === "string" ? info.status : "UNKNOWN",
        me: typeof info.me?.id === "string" ? info.me.id : null,
      };
    },
  };
}

/** The configured client, or null when the channel is off. */
export function configuredWaha(): WahaClient | null {
  const e = env();
  if (!wahaConfigured() || !e.WAHA_URL || !e.WAHA_API_KEY) return null;
  return wahaClient({ url: e.WAHA_URL, apiKey: e.WAHA_API_KEY, session: e.WAHA_SESSION });
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Sends a reply the way a person would: mark the message read, wait a moment,
 * show "typing…" for a time that fits the reply, then send. A failed read receipt
 * or typing indicator never stops the reply itself.
 */
export async function replyLikeHuman(
  client: WahaClient,
  chatId: string,
  text: string,
  opts: { read?: boolean; sleep?: (ms: number) => Promise<void>; random?: () => number } = {},
): Promise<string> {
  const sleep = opts.sleep ?? pause;
  const random = opts.random ?? Math.random;
  const quiet = async (step: () => Promise<void>) => {
    try {
      await step();
    } catch {
      // Cosmetic step; the reply still goes out.
    }
  };
  if (opts.read !== false) {
    await quiet(() => client.sendSeen(chatId));
    await sleep(readDelayMs(random()));
  }
  await quiet(() => client.startTyping(chatId));
  await sleep(typingDelayMs(text.length, random()));
  await quiet(() => client.stopTyping(chatId));
  return client.sendText(chatId, text);
}
