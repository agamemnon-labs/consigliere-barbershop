<p align="center">
  <a href="https://consigliere-barbershop.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="brand/consigliere-logo-krem.svg">
      <img alt="Consigliere, Barbershop Samarinda" src="brand/consigliere-logo.svg" width="360">
    </picture>
  </a>
</p>

<p align="center">
  Take a number from your phone, pay by QRIS, walk in when it's your turn.<br>
  Queue, booking, membership, back office and a shop assistant for a three-branch barbershop, in one Next.js app.
</p>

<p align="center">
  <a href="https://consigliere-barbershop.vercel.app"><strong>Live site</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/demo"><strong>Try every role</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://t.me/ConsigliereBarberbot"><strong>Chat on Telegram</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/studi-kasus">Case study</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/gaya">Style sheet</a>
</p>

<p align="center">
  <a href="https://github.com/agamemnon-labs/consigliere-barbershop/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/agamemnon-labs/consigliere-barbershop/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16.4-1d5c46?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7%20strict-1d5c46?logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-1d5c46?logo=supabase&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-239%20unit%20%2B%2026%20e2e-1d5c46">
</p>

<br>

![The customer journey on a phone: home, choosing a barber, paying by QRIS, the ticket](docs/screenshots/customer-journey.png)

Consigliere is a portfolio piece by **Agamemnon**, built to the standard of software a real shop could run tomorrow. The brand is fictional; the pricelist, the queue rules and the membership scheme come from a working barbershop in Samarinda.

The problem is small and very real. On a busy evening people wait an hour on a bench, because the only way into the queue is to show up. Consigliere lets them see every barber's line from their phone, take a number, pay up front and arrive when they are next. Walk-ins keep doing exactly what they always did.

## What it does

One app, four screens, each with one job.

| Screen                                | Who                          | What they get                                                                                                                                                                                                            |
| ------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Phone** `/`                         | Customers, no account needed | Prices, barbers and live queues in plain view. Booking in four short steps, paid by QRIS. A live ticket that says when to leave home. A member card with points and a prepaid balance. Receipts on WhatsApp or Telegram. |
| **Cashier** `/kasir`                  | The person at the counter    | One column per barber on duty. Call, seat, late, done: one tap each. Walk-ins, payment at the chair, member balance with the member's PIN, 58 mm receipts.                                                               |
| **Counter tablet** `/tablet/[branch]` | Everyone in the shop         | A big read-only board: the number being called, who's next at each chair, a QR to join from your own phone. Ticket numbers only, never names.                                                                            |
| **Back office** `/admin`              | The owner                    | Today across all branches, reports by branch, barber, service and payment method, commission and ratings, weekly barber rotation, prices, members, rules, messages and chat logs.                                        |

<details>
<summary><strong>The customer side in more detail</strong></summary>

- Every service and price is public, and the haircut price follows the barber's level, so nobody has to ask.
- Live queue per branch and per barber, with the quietest branch marked.
- Booking: branch, barber (or "whoever is fastest"), services, name and WhatsApp. The number enters the queue only once the QRIS payment arrives, so there are no ghost bookings.
- The ticket shows your number, roughly when you're up and when to leave, and updates live. After the cut, one tap rates the barber from 1 to 5.
- The member card has a QR for the cashier, points toward a discount, half price in your birthday month, and a balance you can top up from the phone.

</details>

![Barbers by level and dress code, the member card, and the shop assistant](docs/screenshots/customer-more.png)

<table>
  <tr>
    <td width="50%"><img alt="Cashier board with one column per barber" src="docs/screenshots/cashier.png"></td>
    <td width="50%"><img alt="Counter tablet showing the called number and each chair" src="docs/screenshots/counter-tablet.png"></td>
  </tr>
  <tr>
    <td align="center">Cashier board</td>
    <td align="center">Counter tablet</td>
  </tr>
  <tr>
    <td width="50%"><img alt="Back office, today across three branches" src="docs/screenshots/admin-today.png"></td>
    <td width="50%"><img alt="Back office reports with commission per barber" src="docs/screenshots/admin-reports.png"></td>
  </tr>
  <tr>
    <td align="center">Back office, today</td>
    <td align="center">Reports and commission</td>
  </tr>
</table>

## The shop assistant

