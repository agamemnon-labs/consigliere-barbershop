import "server-only";
import { captureException } from "@sentry/nextjs";
import { and, eq, isNotNull, ne, sql } from "drizzle-orm";
import { type Database, isDemoDatabase, schema as s } from "@/db";
import { type SimBranch, type SimEntry, type SimState, simulate } from "@/domain/demo-sim";
import { onDuty } from "@/domain/schedule";
import { shopDate, shopDayStart, weekday } from "@/domain/time";
import { demoMode, env } from "./env";

/*
 * Keeps the public demo alive: whenever someone opens a page with the queue, the
 * simulated shop catches up to the current minute (see src/domain/demo-sim.ts).
 * No cron needed, and nothing happens while nobody is looking. The nightly demo
 * reset wipes the day, so the data never grows past one day of visits.
 *
 * Safe by construction: the simulator's customers have no phone, no customer
 * record and no booking, so no WhatsApp or Telegram message can ever go to them,
 * and it never touches a ticket a real person or the cashier made.
 */

const KEY = "demo_sim";
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
/** At most one catch-up per this many milliseconds, across all server instances. */
const EVERY_MS = 45_000;

/** On for the public demo on a real database. Off locally and in CI, where tests expect a still queue. */
export function demoSimOn(): boolean {
  return demoMode() && !isDemoDatabase() && env().DEMO_SIM !== "0";
}

const local = globalThis as unknown as { demoSim?: { at: number; run?: Promise<void> } };

/**
 * Brings the demo shop up to now before a page reads the queue. Cheap when it ran
 * recently; never throws, so a hiccup here can't take a page down.
 */
export async function keepDemoAlive(db: Database, now = new Date()): Promise<void> {
  if (!demoSimOn()) return;
  local.demoSim ??= { at: 0 };
  const mine = local.demoSim;
  if (mine.run) return mine.run;
  if (now.getTime() - mine.at < EVERY_MS) return;
  mine.at = now.getTime();
  mine.run = advanceDemo(db, now)
    .then(() => undefined)
    .catch((error) => {
      console.error("[demo-sim]", error);
      captureException(error);
    })
    .finally(() => {
      mine.run = undefined;
    });
  return mine.run;
}

