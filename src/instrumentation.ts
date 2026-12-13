import type { Instrumentation } from "next";
import { chatTraceRate, sentryDataCollection } from "@/config/sentry";

/**
 * Server error tracking with Sentry. Off until a DSN is set (the Sentry integration on Vercel sets
 * it), so local runs, tests and CI never load the SDK.
 *
 * Tracing is on for the chatbot only (Sentry Agent Tracing): its three webhook routes and the
 * `chat.answer` transaction around every answer. Every other page and route is never sampled;
 * Vercel Speed Insights covers speed. `SENTRY_TRACES_CHAT_RATE` (0 to 1, default 1) samples the
 * chat, and the `ai` SDK's spans (model calls, tokens, tool calls) come from Sentry's built-in
 * Vercel AI integration. What customers type and what the model answers are only recorded with
 * `SENTRY_AI_CONTENT=1`; without it the traces keep model, tokens, timing and tool names.
 */
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

export async function register() {
  if (!dsn) return;
  const Sentry = await import("@sentry/nextjs");
  const aiContent = process.env.SENTRY_AI_CONTENT === "1";
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? "development",
    dataCollection: { ...sentryDataCollection, genAI: { inputs: aiContent, outputs: aiContent } },
    tracesSampler: (context) =>
      context.parentSampled ??
      chatTraceRate(
        [
          context.name,
          context.normalizedRequest?.url,
          context.attributes?.["url.path"],
          context.attributes?.["http.target"],
        ],
        process.env.SENTRY_TRACES_CHAT_RATE,
      ),
  });
}

/** Errors thrown while rendering, in route handlers, server actions and the proxy. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (!dsn) return;
  const { captureRequestError } = await import("@sentry/nextjs");
  captureRequestError(error, request, context);
};
