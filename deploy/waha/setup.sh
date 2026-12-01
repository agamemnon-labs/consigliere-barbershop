#!/usr/bin/env bash
# Sets up WAHA for Consigliere's WhatsApp chatbot on a fresh Ubuntu 24.04 VPS (Azure for Students B1s, or any), locked down.
#
#   curl -fsSL https://raw.githubusercontent.com/agamemnon-labs/consigliere-barbershop/<commit>/deploy/waha/setup.sh -o setup.sh
#   (the exact line, with the pinned commit, is in docs/whatsapp-waha.md)
#   sudo bash setup.sh
#
# Safe to run again: it keeps the existing keys and the WhatsApp login.
# Pinned to a reviewed commit, so a later push to main never changes what runs here as root.
# To update: change RAW below to the new reviewed commit, then the guide's curl line to the commit
# that holds this file.
# Options (environment variables): SITE_URL (default the live Vercel site), WAHA_DOMAIN (default <ip>.sslip.io).
set -euo pipefail

SITE_URL="${SITE_URL:-https://consigliere-barbershop.vercel.app}"
RAW="https://raw.githubusercontent.com/agamemnon-labs/consigliere-barbershop/c6afe6c078be5ab96fa37522c404a0cb62a91577/deploy/waha"
DIR=/opt/consigliere-waha

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan pakai sudo: sudo bash setup.sh" >&2
  exit 1
fi

say "1/7 Update sistem dan pasang alat (Docker, firewall, fail2ban, update otomatis)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get -y -q upgrade
apt-get -y -q install docker.io docker-compose-v2 ufw fail2ban unattended-upgrades qrencode jq curl openssl
systemctl enable --now docker

# A 1 GB server (Azure B1s) needs a little swap so an update or a busy minute never kills WAHA.
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "2/7 Update keamanan otomatis tiap hari"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
systemctl enable --now unattended-upgrades

say "3/7 Firewall: cuma SSH, HTTP dan HTTPS yang boleh masuk"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

say "4/7 SSH: login pakai kunci saja, tebak-tebakan password diblokir"
if [ -s /root/.ssh/authorized_keys ] || compgen -G "/home/*/.ssh/authorized_keys" >/dev/null; then
  cat > /etc/ssh/sshd_config.d/99-consigliere.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
MaxAuthTries 3
X11Forwarding no
CONF
  sshd -t && (systemctl reload ssh 2>/dev/null || systemctl reload sshd)
  echo "Login SSH pakai password dimatikan."
else
  echo "PERINGATAN: belum ada SSH key di server ini, jadi login password belum dimatikan."
  echo "Buat server pakai SSH key (lihat panduan), lalu jalankan skrip ini lagi."
fi
systemctl enable --now fail2ban

say "5/7 Siapkan folder dan kunci rahasia"
mkdir -p "$DIR/sessions"
chmod 700 "$DIR" "$DIR/sessions"
cd "$DIR"
curl -fsSL "$RAW/docker-compose.yml" -o docker-compose.yml
curl -fsSL "$RAW/Caddyfile" -o Caddyfile
curl -fsSL "$RAW/link.sh" -o link.sh
chmod 700 link.sh

if [ ! -f .env ]; then
  IP="$(curl -fsS --max-time 10 https://api.ipify.org || curl -fsS --max-time 10 https://ifconfig.me)"
  DOMAIN="${WAHA_DOMAIN:-${IP//./-}.sslip.io}"
  umask 077
  cat > .env <<CONF
# Consigliere WAHA. Rahasia: jangan dibagikan, jangan di-commit, jangan di-screenshot.
WAHA_DOMAIN=$DOMAIN
WEBHOOK_URL=${SITE_URL%/}/api/whatsapp
WAHA_API_KEY=$(openssl rand -hex 32)
WAHA_WEBHOOK_SECRET=$(openssl rand -hex 32)
CONF
fi
chmod 600 .env

say "6/7 Jalankan WAHA dan Caddy (HTTPS otomatis)"
docker compose pull -q
docker compose up -d
sleep 5
docker compose ps

say "7/7 Selesai. Salin 3 nilai ini ke Vercel (Settings > Environment Variables, centang Sensitive):"
# shellcheck disable=SC1091
. ./.env
echo
echo "  WAHA_URL             = https://$WAHA_DOMAIN"
echo "  WAHA_API_KEY         = $WAHA_API_KEY"
echo "  WAHA_WEBHOOK_SECRET  = $WAHA_WEBHOOK_SECRET"
echo
echo "Lihat lagi kapan saja: sudo cat $DIR/.env"
echo "Langkah berikutnya, sambungkan nomor WhatsApp: sudo bash $DIR/link.sh"
