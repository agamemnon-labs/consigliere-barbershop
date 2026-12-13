import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import * as s from "@/db/schema";
import { FLOOD_PER_MINUTE } from "@/domain/whatsapp-bot";
import { findMember } from "@/server/membership";
import { linkToken } from "@/server/receipts";
import type { ask } from "./answer";
import type { WahaClient, WahaMessage } from "./waha";
import { handleWhatsApp } from "./whatsapp-bot";

const DAY = "2026-11-23";
const now = new Date(`${DAY}T15:00:00+08:00`);
const SITE = "https://example.test";
let db: Database;

beforeAll(async () => {
  db = (await createDemoDb({ from: DAY, days: 1, staffPassword: "x".repeat(12) })) as unknown as Database;
}, 60_000);

function fakeClient(lids: Record<string, string> = {}) {
  const sent: { chatId: string; text: string }[] = [];
  const client: WahaClient = {
    sendSeen: async () => {},
    startTyping: async () => {},
    stopTyping: async () => {},
    sendText: async (chatId, text) => {
      sent.push({ chatId, text });
      return `id${sent.length}`;
    },
    phoneOfLid: async (lid) => lids[lid] ?? null,
    status: async () => ({ status: "WORKING", me: null }),
  };
  return { client, sent };
}

let seq = 0;
function msg(from: string, text: string, extra: Partial<WahaMessage> = {}): WahaMessage {
  seq += 1;
  return { id: `m${seq}`, from, text, hasMedia: false, sentAt: now.getTime() / 1000 - 5, ...extra };
}

/** A brain stand-in that records the question and answers with a fixed line. */
function fakeAsk(answer = "Antrean Juanda 2 orang, Kak.", brain: "ai" | "limit" = "ai") {
  const asked: string[] = [];
  const fn = (async (database, input) => {
    asked.push(input.text);
    if (brain !== "limit") {
      await database.insert(s.chatMessages).values([
        {
          channel: input.channel,
          chatId: input.chatId,
          role: "user",
          body: input.text,
          externalId: input.externalId ?? null,
          createdAt: input.now,
        },
        {
          channel: input.channel,
          chatId: input.chatId,
          role: "bot",
          body: answer,
          brain,
          createdAt: input.now,
        },
      ]);
    }
    return { text: answer, brain };
  }) as typeof ask;
  return { fn, asked };
}

const deps = (client: WahaClient, extra: object = {}) => ({
  client,
  now,
  siteUrl: SITE,
  perHour: 60,
  sleep: async () => {},
  random: () => 0.5,
  ...extra,
});

