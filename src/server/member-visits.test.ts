import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb, DEMO_MEMBER_PIN } from "@/db/demo";
import * as s from "@/db/schema";
import { BookingError } from "@/domain/booking";
import { MemberError } from "@/domain/membership";
import { bookingOptions, createBooking, memberByPhone, settlePayment } from "./booking";
import { payAndFinish, todayTakings } from "./checkout";
import { earnForOnlineVisit, findMember } from "./membership";
import { demoProvider } from "./payments";
import { visitReceipt } from "./receipts";

/* Members get their perks however they come in: walk-in, online QRIS, or paid from balance. */

const DAY = "2026-11-23";
const now = new Date(`${DAY}T14:00:00+08:00`);
const BRAM = "6281200000001";
const RIZAL = "6281200000002";
let db: Database;
let cashier: { id: string; role: string; branchId: string | null };

beforeAll(async () => {
  db = (await createDemoDb({ from: DAY, days: 1, staffPassword: "x".repeat(12) })) as unknown as Database;
  const [user] = await db.select().from(s.users).where(eq(s.users.role, "owner"));
  if (!user) throw new Error("no owner");
  cashier = { id: user.id, role: user.role, branchId: null };
}, 60_000);

async function haircut(branch: string) {
  const options = await bookingOptions(db, branch, now);
  const svc = options?.services.find((x) => x.slug === "haircut");
  if (!svc) throw new Error("no haircut");
  return { serviceId: svc.id };
}

async function points(phone: string) {
  return (await findMember(db, phone, now))?.points ?? 0;
}

async function balance(phone: string) {
  return (await findMember(db, phone, now))?.balance ?? 0;
}

async function seat(bookingId: string) {
  const [entry] = await db.select().from(s.queueEntries).where(eq(s.queueEntries.bookingId, bookingId));
  if (!entry) throw new Error("not queued");
  await db
    .update(s.queueEntries)
    .set({ status: "in_service", startedAt: now })
    .where(eq(s.queueEntries.id, entry.id));
  return entry;
}

describe("member points", () => {
  it("earns on a counter bill even when the cashier never scanned the card", async () => {
    const id = await createBooking(
      db,
      { branchSlug: "citra-niaga", barber: "any", services: [await haircut("citra-niaga")], phone: BRAM },
      now,
      demoProvider,
    );
    const [booking] = await db.select().from(s.bookings).where(eq(s.bookings.id, id));
    if (!booking?.paymentId) throw new Error("no charge");
    await settlePayment(
      db,
      { reference: id, paymentId: booking.paymentId, status: "paid", amount: booking.amount },
      now,
    );
    const entry = await seat(id);
    const before = await points(BRAM);

    // "Selesai + tagih tambahan" with no member lookup: the extra and the online part both count.
    const [shave] = await db.select().from(s.services).where(eq(s.services.slug, "classic-shaving"));
    if (!shave) throw new Error("no shave");
    await payAndFinish(
      db,
      { entryId: entry.id, items: [{ serviceId: shave.id }], edc: "edc_qris" },
      cashier,
      now,
    );
    const [tx] = await db.select().from(s.transactions).where(eq(s.transactions.queueEntryId, entry.id));
    const expected = Math.floor(((tx?.total ?? 0) + booking.amount) / 50_000);
    expect(tx?.memberId).not.toBeNull();
    expect(await points(BRAM)).toBe(before + expected);

    // The receipt tells the member what they earned.
    const receipt = await visitReceipt(db, entry.id, "https://example.test");
    expect(receipt?.facts.member?.earned).toBe(expected);
  });

  it("earns once when a visit paid online is finished, and never for a non-member", async () => {
    const id = await createBooking(
      db,
      { branchSlug: "belatuk", barber: "any", services: [await haircut("belatuk")], phone: BRAM },
      now,
      demoProvider,
    );
    const [booking] = await db.select().from(s.bookings).where(eq(s.bookings.id, id));
    if (!booking?.paymentId) throw new Error("no charge");
    await settlePayment(
      db,
      { reference: id, paymentId: booking.paymentId, status: "paid", amount: booking.amount },
      now,
    );
    const entry = await seat(id);
    const before = await points(BRAM);
    const earned = await db.transaction((tx) => earnForOnlineVisit(tx, entry, now));
    expect(earned).toBe(Math.floor(booking.amount / 50_000));
    expect(await db.transaction((tx) => earnForOnlineVisit(tx, entry, now))).toBe(0);
    expect(await points(BRAM)).toBe(before + earned);
    expect(await db.transaction((tx) => earnForOnlineVisit(tx, { ...entry, customerId: null }, now))).toBe(0);
  });
});

