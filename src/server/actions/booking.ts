"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, isDemoDatabase, schema as s } from "@/db";
import { BookingError, normalizePhone } from "@/domain/booking";
import { MemberError } from "@/domain/membership";
import { createBooking, memberByPhone, settlePayment } from "@/server/booking";
import { PaymentError, paymentProvider } from "@/server/payments";
import { clientIp, hitAll, LIMITS, waitText } from "@/server/throttle";

export type BookState = { error?: string; values?: { name: string; phone: string } };

/**
 * The booking form asks this as the number is typed: a member skips the name and
 * may pay from balance. Says only yes or no, never whose number it is.
 */
export async function isMemberPhone(input: string): Promise<boolean> {
  const phone = normalizePhone(input);
  if (!phone) return false;
  const db = await getDb();
  const limit = await hitAll(db, [[`member-check-ip:${await clientIp()}`, LIMITS.memberCheck]]);
  if (!limit.ok) return false;
  return (await memberByPhone(db, phone)) !== null;
}

const input = z.object({
  branchSlug: z.string().min(1),
  barber: z.string().min(1, "Pilih barber dulu."),
  services: z
    .array(z.string())
    .min(1, "Pilih minimal satu layanan.")
    .max(6, "Paling banyak enam layanan sekali pesan."),
  // A member's card already has a name; the server asks for one only from non-members.
  name: z.string().trim().max(60, "Nama terlalu panjang."),
  phone: z.string().trim().min(1, "Nomor WhatsApp wajib diisi."),
  pay: z.enum(["qris", "balance"]).default("qris"),
  pin: z.string().trim().max(6).optional(),
});

/** "Bayar dengan QRIS": prices, saves a pending booking, and opens its ticket page with the QR. */
export async function book(_prev: BookState, form: FormData): Promise<BookState> {
  const values = { name: String(form.get("name") ?? ""), phone: String(form.get("phone") ?? "") };
  const parsed = input.safeParse({
    branchSlug: form.get("branch"),
    barber: form.get("barber"),
    services: form.getAll("service"),
    name: form.get("name") ?? "",
    phone: form.get("phone"),
    pay: form.get("pay") || undefined,
    pin: form.get("pin") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.", values };

  // Each booking makes a payment charge: no flooding from one client.
  const db = await getDb();
  const ip = await clientIp();
  const limit = await hitAll(db, [[`booking-ip:${ip}`, LIMITS.booking]]);
  if (!limit.ok)
    return { error: `Terlalu banyak pesanan dari perangkat ini. ${waitText(limit.retryAfterSec)}`, values };
  if (parsed.data.pay === "balance") {
    // PIN tries share the member sign-in caps, on top of the card's own five-try lock.
    const pinLimit = await hitAll(db, [
      [`member-pin:${phone}`, LIMITS.memberSignIn],
      [`member-pin-ip:${ip}`, LIMITS.memberSignInIp],
    ]);
    if (!pinLimit.ok)
      return { error: `Terlalu banyak coba PIN. ${waitText(pinLimit.retryAfterSec)}`, values };
  }

  let id: string;
  try {
    id = await createBooking(
      db,
      {
        branchSlug: parsed.data.branchSlug,
        barber: parsed.data.barber,
        services: parsed.data.services.map((serviceId) => {
          const variantId = form.get(`variant-${serviceId}`);
          return typeof variantId === "string" && variantId ? { serviceId, variantId } : { serviceId };
        }),
        name: parsed.data.name,
        phone,
        payWith: parsed.data.pay,
        ...(parsed.data.pin ? { pin: parsed.data.pin } : {}),
      },
      new Date(),
      paymentProvider(),
      { enforceHours: !isDemoDatabase() },
    );
  } catch (error) {
    if (error instanceof BookingError || error instanceof MemberError)
      return { error: error.message, values };
    if (error instanceof PaymentError) {
      console.error(error);
      return { error: "Pembayaran sedang bermasalah. Coba lagi sebentar, ya.", values };
    }
    throw error;
  }
  redirect(`/tiket/${id}`);
}

/**
 * Demo and test keys only: pay without a phone. With the demo provider the
 * booking settles right here; with Xendit test keys the webhook settles it.
 */
export async function simulatePayment(bookingId: string): Promise<{ error?: string }> {
  const payments = paymentProvider();
  if (!payments.testMode) return { error: "Simulasi hanya ada di mode demo." };
  if (!z.uuid().safeParse(bookingId).success) return { error: "Booking tidak ditemukan." };
  const db = await getDb();
  const [booking] = await db.select().from(s.bookings).where(eq(s.bookings.id, bookingId));
  if (!booking?.paymentId || booking.status !== "pending")
    return { error: "Booking ini tidak menunggu bayar." };

  const charge = { paymentId: booking.paymentId, reference: booking.id, amount: booking.amount };
  try {
    await payments.simulatePaid(charge);
  } catch (error) {
    if (error instanceof PaymentError) return { error: "Simulasi gagal. Coba lagi." };
    throw error;
  }
  if (payments.name === "demo") {
    await settlePayment(db, { ...charge, status: "paid", amount: booking.amount }, new Date());
  }
  return {};
}