describe("questions", () => {
  it("answers with the shared chat brain, in the chat it came from", async () => {
    const { client, sent } = fakeClient();
    const brain = fakeAsk();
    const result = await handleWhatsApp(db, msg("6281399990001@c.us", "antre juanda brp?"), {
      ...deps(client),
      ask: brain.fn,
    });
    expect(result).toEqual({ kind: "replied", text: "Antrean Juanda 2 orang, Kak." });
    expect(brain.asked).toEqual(["antre juanda brp?"]);
    expect(sent).toEqual([{ chatId: "6281399990001@c.us", text: "Antrean Juanda 2 orang, Kak." }]);
  });

  it("keeps one record per person when WhatsApp hides the number behind a hidden id", async () => {
    const { client, sent } = fakeClient({ "555000111222333@lid": "6281399990002@c.us" });
    const brain = fakeAsk();
    await handleWhatsApp(db, msg("555000111222333@lid", "halo"), { ...deps(client), ask: brain.fn });
    expect(sent[0]?.chatId).toBe("555000111222333@lid");
    const rows = await db
      .select()
      .from(s.chatMessages)
      .where(and(eq(s.chatMessages.channel, "whatsapp"), eq(s.chatMessages.chatId, "6281399990002@c.us")));
    expect(rows).toHaveLength(2);
  });

  it("answers a message WAHA delivers twice only once", async () => {
    const { client, sent } = fakeClient();
    const brain = fakeAsk();
    const twice = msg("6281399990009@c.us", "buka jam berapa?");
    await handleWhatsApp(db, twice, { ...deps(client), ask: brain.fn });
    expect(await handleWhatsApp(db, twice, { ...deps(client), ask: brain.fn })).toEqual({
      kind: "ignored",
      why: "duplicate",
    });
    expect(sent).toHaveLength(1);
  });

  it("stays silent on stale messages, empty ones and past the daily limit", async () => {
    const { client, sent } = fakeClient();
    const brain = fakeAsk();
    const old = msg("6281399990003@c.us", "halo", { sentAt: now.getTime() / 1000 - 3600 });
    expect(await handleWhatsApp(db, old, { ...deps(client), ask: brain.fn })).toEqual({
      kind: "ignored",
      why: "stale",
    });
    expect(
      await handleWhatsApp(db, msg("6281399990003@c.us", "  "), { ...deps(client), ask: brain.fn }),
    ).toEqual({
      kind: "ignored",
      why: "empty",
    });
    const limited = fakeAsk("Hari ini chat-nya sudah banyak banget.", "limit");
    expect(
      await handleWhatsApp(db, msg("6281399990003@c.us", "lagi"), { ...deps(client), ask: limited.fn }),
    ).toEqual({ kind: "ignored", why: "limit" });
    expect(sent).toEqual([]);
  });

  it("answers a photo or voice note with one short line", async () => {
    const { client, sent } = fakeClient();
    await handleWhatsApp(db, msg("6281399990004@c.us", "", { hasMedia: true }), deps(client));
    expect(sent[0]?.text).toMatch(/pesan teks/);
  });

  it("brakes on a flooding chat and on a busy hour", async () => {
    const { client, sent } = fakeClient();
    const brain = fakeAsk();
    for (let i = 0; i < FLOOD_PER_MINUTE + 2; i++) {
      await handleWhatsApp(db, msg("6281399990005@c.us", `pesan ${i}`), { ...deps(client), ask: brain.fn });
    }
    expect(sent).toHaveLength(FLOOD_PER_MINUTE);

    const busy = fakeClient();
    const result = await handleWhatsApp(db, msg("6281399990006@c.us", "halo"), {
      ...deps(busy.client, { perHour: 1 }),
      ask: brain.fn,
    });
    expect(result).toEqual({ kind: "ignored", why: "brake" });
    expect(busy.sent).toEqual([]);
  });

  it("answers only the listed numbers while testing on a personal number", async () => {
    const { client, sent } = fakeClient();
    const brain = fakeAsk();
    const only = new Set(["6281399990007"]);
    expect(
      await handleWhatsApp(db, msg("6281399990008@c.us", "halo"), {
        ...deps(client, { answerOnly: only }),
        ask: brain.fn,
      }),
    ).toEqual({ kind: "ignored", why: "not_listed" });
    await handleWhatsApp(db, msg("6281399990007@c.us", "halo"), {
      ...deps(client, { answerOnly: only }),
      ask: brain.fn,
    });
    expect(sent.map((m) => m.chatId)).toEqual(["6281399990007@c.us"]);
  });
});

describe("receipt commands", () => {
  it("STRUK links the sender's own number; STOP unlinks it", async () => {
    const { client, sent } = fakeClient();
    await handleWhatsApp(db, msg("6281399990010@c.us", "STRUK"), deps(client));
    expect(sent[0]?.text).toContain("0813-9999-0010 sudah tersambung");
    const links = await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "6281399990010@c.us"));
    expect(links).toMatchObject([{ channel: "whatsapp", phone: "6281399990010" }]);

    await handleWhatsApp(db, msg("6281399990010@c.us", "stop"), deps(client));
    expect(sent[1]?.text).toMatch(/tidak dikirim ke sini lagi/);
    expect(await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "6281399990010@c.us"))).toEqual(
      [],
    );
  });

  it("links a member card from its signed code, and rejects a forged one", async () => {
    const bram = await findMember(db, "6281200000001", now);
    if (!bram) throw new Error("no demo member");
    const { client, sent } = fakeClient();
    const token = linkToken({ kind: "member", id: bram.id });
    await handleWhatsApp(db, msg("6281399990011@c.us", `STRUK ${token}`), deps(client));
    expect(sent[0]?.text).toMatch(/struk dan poinmu dikirim ke sini/);
    const [link] = await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "6281399990011@c.us"));
    expect(link?.phone).toBe(bram.phone);

    // Swap the last character for a different one: "x" alone would be no forgery when the signature already ends in "x".
    const forged = `${token.slice(0, -1)}${token.endsWith("x") ? "y" : "x"}`;
    await handleWhatsApp(db, msg("6281399990012@c.us", `STRUK ${forged}`), deps(client));
    expect(sent[1]?.text).toMatch(/tidak berlaku/);
    // The signed code never lands in the admin's chat log.
    const logged = await db
      .select()
      .from(s.chatMessages)
      .where(eq(s.chatMessages.chatId, "6281399990011@c.us"));
    expect(logged.map((r) => r.body).join(" ")).not.toContain(token);
  });

  it("asks for the button when the number can't be read", async () => {
    const { client, sent } = fakeClient();
    await handleWhatsApp(db, msg("999888777666555@lid", "struk"), deps(client));
    expect(sent[0]?.text).toMatch(/belum kebaca/);
  });
});
