import { describe, expect, it } from "vitest";
import { addDays, hoursState, shopClock, shopDate, weekday } from "./time";

describe("shop time (WITA)", () => {
  it("rolls over to the next day at 16:00 UTC", () => {
    expect(shopDate(new Date("2026-11-22T15:59:00Z"))).toBe("2026-11-22");
    expect(shopDate(new Date("2026-11-22T16:00:00Z"))).toBe("2026-11-23");
  });
  it("formats clock time the Indonesian way", () => {
    expect(shopClock(new Date("2026-11-22T06:40:00Z"))).toBe("14.40");
  });
  it("does calendar maths on plain dates", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekday("2026-11-22")).toBe(0);
  });
  it("tells before opening, open and after closing apart in WITA", () => {
    const hours = ["10:00", "21:00"] as const;
    expect(hoursState(new Date("2026-12-13T22:40:00Z"), hours)).toBe("before"); // 06.40 WITA
    expect(hoursState(new Date("2026-12-14T02:00:00Z"), hours)).toBe("open"); // 10.00
    expect(hoursState(new Date("2026-12-14T12:59:00Z"), hours)).toBe("open"); // 20.59
    expect(hoursState(new Date("2026-12-14T13:00:00Z"), hours)).toBe("after"); // 21.00
    expect(hoursState(new Date(), null)).toBeNull();
  });
});
