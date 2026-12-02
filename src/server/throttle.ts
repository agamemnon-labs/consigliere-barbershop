import "server-only";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { type Database, isDemoDatabase, schema as s } from "@/db";

/*
 * Rate limits for our own endpoints and server actions. Better Auth only limits
 * requests that go through its HTTP handler; our forms call `auth.api.*` on the
 * server, which skips that limiter, so every sign-in, PIN reset, booking and chat
 * message is counted here. Counters live in Postgres (the `rate_limits` table
 * Better Auth also uses, with our own key prefixes), so they hold across
 * serverless instances. Fixed windows: simple, and good enough at these sizes.
 */

export type Rule = { max: number; windowSec: number };
export type Verdict = { ok: boolean; retryAfterSec: number };

/** The limits, in one place so they are easy to tune. */
export const LIMITS = {
  /** Staff password tries per email, and per client for any email. */
  staffSignIn: { max: 5, windowSec: 15 * 60 },
  staffSignInIp: { max: 20, windowSec: 15 * 60 },
  /** Member PIN tries per phone: a 6-digit PIN needs a tight cap. */
  memberSignIn: { max: 5, windowSec: 15 * 60 },
  memberSignInIp: { max: 20, windowSec: 15 * 60 },
  /** "Lupa PIN": codes asked per client, codes sent per number, wrong codes per number before the code is burned. */
  pinResetSend: { max: 5, windowSec: 60 * 60 },
  pinResetRequests: { max: 5, windowSec: 24 * 60 * 60 },
  pinResetCode: { max: 5, windowSec: 60 * 60 },
  /** Online bookings (each one makes a QRIS charge) per client. */
  booking: { max: 10, windowSec: 60 * 60 },
  /** "Is this number a member?" checks on the booking form, per client. */
  memberCheck: { max: 30, windowSec: 60 * 60 },
  /** Phone top-ups started per member. */
  topup: { max: 10, windowSec: 60 * 60 },
  /** Web chat messages per client, short and long window. */
  chatBurst: { max: 15, windowSec: 60 },
  chatDay: { max: 150, windowSec: 24 * 60 * 60 },
} as const satisfies Record<string, Rule>;

/**
 * Counts one attempt against `key` and says whether it is within `rule`.
 * Atomic: one upsert, so parallel requests can't slip past the cap.
 */
export async function hit(db: Database, key: string, rule: Rule, now = Date.now()): Promise<Verdict> {
  const windowStart = now - rule.windowSec * 1000;
  const stale = sql`${s.rateLimits.lastRequest} < ${windowStart}`;
  const [row] = await db
    .insert(s.rateLimits)
    .values({ id: randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: s.rateLimits.key,
      // `lastRequest` holds the start of the current window for our keys.
      set: {
        count: sql`case when ${stale} then 1 else ${s.rateLimits.count} + 1 end`,
        lastRequest: sql`case when ${stale} then ${now} else ${s.rateLimits.lastRequest} end`,
      },
    })
    .returning({ count: s.rateLimits.count, start: s.rateLimits.lastRequest });
  const count = row?.count ?? 1;
  const start = row?.start ?? now;
  const retryAfterSec = Math.max(1, Math.ceil((start + rule.windowSec * 1000 - now) / 1000));
  return { ok: count <= rule.max, retryAfterSec };
}

/** Forgets a key, e.g. a phone's failed PIN tries after a correct one. */
export async function clear(db: Database, key: string): Promise<void> {
  await db.delete(s.rateLimits).where(eq(s.rateLimits.key, key));
}

/** Counts one attempt against every key; blocked if any is over. All keys are always counted. */
export async function hitAll(
  db: Database,
  checks: readonly (readonly [key: string, rule: Rule])[],
  now = Date.now(),
): Promise<Verdict> {
  // The in-memory demo database (local dev, CI e2e) has one client and resets on restart.
  if (isDemoDatabase()) return { ok: true, retryAfterSec: 0 };
  const verdicts = await Promise.all(checks.map(([key, rule]) => hit(db, key, rule, now)));
  const blocked = verdicts.filter((v) => !v.ok);
  return blocked.length
    ? { ok: false, retryAfterSec: Math.max(...blocked.map((v) => v.retryAfterSec)) }
    : { ok: true, retryAfterSec: 0 };
}

/**
 * The client's IP as the platform saw it. On Vercel both headers are set by the edge
 * and can't be forged by the client. Elsewhere it is whatever the proxy sends.
 */
export function ipFrom(h: Headers): string {
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/** `ipFrom` for the current request (server actions and pages). */
export async function clientIp(): Promise<string> {
  return ipFrom(await headers());
}

/** "Coba lagi dalam 12 menit." */
export function waitText(retryAfterSec: number): string {
  const min = Math.ceil(retryAfterSec / 60);
  if (min <= 1) return "Coba lagi sebentar lagi.";
  if (min < 60) return `Coba lagi dalam ${min} menit.`;
  return `Coba lagi dalam ${Math.ceil(min / 60)} jam.`;
}
