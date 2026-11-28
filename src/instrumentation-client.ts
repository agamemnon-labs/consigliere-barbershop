/**
 * Browser error tracking with Sentry. Without NEXT_PUBLIC_SENTRY_DSN at build time this whole
 * branch is dropped, so the SDK never reaches the phone. With it, the SDK loads after the page
 * is interactive and stays out of the first paint. The browser only sends crash reports, so it
 * uses the plain browser SDK (see `sentry-browser.ts`), not `@sentry/nextjs`.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  void import("./sentry-browser").then(({ startSentry }) => startSentry(dsn));
}
