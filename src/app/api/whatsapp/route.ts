import { captureException } from "@sentry/nextjs";
import { after } from "next/server";
import { getDb } from "@/db";
import { normalizePhone } from "@/domain/booking";
import { parseAllowlist } from "@/domain/notify";
import { siteOrigin } from "@/server/chat/origin";
import { configuredWaha, readWebhook, signatureMatches, wahaConfigured } from "@/server/chat/waha";
import { handleWhatsApp } from "@/server/chat/whatsapp-bot";
import { env } from "@/server/env";

/** Room for the reading pause, the "typing…" time and an AI answer. */
export const maxDuration = 60;

/** A text message's webhook is a few KB; anything far bigger is not from WAHA. */
const MAX_BODY = 256 * 1024;

/**
 * WAHA webhook. Off (503) until WAHA is configured. Every call must carry a valid
 * HMAC-SHA512 signature of its raw body, or it gets 401 and is never read. A valid
 * call is acknowledged at once so WAHA doesn't retry; the reply goes out afterwards,
 * at a human pace, through WAHA's API.
 */
export async function POST(request: Request) {
  if (!wahaConfigured()) return new Response("WhatsApp is not configured", { status: 503 });
  const {
    WAHA_WEBHOOK_SECRET: secret,
    WAHA_SESSION: session,
    WAHA_REPLIES_PER_HOUR: perHour,
    WAHA_ANSWER_ONLY: only,
  } = env();

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return new Response("Too large", { status: 413 });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return new Response("Too large", { status: 413 });
  if (!secret || !signatureMatches(raw, request.headers.get("x-webhook-hmac"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: true });
  }
  const message = readWebhook(body, session);
  const client = configuredWaha();
  if (!message || !client) return Response.json({ ok: true });

  const siteUrl = siteOrigin(request);
  after(async () => {
    try {
      await handleWhatsApp(await getDb(), message, {
        client,
        now: new Date(),
        siteUrl,
        perHour,
        answerOnly: parseAllowlist(only, normalizePhone),
      });
    } catch (error) {
      // No message text in the log: only that something failed.
      console.error("[whatsapp] reply failed", error instanceof Error ? error.message : error);
      captureException(error);
    }
  });
  return Response.json({ ok: true });
}