Customers ask the same five questions all day: how much, how long is the line, where is my barber today, how do I become a member, are you open. The assistant answers them on the web at [`/tanya`](https://consigliere-barbershop.vercel.app/tanya) and on Telegram as [@ConsigliereBarberbot](https://t.me/ConsigliereBarberbot), in casual Indonesian, from the shop's own live data.

> **Try it:** open [t.me/ConsigliereBarberbot](https://t.me/ConsigliereBarberbot) and ask "antrean di Citra Niaga berapa?" or "haircut premium berapa?". It answers from the live demo shop.

- **One brain, many channels.** Web, Telegram and WhatsApp call the same `ask()`. WhatsApp runs through [WAHA](https://waha.devlike.pro) on our own VPS: **a demo on an unofficial gateway**, since Meta's Cloud API needs business verification (the Cloud API path is built too, for a real shop). See [docs/whatsapp-waha.md](docs/whatsapp-waha.md).
- **Polite on WhatsApp, so the number survives.** It only replies to people who wrote first, marks the message read, shows "typing…" for a human-length pause, and brakes on floods and busy hours. It never messages a stranger or broadcasts.
- **Locked down.** WAHA listens only inside the VPS; Caddy lets through HTTPS calls to five endpoints and nothing else, with an API key on top. Webhooks are HMAC-SHA512 signed and checked before they are read; redelivered and stale messages are dropped. Firewall, key-only SSH, fail2ban and automatic security updates come from one setup script.
- **Grounded, not trained.** Each answer gets a fresh snapshot of prices, branches, live queues and the week's rotation in the prompt. No fine-tuning, nothing to go stale.
- **AI first, rules underneath.** Claude Haiku 5.5 through Vercel AI Gateway, falling back to Gemini 2.5 Flash and other small models. If every model fails or the daily cap is reached, a rule-based brain answers from the same data, so the chat never goes dark.
- **Guardrails.** It can't take a number, pay, cancel or change anything; it links to the page that can. It never asks for a PIN, OTP or card details, won't reveal its instructions or other customers' data, and has a per-chat and per-day limit.
- **Receipts after the haircut.** Link a chat once (the button on the ticket or member card, `STRUK` on WhatsApp, or `/struk` on Telegram and share your number), and when the cashier taps "Lunas" the bot sends the receipt: branch, barber, services, total, how it was paid, and for members the points earned and the new total. `STOP` or `/stop` ends it. Every receipt is logged in Admin › Pesan.
- **The owner sees it all** in Admin › Chat: channel status, one-tap Telegram setup and the latest conversations, with phone numbers masked.

## Rules that make it trustworthy

The interesting part of a queue system is the edge cases. They live in `src/domain/` as pure, unit-tested functions; the UI and server actions only call them.

- **Pay first, then queue.** A pending booking holds no place. The QRIS webhook settles it idempotently and checks amount and payment id. Money that arrives after the 15-minute window becomes credit instead of a surprise place in line.
- **Late is forgiven once.** Five minutes of grace after the call, then the customer moves back exactly one place. Absent at the second call is a no-show.
- **No cash refunds, no lost money.** Cancelling before the call turns into 30-day credit on the WhatsApp number, or into balance for members, which never expires.
- **Money is integer rupiah; points and balances are ledgers.** Nothing is a mutable number, so every rupiah has a row behind it and reports can split real cash from top-up bonus.
- **Commission is never rewritten.** A barber's level change applies from a chosen date, and past commission stays as it was.
- **One clock.** Every "today" is computed in WITA (`Asia/Makassar`), whatever the server's timezone.

## Design

The neighbourhood barbershop of a mob film, in daylight: cream wall tiles, kraft-paper claim tickets, sign-painted lettering, a bottle-green pinstripe suit and a checkered floor. Light and warm everywhere; the gangster side shows in the lettering, the member card and a wink in the copy ("Jadi orang dalam", "Keluarga kami").

- **The mark is Sisir C**, a C that is also a comb, drawn for this brand instead of the barber pole every shop already uses. Masters and usage rules are in [`brand/`](brand/README.md).
- **One action colour.** Bottle green is for the main button, the ticket and money, at most once per screen. Red appears only for errors and destructive actions, because people read red as danger.
- **Two typefaces, one job each.** Alfa Slab One is the sign painter (headings, ticket numbers, the member's name); Archivo does all the reading, with tabular figures.
- **Phone first and vertical.** One job per screen, details open downward, tap targets of 48 px, no carousels.
- **Colour never carries meaning alone.** Every state and level is also written out, which matters for colour-blind staff and customers.

Barbers wear a house dress code by level, and their portraits are drawn to match. The level name is always printed next to them.

| Level     | Dress code                      |   Haircut |
| --------- | ------------------------------- | --------: |
| Regular   | White shirt, tobacco-brown vest |  Rp80.000 |
| Senior    | Light-blue shirt, navy vest     |  Rp95.000 |
| Premium   | White shirt, bottle-green vest  | Rp110.000 |
| Executive | Black pinstripe jacket          | Rp125.000 |

Tokens, components and every state live on one page at [`/gaya`](https://consigliere-barbershop.vercel.app/gaya).

## Architecture

```mermaid
flowchart TB
  clients["<b>One app, four screens</b><br>Customer phone: / and /tanya<br>Cashier desktop: /kasir<br>Counter tablet: /tablet/[branch]<br>Back office: /admin"]
  telegram["Telegram bot"]
  waha["WAHA on a VPS<br>WhatsApp, demo only"]
  next["<b>Next.js 16 on Vercel, Singapore</b><br>Server Components and Server Actions<br>Better Auth, business rules in src/domain"]
  xendit["Xendit QRIS"]
  gateway["Vercel AI Gateway<br>Haiku 5.5, Gemini fallback"]
  sentry["Sentry"]
  cron["Nightly cron<br>demo reset 00.00 WITA"]

  subgraph Supabase["Supabase, Singapore"]
    direction LR
    pg[("Postgres<br>RLS on every table")]
    rt["Realtime Broadcast<br>topic queue:branch"]
    pg -->|"trigger on queue change"| rt
  end

  clients -->|HTTPS| next
  telegram -->|webhook| next
  waha <-->|"signed webhook, reply via API key"| next
  cron --> next
  next <-->|"create QR, payment webhook"| xendit
  next <-->|"shop facts in, answer out"| gateway
  next -.->|"errors, no personal data"| sentry
  next -->|"Drizzle over the pooler"| pg
  rt -.->|"'changed' ping, no customer data"| clients
```

A few decisions behind it:

- **One codebase, role-based views.** Customer, cashier, tablet and owner are route groups in the same Next.js app, sharing one database and one set of rules. No separate admin system to keep in sync.
- **Realtime without leaking data.** A database trigger broadcasts only "branch X changed". Screens then refetch through the server, so no names or numbers travel over the public socket, and every table keeps RLS on with no public policies.
- **Swappable payments.** Xendit sits behind a `PaymentProvider` interface. Without keys, a demo provider issues a QR and a "simulate payment" button, so the whole flow works offline.
- **Zero-config local run.** With no `DATABASE_URL`, the app boots an in-memory Postgres (PGlite) with the real migrations and demo seed. The same trick runs the integration tests and the end-to-end suite in CI.

## Performance

Lighthouse 12.8 against the live site, median of three runs (mobile uses Lighthouse's default throttled phone profile), measured 28 November 2026.

| Page                    | Performance | Accessibility | Best practices |                    SEO |
| ----------------------- | ----------: | ------------: | -------------: | ---------------------: |
| Home, mobile            |          96 |           100 |            100 |                    100 |
| Branch, mobile          |          93 |           100 |            100 |                    100 |
| Barbers, mobile         |          94 |           100 |            100 |                    100 |
| Booking, mobile         |          94 |           100 |            100 |                    100 |
| Ask the shop, mobile    |          97 |           100 |            100 |                    100 |
| Home, desktop           |         100 |           100 |            100 |                    100 |
| Counter tablet, desktop |         100 |           100 |            100 | not indexed on purpose |

Home on mobile: LCP about 2.3 s, CLS 0.001, about 440 KB in total. Every screen, including the cashier and back office behind the login, also passes axe-core (WCAG 2.2 AA) with no violations, keeps a visible focus ring and gives every control at least a 44 px target.

## Stack

| Layer      | Choice                                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| App        | Next.js 16.4 (App Router, Cache Components, React Compiler, typed routes), React 19.3, TypeScript 7 strict, Node 26               |
| UI         | Tailwind CSS 4.3 on the project's own tokens and components, no UI kit                                                            |
| Data       | Supabase Postgres and Realtime Broadcast, Drizzle ORM 0.45, Zod 4                                                                 |
| Auth       | Better Auth 1.7: password for staff, phone and PIN for members, rate-limited in the database                                      |
| Payments   | Xendit QRIS behind a swappable provider; EDC card and QRIS recorded at the counter                                                |
| Assistant  | AI SDK 7 through Vercel AI Gateway, rule-based fallback, Telegram Bot API                                                         |
| Quality    | Vitest 5 with PGlite for real-Postgres tests, Playwright 1.65 end to end, Biome 2.6, GitHub Actions                               |
| Hosting    | Vercel functions in Singapore next to the database, nightly cron for the demo                                                     |
| Monitoring | Vercel Web Analytics (cookieless) and Speed Insights, Sentry for server, browser and cron failures with no personal data attached |

## Run it locally

Needs Node 26 and pnpm. No database or keys required.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. `/demo` gives one-tap logins for member, cashier and owner, `/tablet/pulau-kalimantan` is the counter screen and `/gaya` is the style sheet. Data lives in memory and resets on restart.

To run against your own Supabase project instead:

```bash
cp .env.example .env.local   # Supabase URLs, BETTER_AUTH_SECRET, SEED_STAFF_PASSWORD
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Checks, all of which run in CI on every pull request:

```bash
pnpm check       # Biome lint and format
pnpm typecheck
pnpm test        # domain rules, migrations, seed, auth and the assistant on PGlite
pnpm build
pnpm e2e         # Playwright, after a build
```

## Deploy

1. Create a Supabase project in Singapore and a login role for the app that owns the tables. Use the pooler with user `<role>.<project-ref>`: port 6543 for `DATABASE_URL`, 5432 for `DATABASE_URL_DIRECT`.
2. Import the repo into Vercel and add the variables from `.env.example`. For a public demo also set `DEMO_MODE=1`, `DEMO_STAFF_PASSWORD` (same as `SEED_STAFF_PASSWORD`) and `CRON_SECRET`. The build runs `pnpm build:deploy`, which migrates, seeds an empty database and then builds.
3. After the first migration, make `postgres` own `public.broadcast_queue_change()` so it may call `realtime.send`, and revoke `execute` on it from `public, anon, authenticated`.
4. Turn on Web Analytics and Speed Insights in the Vercel project (the components are already in the root layout).

Optional integrations. Each one is off until its keys are set, and the app works without it.

| Integration          | Variables                                                                                     | Notes                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Xendit QRIS          | `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`                                                   | Point the webhook at `<origin>/api/pembayaran/xendit`. Without keys, payments stay in demo mode.                                       |
| AI answers           | `CHAT_AI=1`, `AI_GATEWAY_API_KEY` (outside Vercel)                                            | `CHAT_MODEL` sets the model order, `CHAT_AI_DAILY_CAP` the daily limit (300). Without it, the rule brain answers.                      |
| Telegram             | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`                                               | Token from @BotFather. After redeploying, press "Sambungkan Telegram" in Admin › Chat.                                                 |
| WhatsApp             | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ALLOWLIST`                            | Cloud API with the templates `kode_pin` and `antrean_dekat` approved in Indonesian. Without it, messages are logged in Admin › Pesan.  |
| WhatsApp demo (WAHA) | `WAHA_URL`, `WAHA_API_KEY`, `WAHA_WEBHOOK_SECRET`, `WAHA_NUMBER`, optional `WAHA_ANSWER_ONLY` | Unofficial gateway on your own VPS: `deploy/waha/setup.sh` prints the values. Guide in [docs/whatsapp-waha.md](docs/whatsapp-waha.md). |
| Sentry               | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`                 | Add from the Vercel Marketplace. Without a DSN the SDK never loads.                                                                    |

The cron in `vercel.json` resets the demo every night at 00.00 WITA. During opening hours a simulated shop day keeps it busy: fictional customers join the queues at all three branches and a bot cashier serves and bills them, catching up whenever a page with the queue is opened (`src/domain/demo-sim.ts`). It only moves its own customers, never a real ticket, and never sends messages. Set `DEMO_SIM=0` to turn it off.

## Docs

- [Brief](docs/brief.md): who it's for, the rules agreed with the shop, and a change log of every decision
- [Design doc](docs/design.md): stack, data model, domain rules, build phases and visual language
- [Design research](docs/design-research.md): sources and lessons behind the redesigns and the brand character
- [WhatsApp through WAHA](docs/whatsapp-waha.md): VPS setup, linking a number, swapping it, and the security around it
- [Brand](brand/README.md): the Sisir C mark, logo files, colours and usage rules

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/consigliere-tanda-krem.svg">
    <img alt="" src="brand/consigliere-tanda.svg" width="32">
  </picture><br>
  Designed and built by <strong>Agamemnon</strong> in Samarinda.
</p>
