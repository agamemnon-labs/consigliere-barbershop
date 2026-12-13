import { and, eq, inArray } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import * as s from "@/db/schema";
import { onContact, onStart, onStop } from "./chat/receipt-chat";
import { type Cashier, payAndFinish } from "./checkout";
import { enqueue } from "./enqueue";
import { findMember } from "./membership";
import {
  linkPhone,
  linkToken,
  queueVisitReceipt,
  readLinkToken,
  telegramLink,
  visitReceipt,
} from "./receipts";
import { deliver } from "./whatsapp";

const DAY = "2026-11-23";
const now = new Date(`${DAY}T15:00:00+08:00`);
const SITE = "https://example.test";
let db: Database;
let cashier: Cashier;
let barberId: string;
let branchId: string;
let haircut: string;

beforeAll(async () => {
  db = (await createDemoDb({ from: DAY, days: 1, staffPassword: "x".repeat(12) })) as unknown as Database;
  const [user] = await db
    .select()
    .from(s.users)
    .where(eq(s.users.email, "kasir.kalimantan@consigliere.test"));
  if (!user?.branchId) throw new Error("no cashier");
  cashier = { id: user.id, role: user.role, branchId: user.branchId };
  branchId = user.branchId;
  const [shift] = await db
    .select()
    .from(s.barberShifts)
    .where(and(eq(s.barberShifts.branchId, branchId), eq(s.barberShifts.date, DAY)));
  if (!shift) throw new Error("no shift");
  barberId = shift.barberId;
  const [svc] = await db.select().from(s.services).where(eq(s.services.slug, "haircut"));
  if (!svc) throw new Error("no haircut");
  haircut = svc.id;
}, 60_000);

/** A walk-in in the chair, for a customer with this phone. */
async function seated(name: string, phone: string) {
  const [existing] = await db.select().from(s.customers).where(eq(s.customers.phone, phone));
  const customer = existing ?? (await db.insert(s.customers).values({ name, phone }).returning())[0];
  const entry = await db.transaction((tx) =>
    enqueue(tx, {
      branchId,
      barberId,
      date: DAY,
      source: "walkin",
      displayName: name.split(" ")[0] ?? name,
      estimatedMin: 30,
      customerId: customer?.id ?? null,
    }),
  );
  await db
    .update(s.queueEntries)
    .set({ status: "in_service", startedAt: now })
    .where(eq(s.queueEntries.id, entry.id));
  return entry.id;
}

function telegramRecorder() {
  const sent: { chatId: string; text: string }[] = [];
  return {
    sent,
    send: async (chatId: string, text: string) => {
      sent.push({ chatId, text });
      return String(sent.length);
    },
  };
}

describe("link tokens", () => {
  it("signs a payload Telegram accepts and rejects a forged one", () => {
    const target = { kind: "booking" as const, id: "0f8a3c2e-1b4d-4e5f-9a6b-7c8d9e0f1a2b" };
    const token = linkToken(target);
    expect(token).toMatch(/^[\w-]{1,64}$/);
    expect(readLinkToken(token)).toEqual(target);
    expect(readLinkToken(`${token.slice(0, -1)}${token.endsWith("x") ? "y" : "x"}`)).toBeNull();
    expect(readLinkToken(`m${token.slice(1)}`)).toBeNull();
    expect(readLinkToken("struk")).toBeNull();
    expect(telegramLink(target)).toBe(`https://t.me/ConsigliereBarberbot?start=${token}`);
  });
});

describe("receipts after paying at the counter", () => {
  it("sends a regular customer's receipt to the linked chat, without points", async () => {
    const entryId = await seated("Andi Saputra", "6281311110001");
    await linkPhone(db, { channel: "telegram", chatId: "1001" }, "6281311110001");
    await payAndFinish(db, { entryId, items: [{ serviceId: haircut }], edc: "edc_qris" }, cashier, now);

    const ids = await queueVisitReceipt(db, entryId, SITE);
    expect(ids).toHaveLength(1);
    const telegram = telegramRecorder();
    await deliver(db, ids, { telegram: telegram.send, sender: null });

    expect(telegram.sent).toHaveLength(1);
    const [msg] = telegram.sent;
    expect(msg?.chatId).toBe("1001");
    expect(msg?.text).toContain("Haircut: Rp");
    expect(msg?.text).toContain("Dibayar pakai EDC QRIS");
    expect(msg?.text).toContain(`${SITE}/struk/`);
    expect(msg?.text).toContain("Kak Andi");
    expect(msg?.text).not.toMatch(/poin/i);
    const rows = await db.select().from(s.outbox).where(inArray(s.outbox.id, ids));
    expect(rows[0]).toMatchObject({ channel: "telegram", kind: "receipt", status: "sent", to: "1001" });
  });

  it("adds points earned and the new total for a member", async () => {
    const bram = await findMember(db, "6281200000001", now);
    if (!bram) throw new Error("no demo member");
    const entryId = await seated("Bram", bram.phone);
    await linkPhone(db, { channel: "telegram", chatId: "1002" }, bram.phone);
    await payAndFinish(
      db,
      { entryId, items: [{ serviceId: haircut }], edc: "edc_card", member: { id: bram.id } },
      cashier,
      now,
    );
    const receipt = await visitReceipt(db, entryId, SITE);
    const after = await findMember(db, bram.phone, now);
    expect(receipt?.facts.member?.earned).toBeGreaterThan(0);
    expect(receipt?.facts.member?.points).toBe(after?.points);
    expect(receipt?.text).toContain(`total sekarang ${after?.points}`);
  });

  it("sends nothing when no chat asked for it, and nothing before the visit is paid", async () => {
    const entryId = await seated("Citra", "6281311110003");
    expect(await queueVisitReceipt(db, entryId, SITE)).toEqual([]);
    await payAndFinish(db, { entryId, items: [{ serviceId: haircut }], edc: "edc_qris" }, cashier, now);
    expect(await queueVisitReceipt(db, entryId, SITE)).toEqual([]);
  });

  it("is only logged while Telegram isn't set up", async () => {
    const entryId = await seated("Dodi", "6281311110004");
    await linkPhone(db, { channel: "telegram", chatId: "1004" }, "6281311110004");
    await payAndFinish(db, { entryId, items: [{ serviceId: haircut }], edc: "edc_qris" }, cashier, now);
    const ids = await queueVisitReceipt(db, entryId, SITE);
    await deliver(db, ids, { telegram: null, sender: null });
    const [row] = await db
      .select()
      .from(s.outbox)
      .where(eq(s.outbox.id, ids[0] ?? ""));
    expect(row?.status).toBe("logged");
  });
});

