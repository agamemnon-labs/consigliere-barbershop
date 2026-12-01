/**
 * Demo data. Prices come from a real Samarinda pricelist; branches, people and
 * addresses are fictional. Pure data: safe to import from pages and tests.
 */

export const branchSeed = [
  {
    slug: "pulau-kalimantan",
    name: "Jl. Pulau Kalimantan",
    address: "Jl. Pulau Kalimantan, Samarinda",
    openHours: everyDay("10:00", "21:00"),
  },
  {
    slug: "belatuk",
    name: "Jl. Belatuk",
    address: "Jl. Belatuk, Samarinda",
    openHours: everyDay("10:00", "21:00"),
  },
  {
    slug: "citra-niaga",
    name: "Citra Niaga",
    address: "Kawasan Citra Niaga, Samarinda",
    openHours: everyDay("10:00", "21:00"),
  },
] as const;

export const levelSeed = [
  { slug: "regular", name: "Regular", haircutPrice: 80_000, sort: 1 },
  { slug: "senior", name: "Senior", haircutPrice: 95_000, sort: 2 },
  { slug: "premium", name: "Premium", haircutPrice: 110_000, sort: 3 },
  { slug: "executive", name: "Executive", haircutPrice: 125_000, sort: 4 },
] as const;

type LevelSlug = (typeof levelSeed)[number]["slug"];
type BranchSlug = (typeof branchSeed)[number]["slug"];

/** `home` is where the barber usually works; `offDay` is 0 = Sunday … 6 = Saturday. */
export const barberSeed: {
  slug: string;
  name: string;
  level: LevelSlug;
  home: BranchSlug;
  offDay: number;
  bio: string;
}[] = [
  {
    slug: "vito",
    name: "Vito",
    level: "executive",
    home: "pulau-kalimantan",
    offDay: 1,
    bio: "Gunting klasik, rapi sampai ke tengkuk.",
  },
  {
    slug: "sonny",
    name: "Sonny",
    level: "premium",
    home: "pulau-kalimantan",
    offDay: 2,
    bio: "Taper dan skin fade yang bersih.",
  },
  {
    slug: "paulie",
    name: "Paulie",
    level: "senior",
    home: "pulau-kalimantan",
    offDay: 3,
    bio: "Pompadour, slick back, dan obrolan panjang.",
  },
  {
    slug: "tommy",
    name: "Tommy",
    level: "regular",
    home: "pulau-kalimantan",
    offDay: 4,
    bio: "Cepat, teliti, tidak banyak tanya.",
  },
  {
    slug: "michael",
    name: "Michael",
    level: "premium",
    home: "belatuk",
    offDay: 1,
    bio: "Textured crop dan warna.",
  },
  {
    slug: "henry",
    name: "Henry",
    level: "senior",
    home: "belatuk",
    offDay: 2,
    bio: "Perm dan potongan panjang.",
  },
  {
    slug: "fredo",
    name: "Fredo",
    level: "regular",
    home: "belatuk",
    offDay: 3,
    bio: "Buzz cut sampai crew cut.",
  },
  {
    slug: "luca",
    name: "Luca",
    level: "regular",
    home: "belatuk",
    offDay: 5,
    bio: "Shaving klasik dengan handuk panas.",
  },
  {
    slug: "jimmy",
    name: "Jimmy",
    level: "senior",
    home: "citra-niaga",
    offDay: 1,
    bio: "Side part yang tahan seharian.",
  },
  {
    slug: "tony",
    name: "Tony",
    level: "regular",
    home: "citra-niaga",
    offDay: 2,
    bio: "Fade rendah, garis tegas.",
  },
  {
    slug: "sal",
    name: "Sal",
    level: "regular",
    home: "citra-niaga",
    offDay: 4,
    bio: "Rapi untuk kantor, rapi untuk kondangan.",
  },
  {
    slug: "carlo",
    name: "Carlo",
    level: "executive",
    home: "citra-niaga",
    offDay: 0,
    bio: "Konsultasi gaya, potongan, dan perawatan.",
  },
];

