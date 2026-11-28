import { describe, expect, it } from "vitest";
import { levelSeed } from "@/db/seed/data";
import { brand, dressFor } from "./brand";

describe("house dress code", () => {
  it("dresses every seeded level", () => {
    for (const l of levelSeed) expect(dressFor(l.slug)?.wear).toBeTruthy();
  });

  it("gives every level its own outfit", () => {
    const wears = Object.values(brand.dressCode).map((d) => d.wear);
    expect(new Set(wears).size).toBe(wears.length);
  });

  it("returns null for a level it does not know", () => {
    expect(dressFor("apprentice")).toBeNull();
    expect(dressFor(null)).toBeNull();
  });
});