describe("the bot's receipt commands", () => {
  it("only links the sender's own number, and sends today's receipt right away", async () => {
    const entryId = await seated("Eko Prasetyo", "6281311110005");
    await payAndFinish(db, { entryId, items: [{ serviceId: haircut }], edc: "edc_qris" }, cashier, now);

    const other = await onContact(db, "2001", { phone: "6281311110005", own: false }, SITE, now);
    expect(other.text).toContain("nomor orang lain");
    expect(await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "2001"))).toHaveLength(0);

    const own = await onContact(db, "2001", { phone: "+62 813-1111-0005", own: true }, SITE, now);
    expect(own.text).toContain("Sip, Kak Eko");
    expect(own.text).toContain("Ini struk hari ini");
    expect(own.markup).toEqual({ remove_keyboard: true });
  });

  it("asks for the contact on /struk and turns down a bad link", async () => {
    const ask = await onStart(db, "2002", "struk", SITE);
    expect(ask.markup).toMatchObject({ keyboard: [[{ request_contact: true }]] });
    const bad = await onStart(db, "2002", "b".repeat(49), SITE);
    expect(bad.text).toContain("tidak berlaku");
  });

  it("links a member card by its signed link", async () => {
    const bram = await findMember(db, "6281200000001", now);
    if (!bram) throw new Error("no demo member");
    const reply = await onStart(db, "2003", linkToken({ kind: "member", id: bram.id }), SITE);
    expect(reply.text).toContain("struk dan poinmu");
    const [link] = await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "2003"));
    expect(link?.phone).toBe(bram.phone);
  });

  it("links a booking, sends its online receipt when done, and /stop unlinks everything", async () => {
    const [customer] = await db
      .insert(s.customers)
      .values({ name: "Fajar", phone: "6281311110006" })
      .returning();
    const [booking] = await db
      .insert(s.bookings)
      .values({
        customerId: customer?.id ?? "",
        branchId,
        barberId,
        services: [{ serviceId: haircut, name: "Haircut", price: 80_000, durationMin: 30 }],
        amount: 80_000,
        status: "paid",
        expiresAt: now,
        paidAt: now,
      })
      .returning();
    if (!booking) throw new Error("no booking");
    const reply = await onStart(db, "2004", linkToken({ kind: "booking", id: booking.id }), SITE);
    expect(reply.text).toContain("Sip, Kak Fajar. Struk kunjungan ini dikirim ke sini");

    const entry = await db.transaction((tx) =>
      enqueue(tx, {
        branchId,
        barberId,
        date: DAY,
        source: "online",
        displayName: "Fajar",
        estimatedMin: 30,
        customerId: customer?.id ?? null,
        bookingId: booking.id,
      }),
    );
    await db
      .update(s.queueEntries)
      .set({ status: "done", startedAt: now, finishedAt: now })
      .where(eq(s.queueEntries.id, entry.id));
    const ids = await queueVisitReceipt(db, entry.id, SITE);
    expect(ids).toHaveLength(1);
    const [row] = await db
      .select()
      .from(s.outbox)
      .where(eq(s.outbox.id, ids[0] ?? ""));
    expect(row?.to).toBe("2004");
    expect(row?.body).toContain("Total: Rp80.000");
    expect(row?.body).toContain("Dibayar pakai QRIS online");
    expect(row?.body).toContain(`${SITE}/tiket/${booking.id}`);

    expect(await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "2004"))).toHaveLength(1);
    expect((await onStop(db, "2004")).text).toContain("tidak dikirim ke sini lagi");
    expect(await db.select().from(s.chatLinks).where(eq(s.chatLinks.chatId, "2004"))).toHaveLength(0);
    expect((await onStop(db, "2004")).text).toContain("belum menerima struk");
  });
});
