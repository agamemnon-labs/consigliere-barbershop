/**
 * The only place that knows who this barbershop is.
 * Swap these values to rebrand the whole system. Colours live as CSS tokens in
 * `src/app/globals.css`; the palette below documents them and feeds metadata.
 */
export const brand = {
  name: "Consigliere",
  legalName: "Consigliere Barbershop",
  tagline: "Duduk tenang, giliranmu kami atur",
  city: "Samarinda",
  established: 2026,
  /** Shown on the complaints line and in the footer. E.164 without the plus. */
  whatsappComplaints: "6281200000000",
  /** The Telegram chatbot's username (without @). Receipts and chat go through it. */
  telegramBot: "ConsigliereBarberbot",
  builtBy: {
    name: "Agamemnon",
    url: "https://github.com/agamemnon-labs",
    repo: "https://github.com/agamemnon-labs/consigliere-barbershop",
  },
  timezone: "Asia/Makassar",
  locale: "id-ID",
  currency: "IDR",
  palette: {
    page: "#f4ebdc",
    ink: "#2b1f17",
    /** The one action colour: bottle green. */
    accent: "#1d5c46",
    /** Errors and destructive actions only. */
    danger: "#b42318",
    /** Selected, focus and links. */
    blue: "#284b9e",
    chairMint: "#d9eddf",
    /** The comb-C mark and the name (`brand/`, `components/mark.tsx`). */
    suit: "#1f3a2e",
  },
  /**
   * The house dress code: a barber's level shows in what they wear, like ranks in a family.
   * Keyed by `barber_levels.slug`; colours are CSS tokens (`--vest-*`, `--shirt-*`).
   */
  dressCode: {
    regular: { outfit: "vest", shirt: "white", wear: "Kemeja putih, rompi cokelat tembakau" },
    senior: { outfit: "vest", shirt: "blue", wear: "Kemeja biru muda, rompi biru dongker" },
    premium: { outfit: "vest", shirt: "white", wear: "Kemeja putih, rompi hijau botol" },
    executive: { outfit: "suit", shirt: "white", wear: "Jas hitam bergaris, dalaman bebas" },
  },
} as const;

export type DressLevel = keyof Brand["dressCode"];

/** The dress code for a level slug, or null for a level the house has not dressed yet. */
export function dressFor(slug: string | null | undefined) {
  if (!slug || !(slug in brand.dressCode)) return null;
  return { level: slug as DressLevel, ...brand.dressCode[slug as DressLevel] };
}

export type Brand = typeof brand;
