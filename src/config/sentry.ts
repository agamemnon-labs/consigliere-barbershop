/**
 * What Sentry may send with a crash report. Members log in with phone numbers and PINs and pay
 * through QRIS, so nothing about the person or the request leaves: no user fields, cookies,
 * headers, bodies, query strings, query results or local variables. The stack trace is enough.
 */
export const sentryDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  stackFrameVariables: false,
};

/** The chatbot's traces: its webhook routes and the `chat.answer` transaction around each answer. */
const CHAT_TRACE = /^chat\.answer$|\/api\/(chat|telegram|whatsapp)(\/|\?|$)/;

/**
 * How much of a new trace to keep: the chatbot's at `rate` (0 to 1, default 1), everything
 * else never. `names` are what the sampler knows about a span when it starts (its name, the
 * request URL or path); any one of them naming the chat is enough.
 */
export function chatTraceRate(names: unknown[], rate?: string): number {
  if (
    !names.some(
      (n) =>
        typeof n === "string" && CHAT_TRACE.test(n.replace(/^[A-Z]+ /, "").replace(/^https?:\/\/[^/]+/, "")),
    )
  )
    return 0;
  const n = Number(rate || 1);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1;
}
