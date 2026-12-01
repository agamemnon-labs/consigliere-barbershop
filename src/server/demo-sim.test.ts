import { and, eq, isNull } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import * as s from "@/db/schema";
import { bookingOptions, createBooking, settlePayment } from "./booking";
import { advanceDemo } from "./demo-sim";
import { demoProvider } from "./payments";

const DAY = "2026-11-23";
const at = (clock: string) => new Date(`${DAY}T${clock}:00+08:00`);
let db: Database;

beforeAll(async () => {
  db = (await createDemoDb({
    from: DAY,
    days: 1,
    staffPassword: "x".repeat(12),
    demoQueueAt: at("09:00"),
    skipTodayQueue: true,
  })) as unknown as Database;
}, 60_000);

describe("demo simulator on the database", () => {
  it("fills the morning, bills finished cuts, and skips a run that just happened", async () => {
    const first = await advanceDemo(db, at("12:30"));
    expect(first?.added).toBeGreaterThan(5);
    expect(first?.sales).toBeGreaterThan(0);
    expect(await advanceDemo(db, at("12:30"))).toBeNull();

    const today = await db.select().from(s.queueEntries).where(eq(s.queueEntries.date, DAY));
    const done = today.filter((e) => e.status === "done");
    const bills = await db.select().from(s.transactions).where(isNull(s.transactions.memberId));
    const billed = new Set(bills.map((b) => b.queueEntryId));
    expect(done.every((e) => billed.has(e.id))).toBe(true);
    // Fictional customers: no customer record, no booking, nobody to message.
    expect(today.every((e) => e.customerId === null && e.bookingId === null && e.nearAlertAt !== null)).toBe(
      true,
    );
  });

  it("leaves a real customer's paid ticket for the cashier", async () => {
    const options = await bookingOptions(db, "belatuk", at("12:40"));
    const haircut = options?.services.find((x) => x.slug === "haircut");
    if (!haircut) throw new Error("no haircut");
    const id = await createBooking(
      db,
      {
        branchSlug: "belatuk",
        barber: "any",
        services: [{ serviceId: haircut.id }],
        name: "Tamu",
        phone: "081277770001",
      },
      at("12:40"),
      demoProvider,
    );
    const [booking] = await db.select().from(s.bookings).where(eq(s.bookings.id, id));
    if (!booking?.paymentId) throw new Error("no booking");
    await settlePayment(
      db,
      { reference: id, paymentId: booking.paymentId, status: "paid", amount: booking.amount },
      at("12:41"),
    );

    await advanceDemo(db, at("18:00"));
    const [mine] = await db.select().from(s.queueEntries).where(eq(s.queueEntries.bookingId, id));
    expect(mine?.status).toBe("waiting");
    const behind = await db
      .select()
      .from(s.queueEntries)
      .where(and(eq(s.queueEntries.barberId, mine?.barberId ?? ""), eq(s.queueEntries.date, DAY)));
    const later = behind.filter((e) => (e.position ?? 0) > (mine?.position ?? 0));
    expect(later.every((e) => e.status === "waiting")).toBe(true);
  });
});
