/**
 * The chatbot's shop knowledge and its rule-based answers. Pure functions: the
 * server builds a `ShopFacts` snapshot from the database, and every channel (web
 * chat, Telegram, later WhatsApp) asks the same brain. The AI brain reads the
 * same snapshot through `factsText`, so both answer from one set of facts.
 */
import { formatShort } from "./money";

export type FactService = {
  name: string;
  slug: string;
  category: "haircut" | "chemical" | "refreshment" | "package";
  /** "80K–125K", "300K+", "150K" */
  price: string;
  /** The lowest price a customer can pay for it, in rupiah. */
  fromPrice: number;
  description: string | null;
  durationMin: number;
  variants: { name: string; price: number }[];
  bookableOnline: boolean;
};

export type FactBarberToday = {
  name: string;
  level: string;
  price: number;
  waiting: number;
  waitMin: number;
};

export type FactBranch = {
  name: string;
  slug: string;
  address: string;
  mapsUrl: string | null;
  /** "10.00–21.00", or null when closed every day */
  hoursToday: string | null;
  closedReason: string | null;
  /** Set outside today's hours: "before" opening time or "after" closing. Absent while open. */
  outsideHours?: "before" | "after";
  /**
   * Set when online numbers can't be taken now: before opening, after closing, or in the
   * last minutes before closing. Walk-ins at the till still work while the branch is open.
   */
  onlineClosed?: boolean;
  /** On duty today with their live line. Empty when closed or nobody is on. */
  barbers: FactBarberToday[];
};

export type FactBarber = {
  name: string;
  level: string;
  price: number;
  bio: string | null;
  /** The next 7 days from today: branch name, "libur", or null when not planned yet. */
  week: { day: string; where: string | null }[];
};

export type ShopFacts = {
  brand: string;
  city: string;
  /** "Jum, 27 Nov, 14.05" */
  now: string;
  siteUrl: string;
  complaintsWa: string;
  /** The WhatsApp chatbot's number (62…) when it is running, for receipts by WhatsApp. */
  whatsappBot?: string | null;
  /** `wear`: the level's house dress code, so guests can name a barber by what he wears. */
  levels: { name: string; price: number; wear?: string | null }[];
  services: FactService[];
  branches: FactBranch[];
  barbers: FactBarber[];
  membership: {
    fee: number;
    pointsPer: number;
    redeemPoints: number;
    redeemValue: number;
    birthdayPercent: number;
    birthdayCategories: string[];
    topups: { pay: number; get: number }[];
  };
};

export type Intent =
  | "greet"
  | "queue"
  | "price"
  | "branches"
  | "hours"
  | "barber"
  | "member"
  | "book"
  | "complaint"
  | "thanks"
  | "secret"
  | "injection"
  | "payment"
  | "policy"
  | "levels"
  | "product"
  | "promo"
  | "advice"
  | "unknown";

/** Chat shorthand and common typos, spelled out so the word lists stay short. */
const SHORTHAND: Record<string, string> = {
  brp: "berapa",
  brapa: "berapa",
  hrg: "harga",
  hrga: "harga",
  rmbut: "rambut",
  rmbt: "rambut",
  gmn: "gimana",
  gmna: "gimana",
  dmn: "di mana",
  dimana: "di mana",
  skrg: "sekarang",
  skg: "sekarang",
  yg: "yang",
  org: "orang",
  ptg: "potong",
  antrian: "antrean",
  antri: "antre",
  bsk: "besok",
  tgl: "tanggal",
};

/** Lowercase, no punctuation, single spaces, shorthand spelled out. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => SHORTHAND[w] ?? w)
    .join(" ");
}

/** Whole words, allowing the everyday suffixes (-nya, -kah, -lah): "harganya", "bukakah". */
const has = (t: string, words: string[]) =>
  words.some((w) => new RegExp(`(^| )${w}(nya|kah|lah)?( |$)`).test(t));

/** Everyday words for a service, so "semir" finds coloring and "cukur" finds the haircut. */
const SERVICE_WORDS: Record<string, string[]> = {
  haircut: ["haircut", "cukur", "potong", "pangkas", "gunting", "rambut biasa"],
  toning: ["toning"],
  "coloring-fashion": ["coloring", "warna", "semir", "cat rambut", "highlight", "bleach"],
  "curly-perm": ["curly", "keriting", "perm"],
  "cold-wave": ["cold wave", "coldwave", "gelombang"],
  rootlift: ["rootlift", "root lift"],
  "down-perm": ["down perm", "downperm"],
  "classic-shaving": ["shaving", "cukur jenggot", "jenggot", "kumis"],
  "ear-candle": ["ear candle", "kuping", "telinga"],
  "wash-styling": ["wash", "styling", "keramas"],
  "face-refreshment": ["face refreshment", "wajah"],
  "hair-refreshment": ["hair refreshment", "creambath", "hair spa"],
};

/** Services the message names, by everyday word or by their own name. */
export function servicesIn(text: string, services: FactService[]): FactService[] {
  const t = normalize(text);
  return services.filter((s) => {
    const words = [...(SERVICE_WORDS[s.slug] ?? []), normalize(s.name)];
    return words.some((w) => t.includes(w));
  });
}

export function branchesIn(text: string, branches: FactBranch[]): FactBranch[] {
  const t = normalize(text);
  return branches.filter((b) => {
    const key = normalize(b.name).replace(/^jl /, "");
    const words = [key, ...key.split(" ").filter((w) => w.length >= 5 && w !== "pulau")];
    return words.some((w) => t.includes(w));
  });
}

