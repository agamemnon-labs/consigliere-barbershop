/**
 * The demo shop's day, simulated. Fictional customers walk in or book online at
 * each branch through the day (busier after work), and the "bot cashier" calls,
 * seats, finishes and bills them, so the public demo looks like a working shop.
 *
 * Pure: the server loads today's entries, this moves them forward to `now` in
 * one-minute steps, and the server writes the difference. Arrivals are
 * deterministic per date and branch, so any number of catch-up runs ends in the
 * same day.
 *
 * The simulator only ever touches its own customers (no customer record, no
 * booking). A real visitor's ticket, or a walk-in the cashier typed in, is left to
 * people: when one reaches the front of a line, that line waits for the cashier.
 */
import { activeEntries, callable, nextPosition, type QueueStatus } from "./queue.ts";

export type SimEntry = {
  id: string;
  branchId: string;
  barberId: string;
  position: number;
  ticketNo: number;
  displayName: string | null;
  source: "online" | "walkin";
  status: QueueStatus;
  calledAt: Date | null;
  graceUntil: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  lateMoves: number;
  estimatedMin: number;
  createdAt: Date;
  /** Made by the simulator: no customer record and no booking behind it. */
  owned: boolean;
};

export type SimBranch = {
  id: string;
  slug: string;
  /** Opening and closing instants today, or null when the branch is closed. */
  hours: { open: Date; close: Date } | null;
  /** Barbers on duty here today, with their haircut price. */
  barbers: { id: string; haircutPrice: number }[];
};

export type SimCatalog = {
  haircut: { serviceId: string; name: string };
  /** Fixed-price add-ons a customer sometimes takes with the cut. */
  extras: { serviceId: string; name: string; price: number }[];
};

export type SimSale = {
  entryId: string;
  branchId: string;
  barberId: string;
  at: Date;
  items: { serviceId: string; name: string; price: number; discount: number }[];
  total: number;
  method: "edc_qris" | "edc_card";
};

export type SimRating = { entryId: string; branchId: string; barberId: string; score: number };

/** How far the simulation got. Kept between runs so arrivals are never added twice. */
export type SimState = { date: string; at: string; arrived: Record<string, number> };

export type SimResult = {
  state: SimState;
  /** Entries the simulator created this run, in their final state. */
  added: SimEntry[];
  /** Existing entries whose fields changed this run, in their final state. */
  changed: SimEntry[];
  sales: SimSale[];
  ratings: SimRating[];
};

/** No new walk-ins in the last half hour before closing. */
const LAST_CALL_MIN = 30;
/** A line this long (in the chair included) and a newcomer goes elsewhere or home. */
const FULL_LINE = 5;
const GRACE_MIN = 5;
const MINUTE = 60_000;

/** Customers per branch per hour from 10.00 to 20.00: quiet late morning, a lunch bump, busy after work. */
const PER_HOUR = [2, 2.4, 3.2, 3, 2.6, 3, 4, 5, 5.6, 5, 3];

/** Fictional first names. Common enough to belong to nobody in particular. */
export const SIM_NAMES = [
  "Agus",
  "Andi",
  "Arif",
  "Bagas",
  "Bayu",
  "Bima",
  "Budi",
  "Dani",
  "Dedi",
  "Dimas",
  "Eko",
  "Fadil",
  "Fajar",
  "Farhan",
  "Galih",
  "Gilang",
  "Hadi",
  "Hendra",
  "Ilham",
  "Indra",
  "Iqbal",
  "Irfan",
  "Joko",
  "Lukman",
  "Rafi",
  "Rahmat",
  "Rendi",
  "Reza",
  "Rian",
  "Rizky",
  "Sandi",
  "Satria",
  "Taufik",
  "Teguh",
  "Wahyu",
  "Yoga",
  "Yusuf",
  "Zaki",
  "Pak Darto",
  "Pak Herman",
  "Om Yanto",
  "Bang Udin",
];

export type Arrival = {
  at: Date;
  name: string;
  source: "online" | "walkin";
  /** 0–1: below 0.35 the customer asks for a barber of their own; otherwise the shortest line. */
  pick: number;
  /** 0–1, used to choose the asked-for barber. */
  who: number;
};

