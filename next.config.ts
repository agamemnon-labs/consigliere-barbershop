import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

/** The origin of a URL from the environment, or null. */
function originOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

/**
 * Content Security Policy, the documented "without nonces" variant: nonces would make
 * every page dynamic and switch off the prerendered shells. Scripts and styles may run
 * inline but only load from this site, the page can't be framed (clickjacking on the
 * cashier and admin screens), and the browser only talks to this site, Supabase
 * Realtime and Sentry. Origins are read at build time from the public env.
 */
function contentSecurityPolicy(): string {
  const dev = process.env.NODE_ENV !== "production";
  const preview = process.env.VERCEL_ENV === "preview";
  const supabase = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const sentry = originOf(process.env.NEXT_PUBLIC_SENTRY_DSN);
  // The Vercel toolbar on preview deployments (behind Vercel login anyway).
  const toolbar = preview ? ["https://vercel.live"] : [];
  const list = (...items: (string | null | false)[]) => items.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    `script-src ${list("'self'", "'unsafe-inline'", dev && "'unsafe-eval'", ...toolbar)}`,
    `style-src ${list("'self'", "'unsafe-inline'", ...toolbar)}`,
    `img-src ${list("'self'", "data:", "blob:", ...toolbar, preview && "https://vercel.com")}`,
    `font-src ${list("'self'", "data:", ...toolbar, preview && "https://assets.vercel.com")}`,
    `connect-src ${list("'self'", supabase, supabase?.replace(/^https:/, "wss:") ?? null, sentry, ...toolbar, preview && "wss://ws-us3.pusher.com")}`,
    `frame-src ${list("'self'", ...toolbar) || "'none'"}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  // The demo database applies the SQL migrations at runtime.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

/**
 * With a Sentry auth token (set by the Sentry integration on Vercel) the build uploads source maps,
 * so crash reports show real file names and lines. Without one the build is untouched.
 */
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: !process.env.CI,
      widenClientFileUpload: true,
      telemetry: false,
    })
  : nextConfig;