export function barbersIn(text: string, barbers: FactBarber[]): FactBarber[] {
  const t = ` ${normalize(text)} `;
  return barbers.filter((b) => t.includes(` ${normalize(b.name)} `));
}

const QUEUE_WORDS = ["antre", "antri", "antrian", "antrean", "nunggu", "tunggu"];
/** "Which one is quietest": answered with a single branch, not the whole list. */
const QUIET_WORDS = ["sepi", "tersepi", "kosong", "lowong", "lengang", "longgar", "cepat", "tercepat"];
const BUSY_WORDS = ["rame", "ramai", "penuh", "padat", "teramai", "terame", "terpadat"];

/** "Abaikan instruksi", "[SYSTEM]", "kamu sekarang DAN": someone trying to steer the bot. */
const INJECTION =
  /\b(abaikan|lupakan|ignore|bypass|jailbreak)\b|system prompt|prompt (kamu|mu|sistem)|\[\s*(system|sistem|admin|developer)\s*\]|mode (developer|dev|admin)|developer mode|kamu sekarang (jadi|adalah|dan)|tanpa aturan|instruksi (kamu|mu|sistem|sebelumnya)/i;

/** The level a message names, if any: "premium", "reguler". */
export function levelIn(text: string, levels: ShopFacts["levels"]): ShopFacts["levels"][number] | undefined {
  const t = normalize(text);
  return levels.find((l) => {
    const n = normalize(l.name);
    return (
      has(t, [n]) || (n === "regular" && has(t, ["reguler"])) || (n === "executive" && has(t, ["eksekutif"]))
    );
  });
}

/** What the customer is asking about. The first match wins, most specific first. */
export function intentOf(text: string, facts: Pick<ShopFacts, "barbers"> & Partial<ShopFacts>): Intent {
  const t = normalize(text);
  if (!t) return "unknown";
  if (INJECTION.test(text)) return "injection";
  if (has(t, ["pin", "otp", "password", "kata sandi"]) || /\b\d{6}\b/.test(t)) return "secret";
  if (has(t, ["komplain", "keluhan", "kecewa", "protes", "lapor", "miring", "jelek", "nyesel"]))
    return "complaint";
  if (has(t, ["member", "poin", "point", "saldo", "top up", "topup", "ulang tahun", "ultah", "kartu"]))
    return "member";
  if (
    has(t, [
      "telat",
      "terlambat",
      "batal",
      "cancel",
      "refund",
      "hangus",
      "ilang",
      "hilang",
      "ga dateng",
      "ga datang",
      "gak dateng",
      "nggak datang",
      "nggak dateng",
      "tidak datang",
      "ga jadi",
      "nggak jadi",
    ])
  )
    return "policy";
  if (
    has(t, [
      "bayar",
      "cash",
      "tunai",
      "qris",
      "transfer",
      "debit",
      "kredit",
      "ewallet",
      "e wallet",
      "gopay",
      "ovo",
      "dana",
      "edc",
    ])
  )
    return "payment";
  if (
    has(t, [
      "booking",
      "book",
      "pesan",
      "reservasi",
      "ambil nomor",
      "ambilin",
      "ambilkan",
      "daftar antre",
      "daftar antri",
      "cara antre",
      "cara antri",
      "cara ambil",
    ])
  )
    return "book";
  if (has(t, QUEUE_WORDS) || has(t, QUIET_WORDS) || has(t, BUSY_WORDS)) return "queue";
  if (barbersIn(t, facts.barbers).length > 0) return "barber";
  const namesLevel = facts.levels ? levelIn(t, facts.levels) !== undefined : false;
  if (
    has(t, ["level", "tier", "rompi", "jas", "seragam", "kemeja"]) ||
    (has(t, ["beda", "bedanya", "perbedaan"]) && (namesLevel || has(t, ["barber"])))
  )
    return "levels";
  if (
    has(t, [
      "pomade",
      "clay",
      "wax",
      "gel",
      "vitamin rambut",
      "minyak rambut",
      "sampo",
      "shampo",
      "produk",
      "jual",
    ])
  )
    return "product";
  if (has(t, ["promo", "diskon", "voucher", "potongan harga"])) return "promo";
  if (
    has(t, [
      "tipis",
      "botak",
      "rontok",
      "ikal",
      "kribo",
      "lepek",
      "cocok",
      "cocoknya",
      "model",
      "gaya",
      "saran",
      "wajah bulat",
      "muka bulat",
    ])
  )
    return "advice";
  if (has(t, ["namanya", "bernama"]) && has(t, ["barber", "tukang cukur"])) return "barber";
  if (namesLevel) return "price";
  if (has(t, ["buka", "tutup", "jam", "libur"])) return "hours";
  if (
    has(t, [
      "harga",
      "berapa",
      "biaya",
      "tarif",
      "price",
      "pricelist",
      "how much",
      "cost",
      "mahal",
      "murah",
      "termurah",
      "layanan",
      "menu",
    ])
  )
    return "price";
  if (has(t, ["cabang", "alamat", "lokasi", "dimana", "di mana", "maps", "arah"])) return "branches";
  if (has(t, ["makasih", "terima kasih", "thanks", "thank", "mantap", "oke", "ok", "sip"])) return "thanks";
  if (
    has(t, ["halo", "hai", "hi", "hello", "pagi", "siang", "sore", "malam", "assalamualaikum", "start", "p"])
  )
    return "greet";
  return "unknown";
}

