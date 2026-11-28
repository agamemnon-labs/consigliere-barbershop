import { dressFor } from "@/config/brand";

/*
 * Who someone is, as a small round picture.
 *
 * Barbers (anyone with a level) get a drawn portrait: their own face and hair, dressed in the
 * house dress code for their level (brand.dressCode): a vest over shirt and tie, or the
 * executive's pinstripe jacket. There are no staff photos in a portfolio demo, and borrowed
 * photos of actors are not ours to use, so the shop draws its own family.
 *
 * Without a level (members, examples) it stays a monogram: the initial in sign-painter slab on
 * a round tint, like a stamp on a shop card.
 */

const tints = [
  "bg-mint text-mint-ink",
  "bg-blue-soft text-blue",
  "bg-butter text-butter-ink",
  "bg-sunk text-fg",
] as const;

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

const sizes = {
  sm: "size-10 text-lg",
  md: "size-12 text-xl",
  lg: "size-16 text-[1.75rem]",
} as const;

export function Avatar({
  name,
  level,
  size = "md",
  className = "",
}: {
  name: string;
  /** `barber_levels.slug`: draws the barber's portrait in their level's outfit. */
  level?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const dress = dressFor(level);
  if (dress) {
    return (
      <span
        aria-hidden
        className={`inline-flex shrink-0 overflow-hidden rounded-full bg-sunk ${sizes[size]} ${className}`}
      >
        <Portrait
          look={lookFor(name)}
          level={dress.level}
          suit={dress.outfit === "suit"}
          shirt={dress.shirt}
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`slab inline-flex shrink-0 items-center justify-center rounded-full leading-none ${sizes[size]} ${tints[hash(name) % tints.length]} ${className}`}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/* ── Faces ─────────────────────────────────────────────────────────────── */

type Hair = "slick" | "pompadour" | "part" | "buzz" | "curly" | "crop" | "long" | "bald";
type Look = {
  skin: 1 | 2 | 3 | 4;
  hair: Hair;
  hairTone: "black" | "brown" | "grey";
  mustache?: boolean;
  beard?: boolean;
  glasses?: boolean;
};

/** The demo family, matched to their bios. Anyone else gets a look picked from their name. */
const family: Record<string, Look> = {
  vito: { skin: 2, hair: "slick", hairTone: "grey", mustache: true },
  carlo: { skin: 3, hair: "pompadour", hairTone: "black", beard: true, glasses: true },
  sonny: { skin: 2, hair: "crop", hairTone: "black" },
  michael: { skin: 1, hair: "part", hairTone: "brown" },
  paulie: { skin: 3, hair: "pompadour", hairTone: "black", mustache: true },
  henry: { skin: 2, hair: "long", hairTone: "brown" },
  jimmy: { skin: 1, hair: "part", hairTone: "black", glasses: true },
  tommy: { skin: 4, hair: "buzz", hairTone: "black" },
  fredo: { skin: 1, hair: "slick", hairTone: "brown", glasses: true },
  luca: { skin: 3, hair: "bald", hairTone: "black", beard: true },
  tony: { skin: 4, hair: "curly", hairTone: "black" },
  sal: { skin: 2, hair: "part", hairTone: "black", mustache: true },
};

const hairs: Hair[] = ["slick", "pompadour", "part", "buzz", "curly", "crop", "long"];

function lookFor(name: string): Look {
  const known = family[name.trim().toLowerCase()];
  if (known) return known;
  const h = hash(name);
  return {
    skin: ((h % 4) + 1) as Look["skin"],
    hair: hairs[(h >>> 3) % hairs.length] ?? "part",
    hairTone: (h >>> 6) % 3 === 0 ? "brown" : "black",
    mustache: (h >>> 8) % 4 === 0,
    glasses: (h >>> 10) % 4 === 0,
  };
}

/** Hair drawn behind the head (long hair falls past the ears). */
const hairBack: Partial<Record<Hair, string>> = {
  long: "M14.6 27C12.8 14 17.4 8.4 24 8.4S35.2 14 33.4 27H31.2C31.8 19 29.6 15 24 14.6 18.4 15 16.2 19 16.8 27Z",
};

/** Hair drawn over the head. */
const hairFront: Record<Hair, string> = {
  slick: "M16 20C15.2 12.4 19 9 24 9S32.8 12.4 32 20C31.2 16 28.8 14.2 24 14S16.8 16 16 20Z",
  pompadour:
    "M16 20C15 12 18.4 7.6 23.4 6.8 27 6.2 31 7.4 32.4 11 33.2 13.4 32.6 17 32 20 31.2 16 28.8 13.8 24 13.6 19.4 13.8 16.8 16 16 20Z",
  part: "M16 20C15.2 12 19 9 24.4 9 29.6 9 33 12.6 32 20 31.4 16.4 30 14.6 27.6 14.2 25 14.8 21.6 14.4 19.6 13.2 17.6 15 16.4 17.2 16 20Z",
  buzz: "M16.4 18C16.8 12 20 10.4 24 10.4S31.2 12 31.6 18C30 14.6 27.6 13.4 24 13.4S18 14.6 16.4 18Z",
  curly:
    "M16 19.6C14.4 17 15 13 17.6 11.6 18.4 9.2 21 8 23 8.8 24.6 7.4 27.6 7.8 28.8 9.8 31.4 10.2 33.2 13 32.4 16 32.4 17.6 32.2 18.8 32 19.6 31 16.4 29 15 27 15.4 25.4 14.2 22.6 14.2 21 15.4 19 15 17 16.4 16 19.6Z",
  crop: "M16 19C15.2 11.4 19.4 8.8 24 8.8 28.8 8.8 32.8 11.4 32 19 31 16.6 29.8 15.6 28.2 16.2L26.6 14.8 24.8 16.4 22.8 14.8 20.8 16.3 18.9 15C17.6 15.9 16.6 17.2 16 19Z",
  long: "M16.2 21C15.2 12.6 19 9 24 9S32.8 12.6 31.8 21C31 16.6 28.6 14.6 24 14.4 19.4 14.6 17 16.6 16.2 21Z",
  bald: "",
};

const line = { stroke: "var(--rule-strong)", strokeWidth: 0.6, strokeLinejoin: "round" } as const;

/** Drawn on a 48 grid: head and neck above the collar, the level's outfit below it. */
function Portrait({ look, level, suit, shirt }: { look: Look; level: string; suit: boolean; shirt: string }) {
  const skin = `var(--skin-${look.skin})`;
  const hair = `var(--hair-${look.hairTone})`;
  const cloth = `var(--vest-${level})`;
  const tie = `var(--tie-${level})`;
  const shirtFill = `var(--shirt-${shirt})`;
  const back = hairBack[look.hair];
  return (
    <svg viewBox="0 0 48 48" className="size-full" role="presentation">
      {/* Framed close, like a shop-card photo: head high, the outfit filling the bottom. */}
      <g transform="translate(24 48) scale(1.16) translate(-24 -46.5)">
        {back ? <path d={back} fill={hair} /> : null}
        {/* Neck, ears, head. */}
        <path d="M20.6 26h6.8v8.6h-6.8Z" fill={skin} />
        <path
          d="M20.6 28.4c2 1.4 4.8 1.4 6.8 0V30c-2 1.2-4.8 1.2-6.8 0Z"
          fill="var(--fg)"
          fillOpacity="0.12"
        />
        <ellipse cx="16.3" cy="20.6" rx="1.6" ry="2.4" fill={skin} />
        <ellipse cx="31.7" cy="20.6" rx="1.6" ry="2.4" fill={skin} />
        <ellipse cx="24" cy="19.6" rx="7.8" ry="9.4" fill={skin} />
        {look.beard ? (
          <path
            d="M16.3 20.4C16.2 26.8 19.6 29.4 24 29.4S31.8 26.8 31.7 20.4C30.8 24 28.4 25.8 24 25.8S17.2 24 16.3 20.4Z"
            fill={hair}
          />
        ) : null}
        {look.hair !== "bald" ? <path d={hairFront[look.hair]} fill={hair} /> : null}
        {/* Brows, eyes, nose, mouth. */}
        <path
          d="M19.4 16.9h3M25.6 16.9h3"
          stroke={hair}
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeOpacity={look.hairTone === "grey" ? 1 : 0.9}
        />
        <circle cx="20.9" cy="19.4" r="0.85" fill="var(--fg)" />
        <circle cx="27.1" cy="19.4" r="0.85" fill="var(--fg)" />
        <path
          d="M24 19.8v2.6l-.9.5"
          stroke="var(--fg)"
          strokeOpacity="0.3"
          strokeWidth="0.6"
          fill="none"
          strokeLinecap="round"
        />
        {look.mustache || look.beard ? (
          <path
            d="M21.2 24.3C22.6 23.3 23.5 23.5 24 23.9 24.5 23.5 25.4 23.3 26.8 24.3 25.4 25 24.6 24.8 24 24.5 23.4 24.8 22.6 25 21.2 24.3Z"
            fill={hair}
          />
        ) : (
          <path
            d="M22.4 25c1 .5 2.2.5 3.2 0"
            stroke="var(--fg)"
            strokeOpacity="0.45"
            strokeWidth="0.6"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {look.glasses ? (
          <g fill="none" stroke="var(--fg)" strokeWidth="0.7">
            <rect x="18.6" y="17.6" width="4.6" height="3.6" rx="1.4" />
            <rect x="24.8" y="17.6" width="4.6" height="3.6" rx="1.4" />
            <path d="M23.2 19h1.6M18.6 18.8l-2.2-.6M29.4 18.8l2.2-.6" />
          </g>
        ) : null}

        {suit ? (
          <>
            {/* Jacket, pinstripes, then the shirt, tie, lapels and pocket square. */}
            <path d="M1 48C2 40.5 8.5 35.6 17 33.5L24 45 31 33.5C39.5 35.6 46 40.5 47 48Z" fill={cloth} />
            <path
              d="M8 41.5V48M12 37.6V48M16 35.4V48M32 35.4V48M36 37.6V48M40 41.5V48"
              stroke="var(--shirt-white)"
              strokeOpacity="0.28"
              strokeWidth="0.5"
            />
            <path d="M17.5 33.5 24 45.5 30.5 33.5Z" fill={shirtFill} {...line} />
            <path d="M22.7 36.5h2.6l1 6.8-2.3 2.5-2.3-2.5Z" fill={tie} />
            <path
              d="M17 33.5 15.6 37.4 18.6 38.6 16.6 41 24 46Z"
              fill={cloth}
              stroke="var(--shirt-white)"
              strokeOpacity="0.35"
              strokeWidth="0.5"
            />
            <path
              d="M31 33.5 32.4 37.4 29.4 38.6 31.4 41 24 46Z"
              fill={cloth}
              stroke="var(--shirt-white)"
              strokeOpacity="0.35"
              strokeWidth="0.5"
            />
            <path d="M34 40.6 38.6 39.6 38.2 41.6Z" fill="var(--shirt-white)" />
          </>
        ) : (
          <>
            {/* Shirt with sleeves, then the vest panels, collar and tie. */}
            <path d="M1 48C2 40.5 8.5 35.6 17 33.5H31C39.5 35.6 46 40.5 47 48Z" fill={shirtFill} {...line} />
            <path
              d="M9 48C9.4 42.4 10.9 38.4 14.2 35.4L24 45.5 33.8 35.4C37.1 38.4 38.6 42.4 39 48Z"
              fill={cloth}
            />
            <path d="M22.7 36.5h2.6l1 6.8-2.3 2.5-2.3-2.5Z" fill={tie} />
            <path d="M17.6 33.5 24 36.6 21 39.4Z M30.4 33.5 24 36.6 27 39.4Z" fill={shirtFill} {...line} />
          </>
        )}
      </g>
    </svg>
  );
}