describe("booking paid from member balance", () => {
  it("knows a member's number and uses the name on their card", async () => {
    expect(await memberByPhone(db, RIZAL)).toMatchObject({ name: "Rizal Hakim" });
    expect(await memberByPhone(db, "6289999999999")).toBeNull();
    await expect(
      createBooking(
        db,
        {
          branchSlug: "citra-niaga",
          barber: "any",
          services: [await haircut("citra-niaga")],
          phone: "6289999999998",
        },
        now,
        demoProvider,
      ),
    ).rejects.toThrow(BookingError);
  });

  it("takes the balance with the PIN and puts the member straight in line", async () => {
    const start = await balance(RIZAL);
    const id = await createBooking(
      db,
      {
        branchSlug: "pulau-kalimantan",
        barber: "any",
        services: [await haircut("pulau-kalimantan")],
        phone: RIZAL,
        payWith: "balance",
        pin: DEMO_MEMBER_PIN,
      },
      now,
      demoProvider,
    );
    const [booking] = await db.select().from(s.bookings).where(eq(s.bookings.id, id));
    expect(booking).toMatchObject({ status: "paid", paidWithBalance: true, paymentId: null });
    expect(await balance(RIZAL)).toBe(start - (booking?.amount ?? 0));
    const [entry] = await db.select().from(s.queueEntries).where(eq(s.queueEntries.bookingId, id));
    expect(entry).toMatchObject({ source: "online", displayName: "Rizal" });

    // Prepaid money, not new QRIS money, on the day's takings.
    const takings = await todayTakings(db, booking?.branchId ?? "", DAY);
    expect(takings.prepaid.balance).toBeGreaterThanOrEqual(booking?.amount ?? 0);

    // The receipt says it was paid from balance, and the member earns when it is done.
    if (!entry) throw new Error("no entry");
    await seat(id);
    await db.transaction((tx) => earnForOnlineVisit(tx, entry, now));
    await db
      .update(s.queueEntries)
      .set({ status: "done", finishedAt: now })
      .where(eq(s.queueEntries.id, entry.id));
    const receipt = await visitReceipt(db, entry.id, "https://example.test");
    expect(receipt?.facts.paid).toEqual([{ label: "Saldo member", amount: booking?.amount }]);
  });

  it("refuses a wrong PIN and a balance that is too low, spending nothing", async () => {
    const start = await balance(RIZAL);
    const pick = [await haircut("citra-niaga")];
    await expect(
      createBooking(
        db,
        {
          branchSlug: "citra-niaga",
          barber: "any",
          services: pick,
          phone: RIZAL,
          payWith: "balance",
          pin: "000001",
        },
        now,
        demoProvider,
      ),
    ).rejects.toThrow(MemberError);
    await expect(
      createBooking(
        db,
        {
          branchSlug: "citra-niaga",
          barber: "any",
          services: pick,
          phone: BRAM,
          payWith: "balance",
          pin: DEMO_MEMBER_PIN,
        },
        now,
        demoProvider,
      ),
    ).rejects.toThrow(/Saldo kurang/);
    expect(await balance(RIZAL)).toBe(start);
    const [rizal] = await db.select().from(s.customers).where(eq(s.customers.phone, RIZAL));
    const unpaid = await db
      .select()
      .from(s.bookings)
      .where(and(eq(s.bookings.customerId, rizal?.id ?? ""), eq(s.bookings.status, "pending")));
    expect(unpaid).toHaveLength(0);
  });
});
