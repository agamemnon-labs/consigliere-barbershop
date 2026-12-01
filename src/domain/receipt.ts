/**
 * The receipt a customer gets in chat after paying at the counter. Pure: the
 * server gathers the facts, every channel (Telegram now, WhatsApp later) sends
 * the same text or turns the same facts into its own template values.
 */
import { METHOD_LABEL, type Method } from "./checkout";
import { formatRupiah } from "./money";

export type ReceiptFacts = {
  brandName: string;
  /** The customer's first name, or null when the visit has none. */
  name: string | null;
  branch: string;
  barber: string | null;
  /** "Sen, 1 Des, 15.42" */
  when: string;
  items: { name: string; price: number }[];
  discounts: number;
  pointsRedeemed: number;
  total: number;
  /** Where the money came from, one part per source. */
  paid: PaidPart[];
  /** Members only: points from this visit and the total after it. */
  member: { earned: number; points: number } | null;
  /** The receipt on the web. */
  url: string;
};

export type PaidPart = { label: string; amount: number };

/**
 * Splits what a visit cost by where the money came from: paid online before the
 * visit, credit, member balance, and the rest on the EDC machine.
 */
export function paidParts(p: {
  /** The counter bill's method; null when the visit was only paid online. */
  method: Method | null;
  /** The counter bill's total. */
  counterTotal: number;
  creditUsed: number;
  balanceUsed: number;
  online: number;
}): PaidPart[] {
  const edc = p.counterTotal - p.creditUsed - p.balanceUsed;
  return [
    { label: METHOD_LABEL.online_qris, amount: p.online },
    { label: METHOD_LABEL.credit, amount: p.creditUsed },
    { label: METHOD_LABEL.balance, amount: p.balanceUsed },
    {
      label: p.method === "mixed" || p.method === null ? "EDC" : METHOD_LABEL[p.method],
      amount: edc,
    },
  ].filter((part) => part.amount > 0);
}

/** "Dibayar pakai EDC QRIS", or one line per part for a split bill. */
export function paidLines(paid: PaidPart[]): string[] {
  if (paid.length === 0) return [];
  if (paid.length === 1 && paid[0]) return [`Dibayar pakai ${paid[0].label}`];
  return ["Dibayar pakai:", ...paid.map((p) => `- ${p.label} ${formatRupiah(p.amount)}`)];
}

/** The receipt as one plain-text chat message (no Markdown, no emoji). */
export function receiptText(f: ReceiptFacts): string {
  const head = [
    `Struk ${f.brandName}, cabang ${f.branch}`,
    f.barber ? `${f.when}, dengan ${f.barber}` : f.when,
  ];
  const bill = [
    ...f.items.map((i) => `${i.name}: ${formatRupiah(i.price)}`),
    ...(f.discounts > 0
      ? [
          `${f.pointsRedeemed > 0 ? `Diskon tukar ${f.pointsRedeemed} poin` : "Diskon"}: −${formatRupiah(f.discounts)}`,
        ]
      : []),
    `Total: ${formatRupiah(f.total)}`,
    ...paidLines(f.paid),
  ];
  const points = f.member
    ? [
        f.member.earned > 0
          ? `Poin: +${f.member.earned} dari kunjungan ini, total sekarang ${f.member.points}`
          : `Poin kamu sekarang ${f.member.points}`,
      ]
    : [];
  const end = [`Struk lengkap: ${f.url}`, `Makasih, Kak${f.name ? ` ${f.name}` : ""}. Sampai ketemu lagi.`];
  return [head, bill, points, end]
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n");
}

/**
 * Values for a WhatsApp utility template, when one is approved: name, branch,
 * total, points line (or "-"), link. Templates can't carry a free-form list.
 */
export function receiptTemplateParams(f: ReceiptFacts): string[] {
  return [
    f.name ?? "Kak",
    f.branch,
    formatRupiah(f.total),
    f.member ? `+${f.member.earned} poin, total ${f.member.points}` : "-",
    f.url,
  ];
}

/** What a link payload points at: one booking, or a member's phone. */
export type LinkTarget = { kind: "booking" | "member"; id: string };

const PREFIX = { booking: "b", member: "m" } as const;

/** The unsigned part of a deep-link payload: "b" or "m" plus the id's 32 hex digits. */
export function linkSubject(target: LinkTarget): string {
  return `${PREFIX[target.kind]}${target.id.replace(/-/g, "").toLowerCase()}`;
}

/** Reads a payload's subject back into a target, or null for anything else. */
export function parseLinkSubject(subject: string): LinkTarget | null {
  const m = /^([bm])([0-9a-f]{32})$/.exec(subject);
  if (!m?.[1] || !m[2]) return null;
  const hex = m[2];
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return { kind: m[1] === "b" ? "booking" : "member", id };
}
