# WhatsApp demo gateway (WAHA)

The chatbot answers on WhatsApp through [WAHA](https://waha.devlike.pro), a self-hosted
WhatsApp Web gateway. It uses the same `ask()` as the web chat and Telegram.

> WAHA is unofficial and against WhatsApp's terms, so the number can be banned at any time.
> It is used here for the public demo only, on a spare number. A real shop would use the
> official Cloud API path, which is already built (`src/server/whatsapp.ts`).

## What the bot does

- Answers customer questions (prices, queues, branches, barber rotation, membership).
- Sends a receipt once the cashier marks a visit paid, if the customer linked the chat
  (`STRUK`, or the button on the ticket or member card). Members also see their points. `STOP` ends it.
- Sends PIN reset codes and "your turn is near" only to numbers that wrote to the bot first.
- Logs every conversation in Admin › Chat, with numbers masked.

## Keeping the number healthy

Built into the webhook (`src/app/api/whatsapp/route.ts`, `src/server/chat/whatsapp-bot.ts`):

- Reply only; never message first, never broadcast.
- Mark read, show "typing…" for 1.5 to 7 seconds depending on reply length, then send.
- Brakes: a chat sending more than 6 messages a minute is paused, replies are capped per hour
  (`WAHA_REPLIES_PER_HOUR`, default 60), and each chat gets 40 messages a day.
- Groups, Status, channels and broadcasts are ignored.

## Security

- WAHA listens on 127.0.0.1 only. Caddy is the single entry point: HTTPS, and an allowlist of the
  five API calls the app makes; everything else returns 404. Every call also needs a 64-character API key.
- WAHA's dashboard and Swagger are off.
- Webhooks from WAHA are signed with HMAC-SHA512 and rejected with 401 before the body is read.
  Duplicates and messages older than 10 minutes are dropped.
- `ufw` opens only SSH, 80 and 443. SSH is key-only, fail2ban is on, security updates install daily.
- Secrets live only in `/opt/consigliere-waha/.env` (root-only) and in the hosting provider's
  environment settings. `/opt/consigliere-waha/sessions` is the WhatsApp login and is never copied.

## Files

| File                 | Purpose                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `setup.sh`           | Installs and hardens a fresh Ubuntu 24.04 VPS, starts WAHA and Caddy, checks HTTPS, prints the keys |
| `link.sh`            | Links or swaps the WhatsApp number (QR or pairing code), shows status                               |
| `docker-compose.yml` | WAHA (pinned tag, GOWS engine) and Caddy                                                            |
| `Caddyfile`          | HTTPS and the API allowlist                                                                         |

`setup.sh` downloads the other files from a pinned commit, so a push to `main` never changes
what runs on the server as root. To update WAHA, bump the image tag, merge, then point `RAW` in
`setup.sh` at that commit and run the new `setup.sh` on the server.

## Setup

1. Create an Ubuntu 24.04 VPS (1 GB RAM is enough; the script adds 2 GB swap) with an SSH key.
2. Download `setup.sh` from a pinned commit and run `sudo bash setup.sh`. It prints
   `WAHA_URL`, `WAHA_API_KEY` and `WAHA_WEBHOOK_SECRET`.
3. Set those in the app's environment, plus `WAHA_NUMBER` (the bot's number, `62…`) and optionally
   `WAHA_ANSWER_ONLY` (comma-separated numbers to answer while testing). Redeploy.
4. Run `sudo bash /opt/consigliere-waha/link.sh` and scan the QR from the phone that holds the
   number (Linked devices). `--kode <number>` gives a pairing code instead, `--ganti` swaps the
   number, `--status` shows the state.

To switch the integration off, remove `WAHA_URL` and redeploy. If a key leaks, delete
`/opt/consigliere-waha/.env`, run `setup.sh` again (the WhatsApp login is kept) and replace the
three values in the app's environment.
