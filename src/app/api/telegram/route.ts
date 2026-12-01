import { getDb } from "@/db";
import { ask } from "@/server/chat/answer";
import { siteOrigin } from "@/server/chat/origin";
import { type BotReply, onContact, onStart, onStop } from "@/server/chat/receipt-chat";
import { readUpdate, replyBody, secretMatches } from "@/server/chat/telegram";
import { env } from "@/server/env";

/**
 * Telegram webhook. A wrong or missing secret gets 401; anything else gets 200 so
 * Telegram stops retrying, with our reply as a `sendMessage` body when there is one.
 * Receipt commands (deep links, /struk, /stop, a shared contact) are handled here;
 * every other message goes to the chat brain.
 */
export async function POST(request: Request) {
  const { TELEGRAM_WEBHOOK_SECRET: secret, TELEGRAM_BOT_TOKEN: token } = env();
  if (!secret || !token) return new Response("Telegram is not configured", { status: 503 });
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const message = readUpdate(await request.json().catch(() => null));
  if (!message) return Response.json({ ok: true });

  const db = await getDb();
  const now = new Date();
  const siteUrl = siteOrigin(request);
  let reply: BotReply;
  switch (message.kind) {
    case "start":
      reply = await onStart(db, message.chatId, message.payload, siteUrl);
      break;
    case "contact":
      reply = await onContact(db, message.chatId, message, siteUrl, now);
      break;
    case "stop":
      reply = await onStop(db, message.chatId);
      break;
    case "text":
      reply = await ask(db, {
        channel: "telegram",
        chatId: message.chatId,
        text: message.text,
        now,
        siteUrl,
      });
      break;
  }
  return Response.json(replyBody(message.chatId, reply.text, reply.markup));
}