/** One catch-up run. Returns what it did, or null when another run was just done. */
export async function advanceDemo(db: Database, now: Date) {
  const date = shopDate(now);
  return db.transaction(async (tx) => {
    // Never hold up the cashier or the nightly reset: give up quickly on a busy lock and
    // keep the whole run short. The next page view simply tries again.
    await tx.execute(sql`set local lock_timeout = '2s'`);
    await tx.execute(sql`set local statement_timeout = '8s'`);
    await tx
      .insert(s.settings)
      .values({ key: KEY, value: { date: "", at: "", arrived: {} } })
      .onConflictDoNothing();
    // The settings row is the lock: concurrent runs queue up here, then see the work done.
    const [row] = await tx.select().from(s.settings).where(eq(s.settings.key, KEY)).for("update");
    const state = readState(row?.value);
    if (state?.date === date && state.at && now.getTime() - new Date(state.at).getTime() < EVERY_MS)
      return null;

    const [branches, shifts, closures, barbers, services, rows] = await Promise.all([
      tx.select().from(s.branches).orderBy(s.branches.slug),
      tx
        .select({
          barberId: s.barberShifts.barberId,
          date: s.barberShifts.date,
          status: s.barberShifts.status,
          branchId: s.barberShifts.branchId,
        })
        .from(s.barberShifts)
        .where(eq(s.barberShifts.date, date)),
      tx
        .select({ branchId: s.closures.branchId, date: s.closures.date, reason: s.closures.reason })
        .from(s.closures)
        .where(eq(s.closures.date, date)),
      tx
        .select({ id: s.barbers.id, slug: s.barbers.slug, haircutPrice: s.barberLevels.haircutPrice })
        .from(s.barbers)
        .innerJoin(s.barberLevels, eq(s.barberLevels.id, s.barbers.levelId))
        .where(eq(s.barbers.isActive, true)),
      tx
        .select({ id: s.services.id, slug: s.services.slug, name: s.services.name, price: s.services.price })
        .from(s.services)
        .where(
          and(eq(s.services.isActive, true), isNotNull(s.services.price), ne(s.services.category, "package")),
        ),
      tx.select().from(s.queueEntries).where(eq(s.queueEntries.date, date)).for("update"),
    ]);
    const haircut = await tx
      .select({ id: s.services.id, name: s.services.name })
      .from(s.services)
      .where(eq(s.services.slug, "haircut"));
    if (!haircut[0]) return null;

    const simBranches: SimBranch[] = branches.map((b) => {
      const hours = b.openHours[DAY_KEYS[weekday(date)] ?? "mon"];
      const duty = new Set(onDuty(shifts, closures, b.id, date));
      return {
        id: b.id,
        slug: b.slug,
        hours: hours && duty.size ? { open: at(date, hours[0]), close: at(date, hours[1]) } : null,
        barbers: barbers
          .filter((x) => duty.has(x.id))
          .sort((x, y) => x.slug.localeCompare(y.slug))
          .map((x) => ({ id: x.id, haircutPrice: x.haircutPrice })),
      };
    });
    const entries: SimEntry[] = rows.map((e) => ({
      ...e,
      createdAt: e.createdAt,
      owned: e.customerId === null && e.bookingId === null,
    }));

    const result = simulate({
      date,
      now,
      branches: simBranches,
      entries,
      catalog: {
        haircut: { serviceId: haircut[0].id, name: haircut[0].name },
        extras: services
          .filter((x) => x.slug !== "haircut" && x.price !== null)
          .map((x) => ({ serviceId: x.id, name: x.name, price: x.price ?? 0 })),
      },
      state,
      newId: () => crypto.randomUUID(),
    });

    if (result.added.length) {
      await tx.insert(s.queueEntries).values(
        result.added.map((e) => ({
          id: e.id,
          branchId: e.branchId,
          barberId: e.barberId,
          date,
          position: e.position,
          ticketNo: e.ticketNo,
          displayName: e.displayName,
          source: e.source,
          status: e.status,
          calledAt: e.calledAt,
          graceUntil: e.graceUntil,
          startedAt: e.startedAt,
          finishedAt: e.finishedAt,
          estimatedMin: e.estimatedMin,
          // Nobody to message: mark the "near your turn" alert as already handled.
          nearAlertAt: e.createdAt,
          createdAt: e.createdAt,
        })),
      );
    }
    for (const e of result.changed) {
      await tx
        .update(s.queueEntries)
        .set({
          status: e.status,
          position: e.position,
          calledAt: e.calledAt,
          graceUntil: e.graceUntil,
          startedAt: e.startedAt,
          finishedAt: e.finishedAt,
        })
        .where(eq(s.queueEntries.id, e.id));
    }
    if (result.sales.length) {
      await tx.insert(s.transactions).values(
        result.sales.map((x) => ({
          branchId: x.branchId,
          barberId: x.barberId,
          queueEntryId: x.entryId,
          items: x.items,
          subtotal: x.total,
          total: x.total,
          method: x.method,
          createdAt: x.at,
        })),
      );
    }
    if (result.ratings.length) {
      await tx
        .insert(s.ratings)
        .values(
          result.ratings.map((r) => ({
            queueEntryId: r.entryId,
            barberId: r.barberId,
            branchId: r.branchId,
            date,
            score: r.score,
          })),
        )
        .onConflictDoNothing();
    }
    await tx.update(s.settings).set({ value: result.state }).where(eq(s.settings.key, KEY));
    return { added: result.added.length, changed: result.changed.length, sales: result.sales.length };
  });
}

function at(date: string, hhmm: string): Date {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return new Date(shopDayStart(date).getTime() + (h * 60 + m) * 60_000);
}

function readState(value: unknown): SimState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<SimState>;
  if (typeof v.date !== "string" || typeof v.at !== "string" || typeof v.arrived !== "object" || !v.arrived) {
    return null;
  }
  return { date: v.date, at: v.at, arrived: v.arrived };
}
