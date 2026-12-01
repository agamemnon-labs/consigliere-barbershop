# Design research notes (2026-11-23)

What current designers and design communities count as good and as "AI slop" UI in late 2026, and what it means for Consigliere. The skills listed here were read as reference only: they are not installed, and none of their scripts were run.

## Sources

- unslop by Damir Sokolovsky (CC BY 4.0): https://github.com/heydamir/unslop. This is the project's design checklist (`SKILL.md`, `references/signs.md`).
- taste-skill by Leonxlnx: https://github.com/Leonxlnx/taste-skill (`references/copy-tells.md`, dated November 2026).
- impeccable by Paul Bakaus: https://github.com/pbakaus/impeccable (`reference/distill.md`, `quieter.md`, `mode-operate.md`). Anti-patterns: https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns
- Laith0003 ux-skill, "Anti AI slop ban list": https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list
- "Spot the slop: a UI designer's guide to fixing AI defaults": https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c
- "How to de-slopify your designs" (UX Collective): https://uxdesign.cc/how-to-de-slopify-your-designs-4c40c57c1dc9
- "AI makes bad design look good enough" (Built In): https://builtin.com/articles/ai-design-slop-era
- Wait-time UX for barbershops (Zenoti): https://www.zenoti.com/thecheckin/how-to-minimize-wait-time-frustration-at-your-salon-spa-or-barbershop. Waitwhile: https://waitwhile.com/blog/waitlist-app-for-barbershops/

## Takeaways for Consigliere

### Screens and layout

1. **One job per screen, one primary action.** Allow at most one secondary action. Everything else sits behind a tap (`<details>`) or on its own step. When a screen feels full, cut before adding (impeccable *distill*).
2. **Quiet chrome, one bright moment.** The cloakroom ticket stub (and the member card that shares its look) is our one moment and signature. Keep everything around it in neutral ramps with the oxblood accent used rarely (unslop).

### Copy

3. **Sentence-case labels.** Our UPPERCASE, widely tracked `.label` style reads as slop under unslop. Small labels become sentence case at normal tracking, with hierarchy carried by size and colour.
4. **No italic for emphasis.** The italic muted lines ("Kursi kosong", empty states) become plain muted text.
5. **No trailing periods on headlines, labels and buttons, and no exclamation marks.** "Ambil nomor." becomes "Ambil nomor". Avoid the "X. Y." two-fragment headline, a current model tell (taste-skill).
6. **No house voice.** Copy is plain Indonesian that says what happens next. There is no invented detail and no stat strip, and every number appears in the sentence it proves.

### Queue and booking UX

7. **Lead with what people came for.** Customers want their place in line and an honest estimate shown as a range. Show those first and big; details and receipts come after. Tell them when to leave home rather than only a minute count. Transparency about the wait reduces frustration more than speed (Zenoti, Waitwhile).

### Staff screens

8. **Staff screens are "operate" surfaces.** They use standard controls, dense and predictable, and the brand world enters only through type, palette and the ticket number. There are no costumes and no decorative layout (impeccable *operate*).

### Craft

9. **Spacing and type.** Spacing sits on a 4px grid with equal things at equal sizes. Weights are 400 and 500, and numbers use one tabular format.
10. **Motion.** Motion only explains something: colour or surface changes on hover, a tiny press. Nothing loops unless it is live.

These are applied in the UX polish pass after phase 7, customer phone screens first.

## UX polish pass, customer screens (2026-11-22)

