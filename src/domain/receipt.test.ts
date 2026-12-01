import { describe, expect, it } from "vitest";
import {
  linkSubject,
  paidLines,
  paidParts,
  parseLinkSubject,
  type ReceiptFacts,
  receiptTemplateParams,
  receiptText,
} from "./receipt";

const base: ReceiptFacts = {
  brandName: "Consigliere",
  name: "Bram",
  branch: "Juanda",
  barber: "Dimas",
  when: "Sen, 1 Des, 15.42",
  items: [
    { name: "Haircut", price: 80_000 },
    { name: "Hair wash", price: 15_000 },
  ],
  discounts: 0,
  pointsRedeemed: 0,
  total: 95_000,
  paid: [{ label: "EDC QRIS", amount: 95_000 }],
  member: null,
  url: "https://example.test/struk/abc",
};

describe("receiptText", () => {
  it("lists the visit, the total, how it was paid and the web link", () => {
    const text = receiptText(base);
    expect(text).toContain("Struk Consigliere, cabang Juanda");
    expect(text).toContain("Sen, 1 Des, 15.42, dengan Dimas");
    expect(text).toContain("Haircut: Rp80.000");
    expect(text).toContain("Total: Rp95.000");
    expect(text).toContain("Dibayar pakai EDC QRIS");
    expect(text).toContain("Struk lengkap: https://example.test/struk/abc");
    expect(text).toContain("Makasih, Kak Bram.");
  });

  it("shows points only for members", () => {
    expect(receiptText(base)).not.toMatch(/poin/i);
    const member = receiptText({ ...base, member: { earned: 9, points: 128 } });
    expect(member).toContain("Poin: +9 dari kunjungan ini, total sekarang 128");
    expect(receiptText({ ...base, member: { earned: 0, points: 40 } })).toContain("Poin kamu sekarang 40");
  });

  it("names a points discount and has no emoji or Markdown", () => {
    const text = receiptText({ ...base, discounts: 10_000, pointsRedeemed: 100, total: 85_000 });
    expect(text).toContain("Diskon tukar 100 poin: −Rp10.000");
    expect(text).not.toMatch(/[*_#]|\p{Extended_Pictographic}/u);
  });

  it("works without a name", () => {
    expect(receiptText({ ...base, name: null })).toContain("Makasih, Kak. Sampai");
  });
});

describe("paidParts", () => {
  it("splits online, credit, balance and the EDC rest", () => {
    expect(
      paidParts({
        method: "mixed",
        counterTotal: 50_000,
        creditUsed: 0,
        balanceUsed: 20_000,
        online: 80_000,
      }),
    ).toEqual([
      { label: "QRIS online", amount: 80_000 },
      { label: "Saldo member", amount: 20_000 },
      { label: "EDC", amount: 30_000 },
    ]);
    expect(
      paidParts({ method: "edc_card", counterTotal: 80_000, creditUsed: 0, balanceUsed: 0, online: 0 }),
    ).toEqual([{ label: "EDC kartu", amount: 80_000 }]);
    expect(
      paidParts({ method: null, counterTotal: 0, creditUsed: 0, balanceUsed: 0, online: 80_000 }),
    ).toEqual([{ label: "QRIS online", amount: 80_000 }]);
  });

  it("prints one line for one source and a list for a split", () => {
    expect(paidLines([{ label: "Saldo member", amount: 1 }])).toEqual(["Dibayar pakai Saldo member"]);
    expect(
      paidLines([
        { label: "QRIS online", amount: 80_000 },
        { label: "EDC", amount: 30_000 },
      ]),
    ).toEqual(["Dibayar pakai:", "- QRIS online Rp80.000", "- EDC Rp30.000"]);
  });
});

describe("link subjects", () => {
  it("round-trips a booking or member id", () => {
    const id = "0f8a3c2e-1b4d-4e5f-9a6b-7c8d9e0f1a2b";
    expect(linkSubject({ kind: "booking", id })).toBe("b0f8a3c2e1b4d4e5f9a6b7c8d9e0f1a2b");
    expect(parseLinkSubject(linkSubject({ kind: "booking", id }))).toEqual({ kind: "booking", id });
    expect(parseLinkSubject(linkSubject({ kind: "member", id }))).toEqual({ kind: "member", id });
    expect(parseLinkSubject("x0f8a3c2e1b4d4e5f9a6b7c8d9e0f1a2b")).toBeNull();
    expect(parseLinkSubject("struk")).toBeNull();
  });
});

describe("receiptTemplateParams", () => {
  it("gives a WhatsApp template its five values", () => {
    expect(receiptTemplateParams({ ...base, member: { earned: 9, points: 128 } })).toEqual([
      "Bram",
      "Juanda",
      "Rp95.000",
      "+9 poin, total 128",
      "https://example.test/struk/abc",
    ]);
  });
});