/** Today's customers for one branch, in time order. Same date and branch, same customers. */
export function arrivals(date: string, branch: SimBranch): Arrival[] {
  if (!branch.hours || branch.barbers.length === 0) return [];
  const rand = lcg(hash(`${date}:${branch.slug}`));
  const { open, close } = branch.hours;
  const last = close.getTime() - LAST_CALL_MIN * MINUTE;
  const out: Arrival[] = [];
  // Busier with more barbers on duty; four barbers is the usual crew.
  const crew = branch.barbers.length / 4;
  for (let h = 0; ; h++) {
    const hourStart = open.getTime() + h * 60 * MINUTE;
    if (hourStart >= last) break;
    const rate = (PER_HOUR[h] ?? PER_HOUR.at(-1) ?? 2) * crew;
    const count = Math.floor(rate * (0.7 + rand() * 0.6) + rand());
    for (let i = 0; i < count; i++) {
      const at = hourStart + Math.floor(rand() * 60) * MINUTE;
      if (at >= last) continue;
      out.push({
        at: new Date(at),
        name: SIM_NAMES[Math.floor(rand() * SIM_NAMES.length)] ?? "Andi",
        source: rand() < 0.3 ? "online" : "walkin",
        pick: rand(),
        who: rand(),
      });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * Moves the shop forward from the last run to `now`, one minute at a time.
 * `entries` is today's queue across all branches; `newId` names new entries.
 */
export function simulate(input: {
  date: string;
  now: Date;
  branches: SimBranch[];
  entries: SimEntry[];
  catalog: SimCatalog;
  state: SimState | null;
  newId: () => string;
}): SimResult {
  const { date, now, branches, catalog, newId } = input;
  const state: SimState =
    input.state?.date === date
      ? { date, at: input.state.at, arrived: { ...input.state.arrived } }
      : { date, at: "", arrived: {} };
  const result: SimResult = { state, added: [], changed: [], sales: [], ratings: [] };

  const opens = branches.flatMap((b) => (b.hours ? [b.hours.open.getTime()] : []));
  if (opens.length === 0) return result;
  const firstOpen = Math.min(...opens);
  const from = Math.max(state.at ? new Date(state.at).getTime() + MINUTE : firstOpen, firstOpen);
  const to = Math.floor(now.getTime() / MINUTE) * MINUTE;
  if (to < from) return result;

  const entries = input.entries.map((e) => ({ ...e }));
  const before = new Map(input.entries.map((e) => [e.id, fingerprint(e)]));
  const plans = branches.map((b) => ({ branch: b, list: arrivals(date, b) }));
  const lines = (barberId: string) => entries.filter((e) => e.barberId === barberId);

  for (let t = from; t <= to; t += MINUTE) {
    const at = new Date(t);

    for (const { branch, list } of plans) {
      let n = state.arrived[branch.id] ?? 0;
      while (n < list.length && (list[n]?.at.getTime() ?? Infinity) <= t) {
        const arrival = list[n] as Arrival;
        n++;
        const barberId = chooseBarber(branch, arrival, (id) => activeEntries(lines(id)).length);
        if (!barberId) continue; // every line is full: they try another day
        const line = lines(barberId);
        const ticketNo =
          entries.filter((e) => e.branchId === branch.id).reduce((max, e) => Math.max(max, e.ticketNo), 0) +
          1;
        const entry: SimEntry = {
          id: newId(),
          branchId: branch.id,
          barberId,
          position: nextPosition(line),
          ticketNo,
          displayName: arrival.name,
          source: arrival.source,
          status: "waiting",
          calledAt: null,
          graceUntil: null,
          startedAt: null,
          finishedAt: null,
          lateMoves: 0,
          estimatedMin: 30,
          createdAt: at,
          owned: true,
        };
        entries.push(entry);
        result.added.push(entry);
      }
      state.arrived[branch.id] = n;
    }

    for (const branch of branches) {
      for (const barber of branch.barbers) {
        step(lines(barber.id), at, (entry) => {
          const sale = bill(entry, barber.haircutPrice, catalog, at);
          result.sales.push(sale);
          const score = rating(entry);
          if (score) {
            result.ratings.push({
              entryId: entry.id,
              branchId: entry.branchId,
              barberId: entry.barberId,
              score,
            });
          }
        });
      }
    }
  }

  state.at = new Date(to).toISOString();
  const added = new Set(result.added.map((e) => e.id));
  result.changed = entries.filter((e) => !added.has(e.id) && before.get(e.id) !== fingerprint(e));
  return result;
}

/** One minute in one barber's line: finish the chair, seat whoever was called, call the next. */
function step(line: SimEntry[], at: Date, onFinish: (entry: SimEntry) => void) {
  const t = at.getTime();
  const chair = line.find((e) => e.status === "in_service");
  if (chair) {
    if (!chair.owned || !chair.startedAt || t < chair.startedAt.getTime() + cutMinutes(chair) * MINUTE)
      return;
    chair.status = "done";
    chair.finishedAt = at;
    onFinish(chair);
  }
  const called = line.find((e) => e.status === "called");
  if (called) {
    if (!called.owned || !called.calledAt || t < called.calledAt.getTime() + walkMinutes(called) * MINUTE)
      return;
    called.status = "in_service";
    called.startedAt = at;
    return;
  }
  const next = callable(line);
  if (!next?.owned) return; // a real customer is next: the cashier calls them
  next.status = "called";
  next.calledAt = at;
  next.graceUntil = new Date(t + GRACE_MIN * MINUTE);
}

function chooseBarber(branch: SimBranch, arrival: Arrival, load: (id: string) => number): string | null {
  const open = branch.barbers.filter((b) => load(b.id) < FULL_LINE);
  if (open.length === 0) return null;
  if (arrival.pick < 0.35) {
    const wanted = branch.barbers[Math.floor(arrival.who * branch.barbers.length)];
    if (wanted && load(wanted.id) < FULL_LINE) return wanted.id;
  }
  // Shortest line; on a tie, the barber listed first.
  return open.reduce((best, b) => (load(b.id) < load(best.id) ? b : best)).id;
}

/** 25–44 minutes in the chair, fixed per visit. */
export function cutMinutes(entry: { id: string }): number {
  return 25 + (hash(`cut:${entry.id}`) % 20);
}

/** 1–3 minutes from being called to sitting down. */
function walkMinutes(entry: { id: string }): number {
  return 1 + (hash(`walk:${entry.id}`) % 3);
}

function bill(entry: SimEntry, haircutPrice: number, catalog: SimCatalog, at: Date): SimSale {
  const r = hash(`bill:${entry.id}`);
  const items = [{ ...catalog.haircut, price: haircutPrice, discount: 0 }];
  const extra = r % 4 === 0 ? catalog.extras[(r >>> 4) % Math.max(1, catalog.extras.length)] : undefined;
  if (extra) items.push({ serviceId: extra.serviceId, name: extra.name, price: extra.price, discount: 0 });
  return {
    entryId: entry.id,
    branchId: entry.branchId,
    barberId: entry.barberId,
    at,
    items,
    total: items.reduce((sum, i) => sum + i.price, 0),
    method: (r >>> 8) % 3 === 0 ? "edc_card" : "edc_qris",
  };
}

/** About half of online customers rate from their ticket, mostly kindly. */
function rating(entry: SimEntry): number | null {
  if (entry.source !== "online") return null;
  const r = hash(`rate:${entry.id}`) % 100;
  if (r >= 55) return null;
  return r < 34 ? 5 : r < 50 ? 4 : r < 54 ? 3 : 2;
}

function fingerprint(e: SimEntry): string {
  return [e.status, e.position, e.calledAt?.getTime(), e.startedAt?.getTime(), e.finishedAt?.getTime()].join(
    "|",
  );
}

/** FNV-1a, 32 bit. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function lcg(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1_664_525) + 1_013_904_223) >>> 0;
    return x / 2 ** 32;
  };
}