- Every intro paragraph became one line. If a sentence explains a rule the screen already enforces (QRIS timeout, ticket estimate), cut it.
- Home shows the haircut price only; the rest folds behind "Harga lainnya". A nested `<details>` must rotate only its own mark: use `.row[open] > summary .row-mark`, never a descendant selector.
- No periods on headlines, labels, hints or button notes. Body sentences keep them.
- Italic is reserved for one signature spot (the ticket stub's "dengan {barber}").
- Do not print "± 0 mnt"; say what it means ("langsung duduk").

## Phase 8 checks (2026-11-23)

- Lighthouse caught `text-faint` at 3.2:1 on the night theme and 2.7:1 on paper. Faint text is still text: keep it at 4.5:1 or use it only for decoration.
- A missing favicon is a console 404 and costs Best Practices points. `src/app/icon.svg` fixes it.
- A demo ribbon must stay one line on a 390px phone: short copy, `truncate` on the text, `shrink-0` on the link.

## Daylight redesign (2026-11-23)

The first, dark serif look read as dull, text-heavy, boxy and confusing. What changed and why:

- **Light pages.** A cool white page with white cards reads better in a bright shop and on a cheap phone in the sun than warm off-black. Colour now comes from the barbershop itself (pole red, mint chairs, navy pinstripe), not from a mood.
- **One family.** Three fonts (Bodoni, Franklin, Plex Mono) made every screen look like a poster. Archivo's width axis gives a wide sign-painter wordmark, normal UI text and condensed ticket numbers from one file.
- **Steps, not a long form.** Booking was one long page; now it is four screens with a progress bar and one fixed action. Each screen asks one question as its headline.
- **Choice cards over text.** Barbers and services are big tappable cards with a check, price on the right, duration under the name. Extras fold by group ("Perawatan 7 pilihan") so the screen starts short.
- **Red means money or "now".** Navy "Lanjut" for steps, red only for paying, the ticket and "Panggil". When everything is red, nothing is.
- **Status by colour plus words.** Mint "Kursi kosong", butter "Di kursi" / "Dipanggil", always with a label, never colour alone.
- **Reports.** Ranked bars in one hue with the number written beside them; no legend for a single series, no rainbow.
- **Checks that caught real bugs:** screenshots at 390 px (hero ticket over the headline, wait text wrapping, "± 0 mnt"); e2e on the cashier column (a select inside a grid overflowed its column and hid the next button).


## Brand character pass, v3 (2026-11-23)

The daylight redesign was clean but plain, and still looked generated. The fix was character, not more decoration.

- **Where generic came from.** Cool grey page, one neutral grotesque, colour-tile avatars, white rounded cards everywhere: every queue app looks like that. Nothing said barbershop, and nothing said Consigliere.
- **Warm without the cliche.** The brief asked for cream and light brown. The common generated look is cream plus a thin high-contrast serif plus terracotta. We kept cream and kraft for the neutrals but paired them with a heavy slab (sign painter, tonic label, fight poster), a true pole red (not clay) and bottle green, so the palette comes from a barbershop, not from a template.
- **One loud face, used rarely.** Alfa Slab One has a single heavy weight, so it only appears big: the name, page titles, ticket numbers. Sections, lists and buttons stay in Archivo. Twelve candidates (Rokkitt, Zilla Slab, Alfa Slab One, Bevan, Corben, Ultra, Young Serif, Arvo, Big Shoulders, Limelight, Archivo condensed, Yellowtail) were rendered side by side on the cream page before choosing.
- **Motifs from the world, each with one place.** Comb C (the logo), claim ticket (your number), pinstripe suit (membership), checkered floor (foot of the shop window). Using each once keeps them from turning into wallpaper.
- **The wink lives in copy.** "Jadi orang dalam" (become an insider) for membership and "Keluarga kami" for the barbers carry the gangster theme in Indonesian without costumes. Keep it to a few phrases; instructions stay plain.
- **Labels above titles are a tell.** "Cabang" over the branch name and the tracked "CONSIGLIERE" over the member promo were cut.
- **Hydration bug found by instrumenting React.** The live home threw #418 with no component name. Patching the production React chunk in Playwright to log the fiber chain showed the bottom nav: its prerendered copy marked no tab, while the browser marked Beranda. Path-dependent UI in a shared layout now renders per request.

## No red for brand or action (2026-11-27)

- **Red means danger.** Users read red as error, warning or a destructive action (feedback from a UI designer; also the convention behind Material, Apple HIG and GOV.UK error styles). A red primary button and a red queue ticket made the happy path look like something had gone wrong. Red is now its own `danger` token, used only for errors, failed states and destructive confirmations.
- **Green for go, in the brand's own family.** The action colour is bottle green `#1D5C46`, the brighter sibling of the suit green, so the brand reads as one family of greens on cream. Indonesian users already know green as the main action colour from the apps they use daily (ride-hailing, marketplaces, WhatsApp), so it reads as "go" without explanation.
- **Keep green meanings apart by form.** Mint (free chair, paid, done) stays a pale fill with dark ink; the action is a solid deep green. The barber monogram tints no longer include a green-on-green option; the fourth tint is kraft.
- **Contrast checked:** white on bottle green 7.9:1, green ink on cream 7.2:1, red ink on its soft fill 5.4:1, all AA (most AAA).

## Logo (2026-11-27)

- **Brand, not category.** The barber pole is every barbershop's symbol, not Consigliere's. Same goes for razors, scissors, mustaches and fedoras. The mark had to say Consigliere first and barbershop second, so it starts from the C.
- **One idea, two readings.** The C is drawn as a comb: round back = spine, arms = the thick outer teeth real combs have, five fine teeth inside. Three directions were drawn (comb C, a comb as the pocket square of a pinstripe jacket, the barber chair as the Don's throne); the comb C was the only one that still reads at 16 px and Nopal picked it.
- **Test at the real sizes.** Seven fine teeth looked best at 96 px but turned to grey mush at 16 to 32 px; three teeth read as an "E". Five teeth hold up from favicon to avatar, so one geometry ships everywhere instead of a separate small version.
- **Round crops.** Telegram and WhatsApp crop profile photos to a circle, so the avatar is a full-bleed square with the mark inside the circle, nudged right of centre because the open side of a C weighs less.


## Audit and polish pass (2026-12-01)

A fresh walk through all 36 screens at 390 px and 1280 px, with axe and a 44 px tap sweep. What it found, and the rule each fix follows:

- **A button that changes type under the thumb.** Step 3's "Lanjut" (`type="button"`) and step 4's "Bayar" (`type="submit"`) sat in the same slot, so React reused the element. The browser runs a button's default action after the click handlers, by which time it was already a submit button: the empty last step was submitted and the browser's own "please fill out this field" bubble popped the moment step 4 opened. Different keys make them different elements.
- **Two numbers on one screen.** The home hero's sample ticket ("P 021, 14.40") stayed next to the customer's real ticket banner. Once a real number exists the sample steps aside (`main:has([data-my-ticket])`).
- **A badge must be true.** "Paling sepi" landed on the first of three branches with the same wait. It now marks only a branch that is really quieter (shortest wait, then fewest people), never a tie (`quietest()` in `src/domain/queue.ts`).
- **Meaning colours stay meaning.** Mint, blue and butter had crept into decoration: monogram avatars hashed across three tints, demo and case-study icon tiles, the owner's "Antre" stat, report bars. All neutral now (kraft tiles, espresso ink bars); blue is back to selected, focus and links. Nopal is colourblind, so colour that carries nothing is noise twice over.
- **Never clip a word.** The rotation grid cut "Jl. Pulau Kalim…" in every column; it shows "Kalimantan", "Belatuk", "Citra Niaga". The cashier board's columns now fill the width (`auto-fit`), so rows stop wrapping into three lines.
- **Settings are the source.** The ticket said "Kami tunggu 5 menit" while the hold time is an Admin rule; it reads the rule now.
- **Read like a conversation.** Admin → Chat listed lines newest first, so answers sat above questions. Lines are grouped per chat, oldest to newest inside each.
- **One range lit.** On the 1st of the month "Hari ini" and "Bulan ini" are the same range and both looked selected; only the first lights up.
- **Line things up.** The demo ribbon used its own width (6xl) while customer screens are a phone column and staff screens are full width; it now follows the screen below.
- **Wrap guard.** A lone "+7" wrapped onto its own line under five faces; the faces now overlap in one row.
