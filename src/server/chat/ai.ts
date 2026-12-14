import "server-only";
import { generateText, isStepCount, type LanguageModel, tool } from "ai";
import { z } from "zod";
import { looksEnglish, queueText, type ShopFacts, scheduleText, withoutQueueLink } from "@/domain/chat";
import { env } from "@/server/env";
import { instructions } from "./prompt";

export type Turn = { role: "user" | "bot"; text: string };

/** On when CHAT_AI=1 and the deployment can reach Vercel AI Gateway (an API key, or OIDC on Vercel). */
export function aiEnabled(): boolean {
  const e = env();
  return e.CHAT_AI === "1" && Boolean(e.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
}

/**
 * The one model the chatbot talks to, a Vercel AI Gateway id (`CHAT_MODEL`, default
 * Gemini 2.5 Flash on the gateway's free tier). There is no second model to fall back on:
 * when it fails or its per-minute limit is spent, the caller's rule brain answers.
 */
export function chatModel(value = env().CHAT_MODEL): string {
  return value.trim();
}

/** One answer from the language model. Throws on any failure; the caller falls back to the rule brain. */
export async function aiReply(facts: ShopFacts, history: Turn[], text: string): Promise<string> {
  return agentAnswer(chatModel(), facts, history, text);
}

/** The name the agent's traces carry in Sentry (Insights → Agents). */
export const AGENT_NAME = "consigliere-chat";
/** One step to pick tools, one to read their answers and reply, one spare for a second lookup. */
export const MAX_STEPS = 3;

/**
 * What the agent may look up while answering. Both read the snapshot `shopFacts` took for
 * this message, so a lookup costs no extra database trip, and both are read-only: the bot
 * can't take a number, cancel or pay (see `prompt.ts`).
 */
export function chatTools(facts: ShopFacts) {
  return {
    cek_antrean: tool({
      description:
        "Antrean sekarang per cabang: barber yang bertugas hari ini, berapa orang menunggu, perkiraan waktu tunggu. Pakai untuk pertanyaan antrean, ramai atau sepi, barber yang ada hari ini.",
      inputSchema: z.object({
        cabang: z
          .string()
          .max(40)
          .optional()
          .describe("Nama atau kode cabang. Kosongkan untuk semua cabang."),
      }),
      execute: async ({ cabang }) => queueText(facts, cabang),
    }),
    jadwal_barber: tool({
      description:
        "Jadwal 7 hari ke depan per barber: di cabang mana atau libur. Pakai untuk pertanyaan kapan atau di mana seorang barber kerja.",
      inputSchema: z.object({
        barber: z.string().max(40).optional().describe("Nama barber. Kosongkan untuk semua barber."),
      }),
      execute: async ({ barber }) => scheduleText(facts, barber),
    }),
  };
}

/**
 * One agent run: the model may call the tools above, read their answers and reply. Sentry
 * picks the run up from the `ai` SDK's telemetry channel (no wrapper here): an
 * `invoke_agent` span named `AGENT_NAME`, a `generate_content` span per model call with its
 * token usage, and an `execute_tool` span per lookup.
 */
export async function agentAnswer(
  model: LanguageModel,
  facts: ShopFacts,
  history: Turn[],
  text: string,
): Promise<string> {
  const { text: answer, finishReason } = await generateText({
    model,
    instructions: instructions(facts, { english: looksEnglish(text), tools: true }),
    messages: [
      ...history.map((t) => ({
        role: t.role === "user" ? ("user" as const) : ("assistant" as const),
        content: t.text,
      })),
      { role: "user" as const, content: text },
    ],
    // Room for a full answer; thinking models (Gemini Flash) spend output tokens on
    // reasoning, so thinking is switched off where the provider allows it.
    maxOutputTokens: 1200,
    providerOptions: { google: { thinkingConfig: { thinkingBudget: 0 } } },
    temperature: 0.4,
    maxRetries: 0,
    // Whole run, all steps: a lookup adds one model call.
    timeout: 20_000,
    tools: chatTools(facts),
    stopWhen: isStepCount(MAX_STEPS),
    // The last step must answer in words, not ask for one more lookup.
    prepareStep: ({ stepNumber }) =>
      stepNumber >= MAX_STEPS - 1 ? { toolChoice: "none" as const } : undefined,
    telemetry: { functionId: AGENT_NAME },
  });
  const whole = finishReason === "length" ? wholeSentences(answer) : answer;
  // The prompt says no queue link while no branch takes online numbers; the model still
  // adds one "to have a look" now and then, so the link is taken out here as well.
  const noOnline =
    facts.branches.length > 0 &&
    facts.branches.every((b) => b.onlineClosed || b.closedReason || b.outsideHours);
  const shown = noOnline ? withoutQueueLink(whole) : whole;
  return guardOutput(shown);
}

/** Drops a sentence the model was cut off in the middle of. */
export function wholeSentences(text: string): string {
  const end = Math.max(
    text.lastIndexOf(". "),
    text.lastIndexOf(".\n"),
    text.lastIndexOf("?"),
    text.lastIndexOf("!"),
  );
  return end > 0 ? text.slice(0, end + 1) : text;
}

/** Text that only the instructions contain: seeing it in an answer means the prompt leaked. */
const LEAK_MARKERS = [
  /DATA TOKO:/,
  /Cara menjawab:/,
  /Keamanan:/,
  /PROMPT_VERSION/,
  /\b[A-Z][A-Z0-9_]*_(KEY|TOKEN|SECRET|URL)\b/,
];
export const MAX_ANSWER_LENGTH = 1200;

/**
 * Last check before an AI answer reaches a customer: plain text, a sane length, and no
 * piece of the instructions or a secret's name. A failed check throws, so the rule
 * brain answers instead.
 */
export function guardOutput(answer: string): string {
  const clean = answer
    .replace(/\*\*|__|^#+\s*/gm, "")
    .replace(/^(\s*)[-*•]\s+/gm, "$1- ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!clean) throw new Error("Empty AI answer");
  if (LEAK_MARKERS.some((m) => m.test(clean))) throw new Error("AI answer leaked its instructions");
  if (clean.length <= MAX_ANSWER_LENGTH) return clean;
  const cut = clean.slice(0, MAX_ANSWER_LENGTH);
  return `${cut.slice(0, Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". ") + 1))}`.trim() || cut;
}
