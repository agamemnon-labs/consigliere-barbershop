import { expect, test } from "@playwright/test";

test("a customer takes a number, pays by (demo) QRIS and lands in the queue", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ambil nomor antrean" }).click();
  // Step 1: where.
  await expect(page.getByRole("heading", { name: "Mau cukur di mana?" })).toBeVisible();
  await page.getByRole("link", { name: /Citra Niaga/ }).click();
  await expect(page).toHaveURL(/\/antre\?cabang=citra-niaga$/);

  // Step 2: who. The fastest barber is picked already.
  await expect(page.getByRole("heading", { name: "Mau dicukur siapa?" })).toBeVisible();
  await expect(page.getByLabel("Siapa saja, paling cepat")).toBeChecked();
  await page.getByRole("button", { name: "Lanjut" }).click();

  // Step 3: what. Haircut is on; extras open downward by group.
  await expect(page.getByLabel("Haircut")).toBeChecked();
  await page.locator("summary", { hasText: "Perawatan" }).click();
  // Tap the card itself, the way a thumb does; the real checkbox is visually hidden.
  await page.locator("label", { hasText: "Classic Shaving" }).click();
  await expect(page.getByLabel("Classic Shaving")).toBeChecked();
  await page.getByRole("button", { name: "Lanjut" }).click();

  // Step 4: number, name, pay. Arriving here must not have submitted the empty form.
  await expect(page.getByRole("heading", { name: "Nomor WhatsApp kamu?" })).toBeVisible();
  await expect(page.locator("input:user-invalid")).toHaveCount(0);
  await page.getByLabel("Nomor WhatsApp").fill("0812 9999 0001");
  await page.getByLabel("Nama", { exact: true }).fill("Bima");
  await page.getByRole("button", { name: /^Bayar .+ pakai QRIS$/ }).click();

  await expect(page).toHaveURL(/\/tiket\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Bayar dengan QRIS" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^QRIS untuk membayar/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulasikan pembayaran" }).click();
  await expect(page.getByRole("heading", { name: "Kamu di antrean, Bima" })).toBeVisible();
  await expect(page.getByRole("figure", { name: /^Nomor antrean C \d{3}/ })).toBeVisible();
  await page.getByText("Rincian pesanan").click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Classic Shaving", visible: true }),
  ).toBeVisible();
  // The bottom bar now leads back to this ticket.
  await expect(page.getByRole("link", { name: /^Tiketku C \d{3}$/ })).toBeVisible();
});

test("a wrong WhatsApp number gets a plain error and keeps what was typed", async ({ page }) => {
  await page.goto("/antre?cabang=pulau-kalimantan");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nomor WhatsApp").fill("12345");
  await page.getByLabel("Nama", { exact: true }).fill("Raka");
  await page.getByRole("button", { name: /^Bayar .+ pakai QRIS$/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Nomor WhatsApp" })).toContainText("belum benar");
  await expect(page.getByLabel("Nama", { exact: true })).toHaveValue("Raka");
});

test("a member's number skips the name and can pay from balance with the PIN", async ({ page }) => {
  await page.goto("/antre?cabang=pulau-kalimantan");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nomor WhatsApp").fill("0812-0000-0003");
  await expect(page.getByText("Nomor ini member")).toBeVisible();
  await expect(page.getByLabel("Nama", { exact: true })).toHaveCount(0);

  await page.locator("label", { hasText: "Saldo member" }).click();
  await expect(page.getByLabel("Saldo member")).toBeChecked();
  await page.getByLabel("PIN kartu member").fill("482913");
  await page.getByRole("button", { name: /^Bayar .+ pakai saldo$/ }).click();

  // Paid on the spot: no QRIS, straight into the line under the member's own name.
  await expect(page).toHaveURL(/\/tiket\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Lunas pakai saldo, nomormu sudah masuk")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kamu di antrean, Dimas" })).toBeVisible();
});

test("the payment webhook refuses calls without the gateway's token", async ({ request }) => {
  const res = await request.post("/api/pembayaran/xendit", { data: { event: "payment.capture" } });
  expect([401, 503]).toContain(res.status());
});