type ServiceSeed = {
  slug: string;
  name: string;
  description: string;
  durationMin: number;
} & (
  | { category: "haircut"; priceType: "by_level" }
  | { category: "chemical" | "refreshment"; priceType: "fixed"; price: number }
  | { category: "chemical"; priceType: "from"; priceFrom: number }
  | {
      category: "chemical";
      priceType: "variant";
      variants: { name: string; price: number; durationMin: number }[];
    }
  | { category: "package"; priceType: "fixed"; price: number; items: string[] }
);

export const serviceSeed: ServiceSeed[] = [
  {
    slug: "haircut",
    category: "haircut",
    priceType: "by_level",
    name: "Haircut",
    description:
      "Potong, cuci (sampo dan kondisioner kalau mau, gratis), pijat, dan styling. Harga mengikuti level barber.",
    durationMin: 30,
  },
  {
    slug: "toning",
    category: "chemical",
    priceType: "fixed",
    price: 150_000,
    name: "Toning",
    description: "Menetralkan warna kuning atau oranye setelah bleaching.",
    durationMin: 60,
  },
  {
    slug: "coloring-fashion",
    category: "chemical",
    priceType: "from",
    priceFrom: 300_000,
    name: "Coloring Fashion",
    description: "Warna penuh atau highlight. Harga akhir tergantung panjang rambut dan warna.",
    durationMin: 120,
  },
  {
    slug: "curly-perm",
    category: "chemical",
    priceType: "variant",
    name: "Curly Perm",
    description: "Ikal permanen yang tetap terlihat alami.",
    durationMin: 90,
    variants: [
      { name: "Pendek", price: 400_000, durationMin: 90 },
      { name: "Panjang", price: 600_000, durationMin: 120 },
    ],
  },
  {
    slug: "cold-wave",
    category: "chemical",
    priceType: "variant",
    name: "Cold Wave",
    description: "Gelombang lembut dengan teknik dingin.",
    durationMin: 120,
    variants: [
      { name: "Pendek", price: 500_000, durationMin: 120 },
      { name: "Panjang", price: 700_000, durationMin: 150 },
    ],
  },
  {
    slug: "rootlift",
    category: "chemical",
    priceType: "fixed",
    price: 90_000,
    name: "Rootlift",
    description: "Mengangkat akar rambut supaya bervolume.",
    durationMin: 45,
  },
  {
    slug: "down-perm",
    category: "chemical",
    priceType: "fixed",
    price: 175_000,
    name: "Down Perm",
    description: "Menidurkan rambut samping yang mengembang.",
    durationMin: 60,
  },
  {
    slug: "classic-shaving",
    category: "refreshment",
    priceType: "fixed",
    price: 70_000,
    name: "Classic Shaving",
    description: "Cukur dengan pisau, handuk panas, dan aftershave.",
    durationMin: 20,
  },
  {
    slug: "wash-styling",
    category: "refreshment",
    priceType: "fixed",
    price: 35_000,
    name: "Wash & Styling",
    description: "Keramas dan ditata ulang.",
    durationMin: 15,
  },
  {
    slug: "hair-refreshment",
    category: "refreshment",
    priceType: "fixed",
    price: 50_000,
    name: "Hair Refreshment",
    description: "Pijat kepala dan perawatan kulit kepala.",
    durationMin: 15,
  },
  {
    slug: "face-refreshment",
    category: "refreshment",
    priceType: "fixed",
    price: 50_000,
    name: "Face Refreshment",
    description: "Membersihkan dan menyegarkan wajah.",
    durationMin: 15,
  },
  {
    slug: "peel-mask-face",
    category: "refreshment",
    priceType: "fixed",
    price: 50_000,
    name: "Peel of Mask, Wajah",
    description: "Masker peel-off satu wajah penuh.",
    durationMin: 15,
  },
  {
    slug: "peel-mask-nose",
    category: "refreshment",
    priceType: "fixed",
    price: 25_000,
    name: "Peel of Mask, Hidung",
    description: "Mengangkat komedo di hidung.",
    durationMin: 10,
  },
  {
    slug: "ear-candle",
    category: "refreshment",
    priceType: "fixed",
    price: 30_000,
    name: "Ear Candle",
    description: "Terapi lilin telinga yang menenangkan.",
    durationMin: 15,
  },
  {
    slug: "rootlift-down-perm",
    category: "package",
    priceType: "fixed",
    price: 250_000,
    name: "Rootlift + Down Perm",
    description: "Atas bervolume, samping rapi. Lebih hemat dari dua layanan terpisah.",
    durationMin: 90,
    items: ["rootlift", "down-perm"],
  },
];

