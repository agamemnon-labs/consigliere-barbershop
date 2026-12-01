import { describe, expect, it } from "vitest";
import { maskId, maskPhone, redactContacts } from "./privacy.ts";

describe("maskPhone", () => {
  it("keeps the first and last four digits", () => {
    expect(maskPhone("6281234567890")).toBe("0812-••••-7890");
    expect(maskPhone("0812 3456 789")).toBe("0812-••••-6789");
    expect(maskPhone("123")).toBe("••••");
  });
});

describe("maskId", () => {
  it("keeps the last four characters", () => {
    expect(maskId("5123456789")).toBe("••••6789");
  });
});

describe("redactContacts", () => {
  it("hides phone numbers in any common spelling", () => {
    expect(redactContacts("wa aku 081234567890 ya")).toBe("wa aku 0812-••••-7890 ya");
    expect(redactContacts("nomorku +62 812-3456-7890")).toBe("nomorku 0812-••••-7890");
    expect(redactContacts("0812 3456 7890")).toBe("0812-••••-7890");
  });

  it("hides email addresses and 6-digit codes", () => {
    expect(redactContacts("email rizal.s@gmail.com")).toBe("email •••@gmail.com");
    expect(redactContacts("kodenya 482913")).toBe("kodenya ••••••");
  });

  it("leaves prices, times and normal text alone", () => {
    const text = "Potong 80K, buka 10.00 sampai 22.00, antre 3 orang";
    expect(redactContacts(text)).toBe(text);
    expect(redactContacts("Rp150.000")).toBe("Rp150.000");
  });
});
