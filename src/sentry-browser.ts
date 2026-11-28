/**
 * The browser half of Sentry. A static named import lets the bundler drop everything but `init`
 * and its default integrations; a dynamic `import("@sentry/browser")` keeps the whole SDK
 * (session replay, feedback, tracing) and weighed ~180 KB gzipped on every phone.
 */
import { init } from "@sentry/browser";

export { captureException } from "@sentry/browser";

import { sentryDataCollection } from "@/config/sentry";

export function startSentry(dsn: string) {
  init({
    dsn,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    dataCollection: sentryDataCollection,
  });
}