export const topupSeed = [
  { pay: 300_000, get: 330_000 },
  { pay: 500_000, get: 575_000 },
] as const;

/**
 * Demo members, seeded only when a member PIN is passed (demo DB, local).
 * `birthdayNow` puts the birthday in the seed month so the discount is demoable.
 */
export const memberSeed = [
  {
    name: "Bram Wicaksono",
    phone: "6281200000001",
    dob: "1994-01-17",
    birthdayNow: true,
    points: 25,
    topup: 0,
  },
  { name: "Rizal Hakim", phone: "6281200000002", dob: "1990-03-14", birthdayNow: false, points: 8, topup: 1 },
  // More regulars so the member list looks like a shop's, not a test. Fictional people.
  {
    name: "Dimas Prasetyo",
    phone: "6281200000003",
    dob: "1997-06-02",
    birthdayNow: false,
    points: 14,
    topup: 2,
  },
  {
    name: "Fajar Nugroho",
    phone: "6281200000004",
    dob: "1988-09-21",
    birthdayNow: false,
    points: 31,
    topup: 0,
  },
  {
    name: "Gilang Ramadhan",
    phone: "6281200000005",
    dob: "2001-02-11",
    birthdayNow: false,
    points: 4,
    topup: 0,
  },
  {
    name: "Hendra Saputra",
    phone: "6281200000006",
    dob: "1985-11-30",
    birthdayNow: false,
    points: 47,
    topup: 2,
  },
  {
    name: "Ilham Maulana",
    phone: "6281200000007",
    dob: "1999-04-08",
    birthdayNow: false,
    points: 12,
    topup: 1,
  },
  {
    name: "Reza Firmansyah",
    phone: "6281200000008",
    dob: "1993-07-19",
    birthdayNow: false,
    points: 22,
    topup: 0,
  },
  {
    name: "Taufik Hidayat",
    phone: "6281200000009",
    dob: "1979-12-05",
    birthdayNow: false,
    points: 9,
    topup: 2,
  },
  {
    name: "Wahyu Kurniawan",
    phone: "6281200000010",
    dob: "1995-05-27",
    birthdayNow: false,
    points: 18,
    topup: 0,
  },
] as const;

export const settingsSeed: Record<string, unknown> = {
  membership_fee: 30_000,
  birthday_discount: {
    percent: 50,
    categories: ["haircut"],
    stacksWithPoints: false,
  },
  points: { earnPer: 50_000, redeemPoints: 10, redeemValue: 50_000 },
  queue_grace_minutes: 5,
  queue_alert_when_ahead: 2,
  pending_booking_minutes: 15,
  /** Online queue stops taking numbers this many minutes before closing. */
  online_queue_closes_before_min: 45,
  credit_valid_days: 30,
  tv_strip_enabled: false,
  default_commission_bps: 4_000,
};

/** Demo staff. Passwords come from SEED_STAFF_PASSWORD; never use these in production. */
export const staffSeed: {
  email: string;
  name: string;
  role: "cashier" | "admin" | "owner";
  branch?: BranchSlug;
}[] = [
  { email: "owner@consigliere.test", name: "Don", role: "owner" },
  { email: "admin@consigliere.test", name: "Tom", role: "admin" },
  {
    email: "kasir.kalimantan@consigliere.test",
    name: "Connie",
    role: "cashier",
    branch: "pulau-kalimantan",
  },
  {
    email: "kasir.belatuk@consigliere.test",
    name: "Kay",
    role: "cashier",
    branch: "belatuk",
  },
  {
    email: "kasir.citraniaga@consigliere.test",
    name: "Lucy",
    role: "cashier",
    branch: "citra-niaga",
  },
];

function everyDay(open: string, close: string) {
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
  return Object.fromEntries(days.map((d) => [d, [open, close] as [string, string]]));
}