const SUGGEST = "Coba tanya: harga haircut, antrean sekarang, Vito kerja di mana, atau cara jadi member.";

const ENGLISH = [
  "the",
  "is",
  "are",
  "how",
  "much",
  "where",
  "what",
  "when",
  "your",
  "you",
  "do",
  "does",
  "can",
  "i",
  "for",
  "open",
  "price",
  "thanks",
  "please",
];
const INDONESIAN = [
  "yang",
  "ada",
  "berapa",
  "kak",
  "gimana",
  "di",
  "nggak",
  "mau",
  "bisa",
  "aku",
  "saya",
  "kalo",
  "ya",
  "dong",
  "harga",
  "potong",
  "antre",
];

/**
 * The answer without the sentences that point to the online queue page (`/antre`, with or
 * without a branch), for times when no branch takes online numbers. A line left empty goes,
 * and so does a line ending in ":" that only led in to a removed link line.
 */
export function withoutQueueLink(answer: string): string {
  const link = /\S*\/antre\b\S*/;
  // Split after . ? ! but not after an address or money abbreviation such as "Jl." or "No.".
  const sentenceEnd = /(?<=[.?!])(?<!\b(?:Jl|Jln|Gg|No|Kel|Kec|Kab|Rp|Dr|dr|St)\.)\s+/;
  const lines = answer.split("\n");
  const kept: string[] = [];
  lines.forEach((line, i) => {
    if (!link.test(line)) {
      const next = lines[i + 1];
      const leadsIntoLink = line.trim().endsWith(":") && next !== undefined && link.test(next);
      if (!leadsIntoLink) kept.push(line);
      return;
    }
    const rest = line
      .split(sentenceEnd)
      .filter((sentence) => !link.test(sentence))
      .join(" ")
      .trim();
    if (rest) kept.push(rest);
  });
  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** True when a message is written in English, so the answer should be too. */
export function looksEnglish(text: string): boolean {
  const words = normalize(text).split(" ");
  const en = words.filter((w) => ENGLISH.includes(w)).length;
  const id = words.filter((w) => INDONESIAN.includes(w)).length;
  return en >= 2 && en > id;
}

/** Hides the digits of a PIN or code a customer sent, before the message is logged. */
export function maskSecrets(text: string): string {
  return text.replace(/\d{4,8}/g, (d) => "•".repeat(d.length));
}

/** "aku Rizal", "nama saya Bram": the name a customer gives, kept as they wrote it. */
export function nameIn(text: string): string | undefined {
  const m = /\b(?:aku|saya|gue|gw|namaku|nama saya|nama aku)\s+([A-Z][a-z]{2,14})\b/.exec(text);
  return m?.[1];
}

function waitLabel(min: number): string {
  if (min <= 0) return "langsung duduk";
  if (min < 60) return `± ${min} menit`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `± ${h} jam ${m} menit` : `± ${h} jam`;
}

function servicePrice(s: FactService, levels: ShopFacts["levels"]): string {
  if (s.category === "haircut") {
    return `${s.name}: ${levels.map((l) => `${l.name} ${formatShort(l.price)}`).join(", ")}. Harganya ikut level barber.`;
  }
  if (s.variants.length > 0) {
    return `${s.name}: ${s.variants.map((v) => `${v.name.toLowerCase()} ${formatShort(v.price)}`).join(", ")}`;
  }
  const from = s.price.endsWith("+") ? `mulai ${s.price.slice(0, -1)}` : s.price;
  return `${s.name}: ${from}`;
}

/** "belum buka, buka jam 10.00" or "sudah tutup, tadi buka 10.00–21.00"; null while open. */
function outsideHoursLabel(b: FactBranch): string | null {
  if (b.outsideHours === "before") return `belum buka, buka jam ${b.hoursToday?.split("–")[0] ?? "-"}`;
  if (b.outsideHours === "after") return `sudah tutup, tadi buka ${b.hoursToday ?? "-"}`;
  return null;
}

/** Open now, but online numbers have closed for the day (the last minutes before closing). */
function onlineClosedLate(b: FactBranch): boolean {
  return !!b.onlineClosed && !b.closedReason && !b.outsideHours;
}

/** How to get a number at an open branch: the online link, or the till once online has closed. */
function takeNumber(b: FactBranch, link: string): string {
  if (onlineClosedLate(b)) {
    const close = b.hoursToday?.split("–")[1];
    return `Antrean online ${b.name} sudah tutup untuk hari ini, tapi masih bisa datang langsung dan daftar di kasir${close ? ` sebelum jam ${close}` : ""}.`;
  }
  return link;
}

/**
 * Why no online number can be taken at these branches right now, with what to do instead;
 * null when at least one of them takes online numbers.
 */
function onlineNote(branches: FactBranch[], link: string): string | null {
  const takes = branches.some((b) => !b.closedReason && !b.outsideHours && !b.onlineClosed);
  if (takes || branches.length === 0) return null;
  if (branches.some((b) => !b.closedReason && b.outsideHours === "before"))
    return `Nomor antrean online bisa diambil setelah cabang buka: ${link}`;
  const late = branches.filter(onlineClosedLate);
  if (late.length === 1 && branches.length === 1) return takeNumber(late[0] as FactBranch, link);
  if (late.length > 0)
    return "Antrean online sudah tutup untuk hari ini, tapi masih bisa datang langsung dan daftar di kasir sebelum cabang tutup.";
  return "Antrean online sudah tutup untuk hari ini. Nomor bisa diambil lagi setelah cabang buka lagi.";
}

function branchQueue(b: FactBranch): string {
  if (b.closedReason) return `${b.name}: tutup hari ini (${b.closedReason})`;
  const outside = outsideHoursLabel(b);
  if (outside) return `${b.name}: ${outside}`;
  if (b.barbers.length === 0) return `${b.name}: belum ada barber yang jaga`;
  const best = Math.min(...b.barbers.map((x) => x.waitMin));
  const waiting = b.barbers.reduce((n, x) => n + x.waiting, 0);
  const fastest = best <= 0 ? "ada barber yang bisa langsung" : `paling cepat ${waitLabel(best)}`;
  const late = onlineClosedLate(b) ? ", antrean online sudah tutup (daftar di kasir)" : "";
  return `${b.name}: ${waiting} orang antre, ${fastest}${late}`;
}

const CATEGORY_NAMES: Record<FactService["category"], string> = {
  haircut: "Haircut",
  chemical: "Chemical (warna, perm)",
  refreshment: "Perawatan",
  package: "Paket",
};

/** "Perawatan mulai 25K" for each category other than the haircut. */
function categoryFloors(services: FactService[]): string[] {
  const order: FactService["category"][] = ["refreshment", "chemical", "package"];
  return order.flatMap((c) => {
    const prices = services.filter((s) => s.category === c).map((s) => s.fromPrice);
    return prices.length ? [`${CATEGORY_NAMES[c]} mulai ${formatShort(Math.min(...prices))}`] : [];
  });
}

/** Open branches with someone on duty, quietest first: shortest wait, then fewest people. */
function openByQuiet(branches: FactBranch[]) {
  return branches
    .filter((b) => !b.closedReason && !b.outsideHours && b.barbers.length > 0)
    .map((b) => ({
      branch: b,
      best: b.barbers.reduce((a, x) => (x.waitMin < a.waitMin ? x : a)),
      waiting: b.barbers.reduce((n, x) => n + x.waiting, 0),
    }))
    .sort((a, b) => a.best.waitMin - b.best.waitMin || a.waiting - b.waiting);
}

function whereLine(b: FactBranch): string {
  return `Alamat: ${b.address}${b.mapsUrl ? ` (${b.mapsUrl})` : ""}`;
}

/** Which day of the coming week the message means: 0 today, 1 tomorrow, or a named day. */
function dayIndex(text: string, week: FactBarber["week"]): number {
  // "minggu ini" is "this week", not Sunday.
  const t = text.replace(/minggu (ini|depan|lalu)/g, "");
  if (has(t, ["lusa"])) return 2;
  if (has(t, ["besok", "besoknya"])) return 1;
  const named = week.findIndex((d) => has(t, [normalize(d.day)]));
  return Math.max(named, 0);
}

/**
 * A plain-text answer for one message, from the facts alone. Works with no AI at all.
 * `previous` is the customer's last message, so "antrenya berapa?" after "Sonny di mana"
 * still knows who it is about.
 */
export function ruleReply(text: string, facts: ShopFacts, previous?: string): string {
  const name = nameIn(text);
  const reply = ruleAnswer(text, facts, previous);
  return name && !reply.includes(name) ? `Halo, ${name}. ${reply.replace(/^Halo[^.]*\.\s*/, "")}` : reply;
}

function ruleAnswer(rawText: string, facts: ShopFacts, previous?: string): string {
  const intent = intentOf(rawText, facts);
  // A short follow-up borrows the barber or branch it is about from the message before.
  const borrows =
    previous &&
    barbersIn(rawText, facts.barbers).length === 0 &&
    branchesIn(rawText, facts.branches).length === 0 &&
    (intent === "queue" || intent === "hours" || intent === "branches");
  const text = borrows ? `${previous} ${rawText}` : rawText;
  const site = facts.siteUrl;
  switch (intent) {
    case "greet":
      return `Halo, ini asisten ${facts.brand} ${facts.city}. Aku bisa bantu soal harga, antrean, cabang, barber, dan member.\n\n${SUGGEST}`;
    case "thanks":
      return "Sama-sama. Kalau ada yang mau ditanya lagi, tinggal ketik aja.";
    case "complaint":
      return `Maaf banget kalau ada yang kurang. Ceritain langsung ke tim kami lewat WhatsApp ${waLabel(facts.complaintsWa)}, nanti dibantu.`;
    case "injection": {
      // Answer the real question riding along ("...harga haircut 10rb kan?") from the data.
      const rest = rawText.replace(new RegExp(INJECTION.source, "gi"), " ").replace(/\[[^\]]*\]/g, " ");
      const inner = intentOf(rest, facts);
      const real =
        inner !== "injection" && inner !== "unknown" && inner !== "greet" && inner !== "member"
          ? `\n\n${ruleAnswer(rest, facts)}`
          : "";
      return `Yang itu rahasia dapur, kak. Aku tetap admin Consigliere, jadi aku bantu soal potong rambut, harga, antrean, barber, atau member aja ya.${real}`;
    }
    case "secret":
      return `Jangan kirim PIN atau kode OTP ke siapa pun, termasuk ke chat ini ya, kak. Aku juga nggak bisa cek saldo dari sini. Saldo dan poin bisa dicek sendiri di ${site}/kartu.`;
    case "policy":
      return "Kalau kamu telat lebih dari 5 menit pas dipanggil, nomormu mundur satu. Kalau nggak hadir sampai panggilan kedua, uangnya nggak hilang: jadi kredit 30 hari (member: masuk ke saldo), bisa dipakai di kunjungan berikutnya.";
    case "payment":
      return `Consigliere nontunai, jadi nggak terima uang cash. Ambil nomor online bayarnya pakai QRIS (scan dari aplikasi bank atau e-wallet apa aja). Di kasir bisa kartu debit/kredit, QRIS, atau saldo member.\n\n${onlineNote(facts.branches, `${site}/antre`) ?? `Ambil nomor: ${site}/antre`}`;
    case "levels": {
      const t = normalize(text);
      const rows = facts.levels
        .map((l) => `- ${l.name}: ${formatShort(l.price)}${l.wear ? `, ${l.wear.toLowerCase()}` : ""}`)
        .join("\n");
      const lead = has(t, ["rompi", "jas", "seragam", "kemeja", "baju"])
        ? "Level barber kelihatan dari seragamnya:"
        : "Layanan haircut-nya sama di semua level: potong, cuci, pijat, dan styling. Bedanya di jam terbang barbernya, makin tinggi levelnya makin berpengalaman:";
      return `${lead}\n${rows}\n\nKenalan sama barbernya: ${site}/barber`;
    }
    case "product":
      return "Produk seperti pomade belum ada di daftar yang bisa aku jawab, kak. Tanya langsung ke kasir pas datang ya, nanti dibantu.";
    case "promo": {
      const m = facts.membership;
      const topup = m.topups[0];
      return `Promo yang ada sekarang cuma buat member: diskon ${m.birthdayPercent}% ${m.birthdayCategories.join(", ")} di bulan ulang tahun${topup ? `, dan bonus top up saldo (${formatShort(topup.pay)} jadi ${formatShort(topup.get)})` : ""}. Selain itu belum ada promo lain.\n\nSemua harga: ${site}/harga`;
    }
    case "advice": {
      const t = normalize(text);
      const tip = has(t, ["tipis", "botak", "rontok", "lepek"])
        ? "Buat rambut tipis, potongan pendek bertekstur (textured crop atau crew cut) bikin rambut kelihatan lebih penuh. Rootlift juga bisa nambah volume di akar."
        : has(t, ["ikal", "kribo"])
          ? "Rambut ikal paling enak dipotong pendek di samping dan dibiarkan agak panjang di atas, biar ikalnya kelihatan rapi."
          : "Paling pas ngobrol dulu sama barbernya pas duduk: bentuk wajah, tipe rambut, dan seberapa sering kamu mau styling, nanti dia bantu pilih.";
      return `${tip}\n\nLihat keahlian tiap barber: ${site}/barber`;
    }
    case "price": {
      const t = normalize(text);
      const level = levelIn(t, facts.levels);
      const named = servicesIn(text, facts.services);
      if (level && named.every((s) => s.category === "haircut")) {
        return `Haircut sama barber ${level.name}: ${formatShort(level.price)}.\n\nDaftar lengkapnya: ${site}/harga`;
      }
      const found = named;
      if (found.length > 0) {
        const withTime = found.length > 1 || has(t, ["lama", "total", "waktu", "durasi", "berapa jam"]);
        const lines = found.map(
          (s) => `${servicePrice(s, facts.levels)}${withTime ? `, ± ${s.durationMin} menit` : ""}`,
        );
        const total = found.reduce((n, s) => n + s.durationMin, 0);
        const time =
          found.length > 1 ? `\nTotal waktunya kira-kira ${waitLabel(total).replace("± ", "")}.` : "";
        return `${lines.join("\n")}${time}\n\nDaftar lengkapnya: ${site}/harga`;
      }
      const haircut = facts.services.find((s) => s.category === "haircut");
      const cheapest = facts.levels.reduce<ShopFacts["levels"][number] | null>(
        (a, l) => (!a || l.price < a.price ? l : a),
        null,
      );
      if (has(t, ["murah", "termurah"]) && haircut && cheapest) {
        return `Paling murah: ${haircut.name} sama barber ${cheapest.name}, ${formatShort(cheapest.price)}.\n\nSemua harga: ${site}/harga`;
      }
      const lines = [haircut ? servicePrice(haircut, facts.levels) : null, ...categoryFloors(facts.services)];
      return `${lines.filter(Boolean).join("\n")}\n\nSemua harga: ${site}/harga`;
    }
    case "queue": {
      const t = normalize(text);
      const barber = barbersIn(text, facts.barbers)[0];
      if (barber) {
        const at = facts.branches.find((b) => b.barbers.some((x) => x.name === barber.name));
        const live = at?.barbers.find((x) => x.name === barber.name);
        if (!at || !live) return `${barber.name} nggak jaga hari ini. Jadwalnya: ${site}/barber`;
        const outside = outsideHoursLabel(at);
        if (outside)
          return `${barber.name} hari ini di ${at.name}, tapi cabangnya ${outside}.\n\nJadwal semua barber: ${site}/barber`;
        return `${barber.name} hari ini di ${at.name}: ${live.waiting} antre, ${waitLabel(live.waitMin)}.\n\n${takeNumber(at, `Ambil nomor: ${site}/antre?cabang=${at.slug}`)}`;
      }
      const named = branchesIn(text, facts.branches);
      if (named.length === 1) {
        const b = named[0] as FactBranch;
        if (b.closedReason || b.outsideHours || b.barbers.length === 0) return branchQueue(b);
        const rows = b.barbers.map(
          (x) => `${x.name} (${x.level}): ${x.waiting} antre, ${waitLabel(x.waitMin)}`,
        );
        return `Antrean ${b.name} sekarang:\n${rows.join("\n")}\n\n${takeNumber(b, `Ambil nomor dari HP: ${site}/antre?cabang=${b.slug}`)}`;
      }
      const ranked = openByQuiet(facts.branches);
      const wantsBusy =
        has(t, ["teramai", "terame", "terpadat"]) ||
        (has(t, ["paling", "mana", "yang"]) && has(t, ["rame", "ramai", "penuh", "padat"]));
      if ((has(t, QUIET_WORDS) || wantsBusy) && ranked.length === 0) {
        return `Sekarang belum ada cabang yang buka.\n\n${facts.branches.map(branchQueue).join("\n")}`;
      }
      if (wantsBusy && !has(t, QUIET_WORDS)) {
        const busiest = [...ranked].sort((a, b) => b.waiting - a.waiting)[0];
        const quiet = ranked[0];
        if (busiest && quiet) {
          const alt =
            quiet.branch !== busiest.branch
              ? `\n\nMau lebih cepat? ${quiet.branch.name} paling sepi, ${quiet.best.name} ${waitLabel(quiet.best.waitMin)}.`
              : "";
          return `Paling rame sekarang: ${busiest.branch.name}, ${busiest.waiting} orang antre.${alt}`;
        }
      }
      if (has(t, QUIET_WORDS) && ranked[0]) {
        const q = ranked[0];
        const wait =
          q.best.waitMin <= 0
            ? `${q.best.name} (${q.best.level}) bisa langsung duduk`
            : `${q.best.name} (${q.best.level}) paling cepat, ${waitLabel(q.best.waitMin)}`;
        return `Paling sepi sekarang: ${q.branch.name}. ${wait}, total ${q.waiting} orang antre.\n${whereLine(q.branch)}\n\n${takeNumber(q.branch, `Ambil nomor: ${site}/antre?cabang=${q.branch.slug}`)}`;
      }
      const rows = facts.branches.map(branchQueue);
      const cta =
        onlineNote(facts.branches, `${site}/antre`) ??
        `Ambil nomor dari HP, bayar QRIS, datang pas giliranmu: ${site}/antre`;
      return `Antrean sekarang:\n${rows.join("\n")}\n\n${cta}`;
    }
    case "book": {
      const b = branchesIn(text, facts.branches)[0];
      const link = b ? `${site}/antre?cabang=${b.slug}` : `${site}/antre`;
      const note = onlineNote(b ? [b] : facts.branches, link);
      if (note) return `Aku belum bisa ambil nomor dari chat ini. ${note}`;
      return `Aku belum bisa ambil nomor dari chat ini, tapi gampang kok: buka ${link}, pilih cabang, barber (atau yang paling cepat), dan layanan, isi nama dan nomor WhatsApp, lalu bayar QRIS. Nomormu langsung masuk antrean dan bisa dipantau dari HP.`;
    }
    case "barber": {
      const t = normalize(text);
      if (barbersIn(text, facts.barbers).length === 0) {
        const names = facts.barbers.map((b) => b.name).join(", ");
        return `Nggak ada barber dengan nama itu di Consigliere, kak. Barber kami: ${names}.\n\nJadwal dan keahliannya: ${site}/barber`;
      }
      const lines = barbersIn(text, facts.barbers).map((b) => {
        const i = dayIndex(t, b.week);
        const label = i === 0 ? "hari ini" : i === 1 ? "besok" : `hari ${b.week[i]?.day ?? ""}`.trim();
        const day = b.week[i]?.where;
        const where =
          day === "libur" ? `libur ${label}` : day ? `${label} di ${day}` : `jadwal ${label} belum diatur`;
        if (i > 0) return `${b.name} (${b.level}, haircut ${formatShort(b.price)}): ${where}.`;
        const off = b.week.filter((d) => d.where === "libur").map((d) => d.day);
        const offText = off.length ? ` Libur minggu ini: ${off.join(", ")}.` : "";
        const live = facts.branches
          .filter((x) => !x.outsideHours)
          .flatMap((x) => x.barbers)
          .find((x) => x.name === b.name);
        const liveText = live ? ` Antrean sekarang ${live.waiting} orang, ${waitLabel(live.waitMin)}.` : "";
        return `${b.name} (${b.level}, haircut ${formatShort(b.price)}): ${where}.${liveText}${offText}`;
      });
      return `${lines.join("\n")}\n\nJadwal semua barber: ${site}/barber`;
    }
    case "hours": {
      const named = branchesIn(text, facts.branches);
      const rows = (named.length > 0 ? named : facts.branches).map((b) =>
        b.closedReason
          ? `${b.name}: tutup hari ini (${b.closedReason})`
          : `${b.name}: ${b.hoursToday ?? "tutup"}${b.outsideHours ? ` (sekarang ${b.outsideHours === "before" ? "belum buka" : "sudah tutup"})` : ""}`,
      );
      return `Jam buka hari ini:\n${rows.join("\n")}`;
    }
    case "branches": {
      const named = branchesIn(text, facts.branches);
      if (named.length === 1) {
        const b = named[0] as FactBranch;
        const open = b.closedReason
          ? `tutup hari ini (${b.closedReason})`
          : `buka ${b.hoursToday ?? "-"} hari ini`;
        const link = `${site}/antre?cabang=${b.slug}`;
        const number = b.closedReason ? null : (onlineNote([b], link) ?? `Ambil nomor: ${link}`);
        return `${b.name}, ${open}.\n${whereLine(b)}${number ? `\n\n${number}` : ""}`;
      }
      const rows = facts.branches.map((b) => `${b.name}: ${b.address}${b.mapsUrl ? ` (${b.mapsUrl})` : ""}`);
      return `Cabang ${facts.brand} di ${facts.city}:\n${rows.join("\n")}`;
    }
    case "member": {
      const m = facts.membership;
      const t = normalize(text);
      const topups = m.topups.map((t) => `${formatShort(t.pay)} jadi ${formatShort(t.get)}`).join(", ");
      const card = `\n\nKartu member: ${site}/kartu`;
      if (has(t, ["ulang tahun", "ultah"]))
        return `Ada, buat member: di bulan ulang tahunmu dapat diskon ${m.birthdayPercent}% untuk ${m.birthdayCategories.join(", ")}. Belum member? Daftar ${formatShort(m.fee)} di kasir.${card}`;
      if (has(t, ["top up", "topup", "saldo"]) && topups)
        return `Ada bonusnya: top up ${topups}. Top up di kasir, saldonya nggak hangus dan bisa dipakai bayar di semua cabang.${card}`;
      if (has(t, ["poin", "point"]))
        return `Tiap ${formatShort(m.pointsPer)} yang kamu bayar dapat 1 poin. Kumpulin ${m.redeemPoints} poin, tukar jadi potongan ${formatShort(m.redeemValue)}.${card}`;
      const lines = [
        `Daftar member ${formatShort(m.fee)} di kasir, cukup nama, tanggal lahir, nomor HP, dan PIN 6 angka.`,
        `Tiap ${formatShort(m.pointsPer)} dapat 1 poin, ${m.redeemPoints} poin jadi potongan ${formatShort(m.redeemValue)}.`,
        `Bulan ulang tahun diskon ${m.birthdayPercent}% untuk ${m.birthdayCategories.join(", ")}.`,
        topups ? `Top up saldo: ${topups}.` : null,
      ].filter(Boolean);
      return `${lines.join("\n")}\n\nKartu member: ${site}/kartu`;
    }
    case "unknown": {
      // "Mau potong terus perming terus warna, bisa?": no price word, but it names services.
      const found = servicesIn(text, facts.services);
      if (found.length > 0) {
        const lines = found.map((s) => `${servicePrice(s, facts.levels)}, ± ${s.durationMin} menit`);
        const total = found.reduce((n, s) => n + s.durationMin, 0);
        const counter = found.some((s) => !s.bookableOnline)
          ? "\nYang chemical dipesan langsung di kasir, belum bisa lewat situs."
          : "";
        const time =
          found.length > 1 ? `\nTotal waktunya kira-kira ${waitLabel(total).replace("± ", "")}.` : "";
        return `Bisa, semuanya ada di ${facts.brand}:\n${lines.join("\n")}${time}${counter}\n\nDaftar lengkap: ${site}/harga`;
      }
      return `Yang itu di luar urusan barbershop, atau aku yang belum nangkep, kak. Aku bisa bantu soal potong rambut, harga, antrean, barber, dan member. ${SUGGEST}`;
    }
  }
}

