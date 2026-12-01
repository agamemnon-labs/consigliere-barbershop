import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "@/components/notice";
import { getDb } from "@/db";
import { maskId, redactContacts } from "@/domain/privacy";
import { shortDate } from "@/domain/schedule";
import { shopClock, shopDate } from "@/domain/time";
import { maskChatId } from "@/domain/whatsapp-bot";
import { connectTelegramAction } from "@/server/actions/admin";
import { aiEnabled } from "@/server/chat/ai";
import { recentChats } from "@/server/chat/answer";
import { telegramConfigured, webhookStatus } from "@/server/chat/telegram";
import { configuredWaha } from "@/server/chat/waha";
import { AdminForm } from "../_ui/form";
import { AdminShell } from "../_ui/shell";

export const metadata: Metadata = { title: "Chat", robots: { index: false } };

export default function ChatAdminPage() {
  return (
    <AdminShell title="Chatbot">
      <Suspense fallback={<div aria-busy className="mt-4 h-40 rounded-2xl bg-sunk" />}>
        <Channels />
      </Suspense>
      <h2 className="mt-10 text-xl">Percakapan terbaru</h2>
      <Suspense fallback={<div aria-busy className="mt-4 h-40 rounded-2xl bg-sunk" />}>
        <Conversations />
      </Suspense>
    </AdminShell>
  );
}

async function Channels() {
  let telegram: Awaited<ReturnType<typeof webhookStatus>> = null;
  let telegramError: string | null = null;
  if (telegramConfigured()) {
    try {
      telegram = await webhookStatus();
    } catch (error) {
      telegramError = error instanceof Error ? error.message : "Telegram tidak bisa dihubungi";
    }
  }
  const connected = Boolean(telegram?.url.endsWith("/api/telegram"));

  return (
    <div className="mt-4 grid gap-4">
      <section className="rounded-2xl border border-rule bg-surface p-4">
        <h2 className="text-lg font-medium">Web chat</h2>
        <p className="mt-1 text-muted">
          Selalu aktif di halaman /tanya.{" "}
          {aiEnabled()
            ? "Dijawab AI lewat Vercel AI Gateway, dengan cadangan jawaban aturan"
            : "Dijawab dengan aturan dari data toko. AI belum dinyalakan"}
        </p>
      </section>

      <section className="rounded-2xl border border-rule bg-surface p-4">
        <h2 className="text-lg font-medium">Telegram</h2>
        {!telegramConfigured() ? (
          <Notice tone="info" title="Telegram belum diatur" className="mt-3">
            Isi TELEGRAM_BOT_TOKEN dan TELEGRAM_WEBHOOK_SECRET di Vercel, lalu sambungkan dari sini
          </Notice>
        ) : telegramError ? (
          <Notice tone="alert" title="Telegram menolak" className="mt-3">
            {telegramError}
          </Notice>
        ) : (
          <>
            <p className="mt-1 text-muted">
              {telegram?.username ? `@${telegram.username}` : "Bot"}{" "}
              {connected ? `tersambung ke ${telegram?.url}` : "belum tersambung ke situs ini"}
            </p>
            {telegram?.lastError ? (
              <p className="mt-2 text-sm text-danger">Error terakhir: {telegram.lastError}</p>
            ) : null}
            <AdminForm
              action={connectTelegramAction}
              submit={connected ? "Sambungkan ulang" : "Sambungkan Telegram"}
              variant={connected ? "quiet" : "dark"}
              className="mt-4"
            >
              <span className="sr-only">Arahkan bot Telegram ke situs ini</span>
            </AdminForm>
          </>
        )}
      </section>

      <WhatsAppChannel />
    </div>
  );
}

