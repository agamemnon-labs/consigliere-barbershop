import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { type Database, getDb, schema } from "@/db";
import { authSecret, env } from "@/server/env";

export const STAFF_ROLES = ["cashier", "admin", "owner"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type Role = "member" | StaffRole;

type Options = { secret: string; baseURL?: string | undefined };

/** Builds the auth instance for any Drizzle Postgres database (postgres.js in the app, PGlite in tests). */
export function createAuth(
  database: Database | Parameters<typeof drizzleAdapter>[0],
  { secret, baseURL }: Options,
) {
  return betterAuth({
    appName: "Consigliere",
    secret,
    ...(baseURL ? { baseURL } : {}),
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
        rateLimit: schema.rateLimits,
      },
    }),
    emailAndPassword: {
      enabled: true,
      // Staff accounts are created by the owner, never by sign-up.
      disableSignUp: true,
      minPasswordLength: 10,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          input: false,
          required: true,
          defaultValue: "member",
        },
        branchId: { type: "string", input: false, required: false },
        isActive: {
          type: "boolean",
          input: false,
          required: true,
          defaultValue: true,
        },
      },
    },
    session: {
      // A cashier's shift is long; a week keeps the counter PC signed in without surprises.
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    /*
     * No HTTP handler is mounted (there is no /api/auth route): every sign-in runs
     * through our server actions, which call `auth.api.*` and rate-limit themselves
     * (src/server/throttle.ts). Better Auth's own limiter only sees HTTP requests, so
     * it is kept just in case a handler is added later, and the phone OTP endpoints
     * we never use stay closed even then: a stored but unsent OTP could be guessed.
     */
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 15 * 60, max: 5 },
        "/sign-in/phone-number": { window: 15 * 60, max: 5 },
      },
    },
    disabledPaths: [
      "/phone-number/send-otp",
      "/phone-number/verify",
      "/phone-number/request-password-reset",
      "/phone-number/reset-password",
      "/request-password-reset",
      "/reset-password",
      "/update-user",
      "/change-email",
      "/change-password",
      "/delete-user",
    ],
    advanced: {
      cookiePrefix: "consigliere",
      database: { generateId: "uuid" },
    },
    telemetry: { enabled: false },
    plugins: [
      phoneNumber({
        // Members are created at the counter, never by OTP sign-up; PIN resets run our own flow.
        sendOTP: () => {
          throw new Error("Phone OTP sign-in is not used.");
        },
        phoneNumberValidator: (n) => /^62\d{9,12}$/.test(n),
      }),
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Promise<Auth> | undefined;

/** Created on first use so builds and static pages never need a database or secrets. */
export function auth(): Promise<Auth> {
  instance ??= getDb().then((db) => createAuth(db, { secret: authSecret(), baseURL: env().BETTER_AUTH_URL }));
  return instance;
}
