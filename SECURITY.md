# Security

Consigliere is a portfolio project with a public demo at
https://consigliere-barbershop.vercel.app. The demo uses test payments (Xendit
sandbox) and demo data that resets every night, so no real money moves.

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private
[security advisory form](https://github.com/agamemnon-labs/consigliere-barbershop/security/advisories/new)
and include what you found, how to reproduce it and what it affects. You will get
an answer within a week.

In scope: the code in this repository and the demo site. Out of scope: the demo
logins on `/demo` (public on purpose), denial of service by sheer volume, and
findings that need a compromised device or Vercel/Supabase account.

## What is in place

- Secrets live only in the Vercel project settings, never in the repository or in
  `NEXT_PUBLIC_` variables. The public Supabase key can read nothing: the database
  grants the `anon` and `authenticated` roles no access, and row level security is
  on for every table.
- Sign-in, PIN reset, booking, top-up and chat are rate limited per account and
  per client in Postgres. A member's PIN locks for 15 minutes after 5 wrong tries.
- Webhooks (Xendit, Telegram, cron) check a shared secret in constant time.
- Every page sends a Content Security Policy, HSTS and related headers.
- Customer phone numbers and messages are masked on staff screens of the public demo.

See `docs/design.md` (sections 2 and 9) for the details.