/** Read-only on purpose: linking a phone happens on the VPS, never from a page a demo visitor can open. */
async function WhatsAppChannel() {
  const client = configuredWaha();
  let state: { status: string; me: string | null } | null = null;
  let error: string | null = null;
  if (client) {
    try {
      state = await client.status();
    } catch (e) {
      error = e instanceof Error ? e.message : "WAHA tidak bisa dihubungi";
    }
  }
  return (
    <section className="rounded-2xl border border-rule bg-surface p-4">
      <h2 className="text-lg font-medium">WhatsApp</h2>
      <p className="mt-1 text-muted">
        Lewat WAHA di server sendiri, jalur tidak resmi untuk demo. Bot hanya membalas, tidak pernah mengirim
        duluan
      </p>
      {!client ? (
        <Notice tone="info" title="WhatsApp belum diatur" className="mt-3">
          Isi WAHA_URL, WAHA_API_KEY dan WAHA_WEBHOOK_SECRET di Vercel (lihat deploy/waha/README.md)
        </Notice>
      ) : error ? (
        <Notice tone="alert" title="WAHA tidak bisa dihubungi" className="mt-3">
          {error}
        </Notice>
      ) : state?.status === "WORKING" ? (
        <p className="mt-2">
          Tersambung{state.me ? <span className="num"> sebagai {maskChatId(state.me)}</span> : null}
        </p>
      ) : (
        <Notice tone="warn" title="Nomor belum tersambung" className="mt-3">
          Status {state?.status ?? "tidak diketahui"}. Tautkan nomor dari server WAHA dengan link.sh
        </Notice>
      )}
    </section>
  );
}

const CHANNEL = { web: "Web", telegram: "Telegram", whatsapp: "WhatsApp" } as Record<string, string>;
const BRAIN = { rules: "aturan", ai: "AI", limit: "batas harian" } as Record<string, string>;

type ChatRow = Awaited<ReturnType<typeof recentChats>>[number];

/**
 * The latest lines grouped into conversations: the most recently active chat first, and inside
 * each one the lines in the order they were said, so a question sits above its answer.
 */
function conversations(rows: ChatRow[]) {
  const byChat = new Map<string, ChatRow[]>();
  for (const row of rows) {
    const key = `${row.channel}:${row.chatId}`;
    const lines = byChat.get(key) ?? [];
    lines.push(row);
    byChat.set(key, lines);
  }
  return [...byChat.values()].map((lines) => lines.toReversed());
}

async function Conversations() {
  const rows = await recentChats(await getDb());
  if (rows.length === 0) return <p className="mt-4 text-muted">Belum ada percakapan</p>;
  return (
    <ul className="mt-4 overflow-hidden rounded-2xl border border-rule bg-surface">
      {conversations(rows).map((lines) => {
        const first = lines[0] as ChatRow;
        const last = lines[lines.length - 1] as ChatRow;
        return (
          <li
            key={`${first.channel}:${first.chatId}`}
            className="grid gap-2 border-b border-rule px-4 py-3 last:border-b-0 sm:grid-cols-[12rem_1fr]"
          >
            <p className="num text-sm text-muted">
              {CHANNEL[first.channel] ?? first.channel}{" "}
              {first.channel === "web"
                ? first.chatId.slice(0, 6)
                : first.channel === "whatsapp"
                  ? maskChatId(first.chatId)
                  : maskId(first.chatId)}
              <br />
              {shortDate(shopDate(last.createdAt))}, {shopClock(last.createdAt)}
            </p>
            <ol className="grid gap-2">
              {lines.map((m) => (
                <li key={m.id}>
                  <p className={m.role === "user" ? "font-medium" : "whitespace-pre-line text-muted"}>
                    {m.role === "user" ? "Pelanggan: " : "Bot: "}
                    {/* Numbers, emails, PINs and codes stay hidden: the public demo lets anyone in here. */}
                    {redactContacts(m.body)}
                  </p>
                  {m.brain ? (
                    <p className="mt-0.5 text-sm text-faint">Dijawab {BRAIN[m.brain] ?? m.brain}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}