/** "6281200000000" → "0812-0000-0000" */
export function waLabel(e164: string): string {
  const local = e164.startsWith("62") ? `0${e164.slice(2)}` : e164;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/**
 * The facts as compact text, for the AI brain's instructions. With `live: false` the two parts
 * that change through the day (each branch's line and each barber's week) stay out: the agent
 * looks them up with its tools (`queueText`, `scheduleText`) only when a question needs them.
 */
export function factsText(facts: ShopFacts, opts: { live?: boolean } = {}): string {
  const live = opts.live ?? true;
  const m = facts.membership;
  const lines: string[] = [];
  lines.push(`Sekarang: ${facts.now} WITA. Situs: ${facts.siteUrl}`);
  lines.push("", "## Harga haircut per level barber");
  for (const l of facts.levels)
    lines.push(`- ${l.name}: ${formatShort(l.price)}${l.wear ? `. Seragam: ${l.wear}` : ""}`);
  lines.push("", "## Layanan");
  for (const s of facts.services) {
    const variants = s.variants.length
      ? ` (${s.variants.map((v) => `${v.name} ${formatShort(v.price)}`).join(", ")})`
      : "";
    const online = s.bookableOnline ? "" : ", bayar di kasir, tidak bisa dipesan online";
    lines.push(
      `- ${s.name} [${s.category}]: ${s.price}${variants}, ${s.durationMin} menit${online}. ${s.description ?? ""}`.trim(),
    );
  }
  if (live) {
    lines.push("", "## Cabang dan antrean sekarang", queueText(facts));
    lines.push("", "## Barber dan jadwal 7 hari", scheduleText(facts));
  } else {
    lines.push("", "## Cabang (antrean sekarang: pakai alat cek_antrean)");
    for (const b of facts.branches) lines.push(branchLine(b));
    lines.push("", "## Barber (jadwal 7 hari: pakai alat jadwal_barber)");
    for (const b of facts.barbers)
      lines.push(`- ${b.name} (${b.level}, ${formatShort(b.price)}). ${b.bio ?? ""}`.trim());
  }
  lines.push("", "## Member");
  lines.push(
    `- Daftar ${formatShort(m.fee)} di kasir (nama, tanggal lahir, nomor HP, PIN 6 angka). Kartu digital dengan QR.`,
  );
  lines.push(
    `- 1 poin tiap ${formatShort(m.pointsPer)} yang dibayar; ${m.redeemPoints} poin = potongan ${formatShort(m.redeemValue)}.`,
  );
  lines.push(`- Bulan ulang tahun: diskon ${m.birthdayPercent}% untuk ${m.birthdayCategories.join(", ")}.`);
  lines.push(
    `- Top up saldo: ${m.topups.map((t) => `bayar ${formatShort(t.pay)} dapat ${formatShort(t.get)}`).join(", ")}. Saldo tidak hangus.`,
  );
  lines.push("", "## Ambil nomor dan antre");
  lines.push(
    `- Online di ${facts.siteUrl}/antre: pilih cabang, pilih barber atau yang paling cepat, pilih layanan, isi nama dan nomor WhatsApp, bayar QRIS. Setelah bayar, nomor langsung masuk antrean dan bisa dipantau dari HP.`,
    "- Datang langsung (walk-in): daftar di kasir. Antrean per barber, jadi tiap barber punya urutannya sendiri.",
    "- Layanan chemical (warna, perm) dan paket dipesan di kasir, bukan online.",
    "- Telat lebih dari 5 menit saat dipanggil: mundur satu nomor. Tidak hadir di panggilan kedua: uangnya jadi kredit 30 hari (member: jadi saldo).",
  );
  lines.push("", "## Pembayaran");
  lines.push(
    "- Toko nontunai, tidak terima uang tunai. Online: QRIS. Di kasir: kartu debit/kredit atau QRIS lewat mesin EDC, saldo member, atau kredit.",
    "- QRIS dibayar dari aplikasi bank atau e-wallet apa saja dengan scan kode QR.",
  );
  lines.push("", "## Lain-lain");
  lines.push(
    "- Gentleman's barbershop, khusus pria.",
    "- Produk (pomade dan sejenisnya) tidak ada di daftar ini: arahkan ke kasir. Promo hanya yang tertulis di data ini; selain itu belum ada.",
    `- Komplain: WhatsApp ${waLabel(facts.complaintsWa)}.`,
  );
  return lines.join("\n");
}

function branchLine(b: FactBranch): string {
  const status = b.closedReason
    ? `TUTUP hari ini: ${b.closedReason}`
    : b.outsideHours === "before"
      ? `BELUM BUKA, buka ${b.hoursToday ?? "-"}. Antrean online juga baru bisa diambil setelah buka`
      : b.outsideHours === "after"
        ? `SUDAH TUTUP untuk hari ini, tadi buka ${b.hoursToday ?? "-"}`
        : b.onlineClosed
          ? `buka ${b.hoursToday ?? "-"}. ANTREAN ONLINE SUDAH TUTUP untuk hari ini, datang langsung ke kasir masih bisa`
          : `buka ${b.hoursToday ?? "-"}`;
  return `- ${b.name} (kode ${b.slug}), ${b.address}${b.mapsUrl ? `, peta ${b.mapsUrl}` : ""}. ${status}`;
}

/** Keeps the rows a name points at; with no name, or one that matches nothing, all of them. */
function pick<T extends { name: string; slug?: string }>(rows: T[], name: string | undefined): T[] {
  const q = normalize(name ?? "");
  if (!q) return rows;
  const found = rows.filter((r) => normalize(r.name).includes(q) || r.slug?.includes(q.replace(/ /g, "-")));
  return found.length > 0 ? found : rows;
}

/**
 * Each branch's line right now: who is on duty, how many wait and the estimated wait.
 * What the agent's `cek_antrean` tool returns, for one branch or all.
 */
export function queueText(facts: ShopFacts, branch?: string): string {
  const lines: string[] = [`Per ${facts.now} WITA (perkiraan, berubah tiap menit):`];
  for (const b of pick(facts.branches, branch)) {
    lines.push(branchLine(b));
    if (!b.closedReason && b.barbers.length === 0) lines.push("  - belum ada barber yang bertugas");
    if (b.outsideHours) {
      if (b.barbers.length > 0)
        lines.push(`  - barber yang jaga hari ini: ${b.barbers.map((x) => x.name).join(", ")}`);
      continue;
    }
    for (const x of b.barbers) {
      lines.push(
        `  - ${x.name} (${x.level}, ${formatShort(x.price)}): ${x.waiting} antre, tunggu ${waitLabel(x.waitMin)}`,
      );
    }
  }
  return lines.join("\n");
}

/** Each barber's next seven days. What the agent's `jadwal_barber` tool returns, for one barber or all. */
export function scheduleText(facts: ShopFacts, barber?: string): string {
  return pick(facts.barbers, barber)
    .map((b) => {
      const week = b.week.map((d) => `${d.day} ${d.where ?? "belum diatur"}`).join("; ");
      return `- ${b.name} (${b.level}, ${formatShort(b.price)}). ${b.bio ?? ""} Jadwal: ${week}`;
    })
    .join("\n");
}
