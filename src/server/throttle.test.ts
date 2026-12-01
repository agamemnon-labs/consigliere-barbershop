import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import { clear, hit, ipFrom, waitText } from "./throttle";

let db: Database;

beforeAll(async () => {
  db = (await createDemoDb({
    from: "2026-12-01",
    days: 1,
    staffPassword: "x".repeat(12),
  })) as unknown as Database;
}, 60_000);

const rule = { max: 3, windowSec: 60 };
const T0 = 1_800_000_000_000;

describe("hit", () => {
  it("allows up to max in a window, then blocks until the window ends", async () => {
    const key = "test:window";
    for (let i = 0; i < 3; i++) expect((await hit(db, key, rule, T0 + i)).ok).toBe(true);
    const blocked = await hit(db, key, rule, T0 + 10_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(50);
    // Still blocked just before the window closes, open again after.
    expect((await hit(db, key, rule, T0 + 59_000)).ok).toBe(false);
    expect((await hit(db, key, rule, T0 + 61_000)).ok).toBe(true);
  });

  it("counts keys separately", async () => {
    for (let i = 0; i < 4; i++) await hit(db, "test:a", rule, T0);
    expect((await hit(db, "test:b", rule, T0)).ok).toBe(true);
  });

  it("can't be raced past the cap", async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => hit(db, "test:race", rule, T0)));
    expect(results.filter((r) => r.ok)).toHaveLength(3);
  });

  it("clear forgets a key", async () => {
    for (let i = 0; i < 5; i++) await hit(db, "test:clear", rule, T0);
    await clear(db, "test:clear");
    expect((await hit(db, "test:clear", rule, T0)).ok).toBe(true);
  });
});

describe("ipFrom", () => {
  it("prefers the platform's real IP, then the first forwarded address", () => {
    expect(ipFrom(new Headers({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }))).toBe("1.2.3.4");
    expect(ipFrom(new Headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
    expect(ipFrom(new Headers())).toBe("unknown");
  });
});

describe("waitText", () => {
  it("says minutes or hours", () => {
    expect(waitText(30)).toBe("Coba lagi sebentar lagi.");
    expect(waitText(12 * 60)).toBe("Coba lagi dalam 12 menit.");
    expect(waitText(3 * 60 * 60)).toBe("Coba lagi dalam 3 jam.");
  });
});
