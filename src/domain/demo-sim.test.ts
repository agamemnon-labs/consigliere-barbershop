import { describe, expect, it } from "vitest";
import { arrivals, cutMinutes, type SimBranch, type SimEntry, simulate } from "./demo-sim";

const date = "2026-12-01";
const at = (hhmm: string) => new Date(`${date}T${hhmm}:00+08:00`);

const branch = (slug: string, barbers = 4): SimBranch => ({
  id: `b-${slug}`,
  slug,
  hours: { open: at("10:00"), close: at("21:00") },
  barbers: Array.from({ length: barbers }, (_, i) => ({
    id: `${slug}-${i}`,
    haircutPrice: 80_000 + i * 15_000,
  })),
});

const catalog = {
  haircut: { serviceId: "svc-cut", name: "Haircut" },
  extras: [{ serviceId: "svc-wash", name: "Hair wash", price: 25_000 }],
};

function ids() {
  let n = 0;
  return () => `sim-${++n}`;
}

function run(now: Date, entries: SimEntry[] = [], state: Parameters<typeof simulate>[0]["state"] = null) {
  return simulate({ date, now, branches: [branch("a"), branch("b")], entries, catalog, state, newId: ids() });
}

describe("demo simulator", () => {
  it("does nothing before the shop opens", () => {
    const r = run(at("09:30"));
    expect(r.added).toHaveLength(0);
    expect(r.sales).toHaveLength(0);
  });

  it("draws the same customers for the same date and branch", () => {
    expect(arrivals(date, branch("a"))).toEqual(arrivals(date, branch("a")));
    expect(arrivals(date, branch("a"))).not.toEqual(arrivals(date, branch("b")));
  });

  it("is busier after work than in the late morning, and stops taking people before closing", () => {
    const list = arrivals(date, branch("a"));
    const inHour = (h: number) =>
      list.filter((a) => a.at >= at(`${h}:00`) && a.at < at(`${h + 1}:00`)).length;
    expect(inHour(17) + inHour(18)).toBeGreaterThan(inHour(10) + inHour(11));
    expect(list.every((a) => a.at < at("20:30"))).toBe(true);
  });

  it("serves the day: arrivals, calls, cuts and paid bills that add up", () => {
    const r = run(at("15:00"));
    expect(r.added.length).toBeGreaterThan(20);
    const done = r.added.filter((e) => e.status === "done");
    expect(done.length).toBeGreaterThan(10);
    expect(r.sales.map((s) => s.entryId).sort()).toEqual(done.map((e) => e.id).sort());
    for (const e of done) {
      expect(e.finishedAt?.getTime()).toBe((e.startedAt?.getTime() ?? 0) + cutMinutes(e) * 60_000);
      expect(e.calledAt && e.startedAt && e.calledAt < e.startedAt).toBe(true);
    }
    for (const s of r.sales) expect(s.total).toBe(s.items.reduce((sum, i) => sum + i.price, 0));
  });

  it("keeps each chair to one customer and tickets unique per branch", () => {
    const r = run(at("19:00"));
    for (const b of ["a", "b"]) {
      const tickets = r.added.filter((e) => e.branchId === `b-${b}`).map((e) => e.ticketNo);
      expect(new Set(tickets).size).toBe(tickets.length);
      for (let i = 0; i < 4; i++) {
        const line = r.added.filter((e) => e.barberId === `${b}-${i}`);
        expect(line.filter((e) => e.status === "in_service").length).toBeLessThanOrEqual(1);
        expect(line.filter((e) => e.status === "called").length).toBeLessThanOrEqual(1);
        const cuts = line
          .filter((e) => e.startedAt && e.finishedAt)
          .sort((x, y) => (x.startedAt?.getTime() ?? 0) - (y.startedAt?.getTime() ?? 0));
        cuts.slice(1).forEach((c, k) => {
          expect(c.startedAt?.getTime()).toBeGreaterThanOrEqual(cuts[k]?.finishedAt?.getTime() ?? 0);
        });
      }
    }
  });

  it("ends in the same place whether it runs once or every few minutes", () => {
    const once = run(at("16:00"));
    let entries: SimEntry[] = [];
    let state = null as Parameters<typeof simulate>[0]["state"];
    const newId = ids();
    let sales = 0;
    for (let m = 0; m <= 6 * 60; m += 7) {
      const now = new Date(at("10:00").getTime() + m * 60_000);
      const r = simulate({ date, now, branches: [branch("a"), branch("b")], entries, catalog, state, newId });
      const changed = new Map(r.changed.map((e) => [e.id, e]));
      entries = [...entries.map((e) => changed.get(e.id) ?? e), ...r.added];
      state = r.state;
      sales += r.sales.length;
    }
    const last = simulate({
      date,
      now: at("16:00"),
      branches: [branch("a"), branch("b")],
      entries,
      catalog,
      state,
      newId,
    });
    sales += last.sales.length;
    expect(entries.length + last.added.length).toBe(once.added.length);
    expect(sales).toBe(once.sales.length);
  });

  it("never moves a real customer, and holds the line behind one at the front", () => {
    const real: SimEntry = {
      id: "real-1",
      branchId: "b-a",
      barberId: "a-0",
      position: 1,
      ticketNo: 1,
      displayName: "Pengunjung",
      source: "online",
      status: "waiting",
      calledAt: null,
      graceUntil: null,
      startedAt: null,
      finishedAt: null,
      lateMoves: 0,
      estimatedMin: 30,
      createdAt: at("09:50"),
      owned: false,
    };
    const r = run(at("18:00"), [real]);
    expect(r.changed).toHaveLength(0);
    const behind = r.added.filter((e) => e.barberId === "a-0");
    expect(behind.every((e) => e.status === "waiting")).toBe(true);
    expect(r.sales.some((s) => s.barberId === "a-0")).toBe(false);
  });

  it("starts fresh on a new day", () => {
    const r = run(at("10:30"), [], {
      date: "2026-11-30",
      at: "2026-11-30T12:00:00.000Z",
      arrived: { "b-a": 40 },
    });
    expect(r.state.date).toBe(date);
    expect(r.added.length).toBeGreaterThan(0);
  });
});
