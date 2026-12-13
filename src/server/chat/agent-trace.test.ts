import * as Sentry from "@sentry/nextjs";
import { MockLanguageModelV4 } from "ai/test";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import { AGENT_NAME, agentAnswer } from "./ai";
import { ask, conversationId } from "./answer";

/*
 * What Sentry Agent Tracing receives for one chatbot answer, with a fake model so no AI call
 * is made: the `chat.answer` transaction, the agent run, one model call per step with its
 * tokens, and the tool call in between.
 */

const DAY = "2026-11-23";
const site = "https://consigliere.test";
let db: Database;
type Item = { type?: string; [k: string]: unknown };
const sent: Item[] = [];

const usage = (input: number, output: number) => ({
  inputTokens: { total: input, noCache: input, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: output, text: output, reasoning: 0 },
});

function fakeModel() {
  return new MockLanguageModelV4({
    provider: "fake",
    modelId: "fake-gemini",
    doGenerate: [
      {
        content: [
          { type: "tool-call", toolCallId: "call-1", toolName: "cek_antrean", input: '{"cabang":"belatuk"}' },
        ],
        finishReason: { unified: "tool-calls", raw: "tool_use" },
        usage: usage(1800, 20),
        warnings: [],
      },
      {
        content: [{ type: "text", text: "Di Belatuk sekarang sepi, kak. Ambil nomor di situs." }],
        finishReason: { unified: "stop", raw: "end_turn" },
        usage: usage(1950, 30),
        warnings: [],
      },
    ],
  });
}

beforeAll(async () => {
  Sentry.init({
    dsn: "https://public@o0.ingest.sentry.io/0",
    tracesSampleRate: 1,
    dataCollection: { genAI: { inputs: false, outputs: false } },
    transport: () => ({
      send: async (envelope: [unknown, unknown]) => {
        for (const [header, payload] of envelope[1] as [Item, Item][]) {
          sent.push({ ...header, payload });
        }
        return {};
      },
      flush: async () => true,
    }),
  });
  db = (await createDemoDb({ from: DAY, days: 1, staffPassword: "x".repeat(12) })) as unknown as Database;
}, 60_000);

/** Every span Sentry sent, from transactions and from standalone span items. */
function spans(): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const item of sent) {
    const payload = item.payload as Record<string, unknown>;
    if (item.type === "transaction") {
      const trace = (payload.contexts as Record<string, Record<string, unknown>>).trace ?? {};
      out.push({ ...trace, description: payload.transaction });
      out.push(...((payload.spans as Record<string, unknown>[]) ?? []));
    } else if (item.type === "span") {
      // Span streaming (v2): one item holds a batch of spans.
      const items = (payload as { items?: Record<string, unknown>[] }).items;
      out.push(...(items ?? [payload]));
    }
  }
  return out;
}

function attrs(span: Record<string, unknown>): Record<string, unknown> {
  const data = (span.data ?? {}) as Record<string, unknown>;
  const raw = (span.attributes ?? {}) as Record<string, { value?: unknown } | unknown>;
  const flat: Record<string, unknown> = { ...data };
  for (const [k, v] of Object.entries(raw))
    flat[k] = v && typeof v === "object" && "value" in v ? v.value : v;
  return flat;
}

describe("Sentry agent tracing", () => {
  it("sends the agent run, each model call with tokens, and the tool call", async () => {
    const model = fakeModel();
    const answer = await ask(
      db,
      {
        channel: "web",
        chatId: "trace-1",
        text: "antrean belatuk gimana?",
        now: new Date(`${DAY}T14:00:00+08:00`),
        siteUrl: site,
      },
      { ai: (facts, history, text) => agentAnswer(model, facts, history, text) },
    );
    expect(answer).toEqual({ text: "Di Belatuk sekarang sepi, kak. Ambil nomor di situs.", brain: "ai" });
    await Sentry.flush(2000);

    const all = spans();
    const op = (name: string) => all.filter((s) => (s.op ?? attrs(s)["sentry.op"]) === name);

    const root = op("chat.answer");
    expect(root).toHaveLength(1);
    expect(attrs(root[0] ?? {})["chat.brain"]).toBe("ai");

    const agent = op("gen_ai.invoke_agent");
    expect(agent).toHaveLength(1);
    expect(agent[0]?.name).toBe(`invoke_agent ${AGENT_NAME}`);
    expect(attrs(agent[0] ?? {})["gen_ai.usage.total_tokens"]).toBe(3800);

    const calls = op("gen_ai.generate_content");
    expect(calls).toHaveLength(2);
    expect(calls.map((c) => attrs(c)["gen_ai.usage.input_tokens"]).sort()).toEqual([1800, 1950]);

    const tools = op("gen_ai.execute_tool");
    expect(tools).toHaveLength(1);
    expect(attrs(tools[0] ?? {})["gen_ai.tool.name"]).toBe("cek_antrean");

    const conv = conversationId("web", "trace-1");
    expect(attrs(agent[0] ?? {})["gen_ai.conversation.id"]).toBe(conv);
    // The model's answer stays out of Sentry unless SENTRY_AI_CONTENT=1.
    expect(JSON.stringify(all)).not.toContain("sekarang sepi");
  });
});

describe("conversationId", () => {
  it("is stable per chat and never shows the chat id", () => {
    const id = conversationId("whatsapp", "6281234567890");
    expect(id).toBe(conversationId("whatsapp", "6281234567890"));
    expect(id).not.toContain("6281234567890");
    expect(id).toMatch(/^whatsapp-[0-9a-f]{16}$/);
  });
});
