import { connection } from "next/server";
import { wahaNumber, waMeLink } from "@/server/chat/waha";

/**
 * A stable link to the WhatsApp bot for the README, posters and QR codes: opens a chat with "Halo"
 * ready to send, so the link keeps working when the bot's number changes. Without WhatsApp, the web chat.
 */
export async function GET() {
  await connection();
  const number = wahaNumber();
  return new Response(null, {
    status: 307,
    headers: { Location: number ? waMeLink(number, "Halo") : "/tanya", "Cache-Control": "no-store" },
  });
}
