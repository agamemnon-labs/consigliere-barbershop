#!/usr/bin/env bash
# Links (or swaps) the WhatsApp number WAHA runs on. Talks to WAHA on 127.0.0.1 only.
#
#   sudo bash /opt/consigliere-waha/link.sh                  show a QR to scan
#   sudo bash /opt/consigliere-waha/link.sh --kode 62877...   get an 8-letter code instead of a QR
#   sudo bash /opt/consigliere-waha/link.sh --ganti           log the current number out first (swap number)
#   sudo bash /opt/consigliere-waha/link.sh --status          only show the state
set -euo pipefail

DIR=/opt/consigliere-waha
API=http://127.0.0.1:3000
SESSION=default

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan pakai sudo: sudo bash $DIR/link.sh" >&2
  exit 1
fi
KEY="$(grep '^WAHA_API_KEY=' "$DIR/.env" | cut -d= -f2-)"

waha() { # method path [json]
  curl -fsS --max-time 20 -X "$1" -H "X-Api-Key: $KEY" -H "Accept: application/json" \
    ${3:+-H "Content-Type: application/json" -d "$3"} "$API$2"
}
status() { waha GET "/api/sessions/$SESSION" 2>/dev/null | jq -r '.status // "UNKNOWN"' || echo "UNKNOWN"; }
me() { waha GET "/api/sessions/$SESSION" 2>/dev/null | jq -r '.me.id // empty' | cut -d@ -f1; }

case "${1:-}" in
  --status)
    echo "Status: $(status) $(me)"
    exit 0
    ;;
  --ganti)
    echo "Mengeluarkan nomor lama dari bot..."
    waha POST "/api/sessions/$SESSION/logout" >/dev/null 2>&1 || true
    waha POST "/api/sessions/$SESSION/start" >/dev/null 2>&1 || true
    sleep 5
    ;;
esac

# Make sure the session exists and is running.
if [ "$(status)" = "UNKNOWN" ]; then
  waha POST "/api/sessions" "{\"name\":\"$SESSION\",\"start\":true}" >/dev/null 2>&1 || true
fi
if [ "$(status)" = "STOPPED" ] || [ "$(status)" = "FAILED" ]; then
  waha POST "/api/sessions/$SESSION/start" >/dev/null 2>&1 || true
fi

for _ in $(seq 1 60); do
  case "$(status)" in
    WORKING)
      echo
      echo "Tersambung. Bot jalan di nomor $(me)."
      exit 0
      ;;
    SCAN_QR_CODE)
      if [ "${1:-}" = "--kode" ] && [ -n "${2:-}" ]; then
        CODE="$(waha POST "/api/$SESSION/auth/request-code" "{\"phoneNumber\":\"${2//[^0-9]/}\"}" | jq -r '.code // empty')"
        echo
        echo "Kode: $CODE"
        echo "Di HP: WhatsApp > Perangkat tertaut > Tautkan perangkat > Tautkan dengan nomor telepon, lalu ketik kode itu."
        echo "Menunggu tersambung..."
        for _ in $(seq 1 40); do
          sleep 3
          [ "$(status)" = "WORKING" ] && echo "Tersambung. Bot jalan di nomor $(me)." && exit 0
        done
        echo "Belum tersambung. Jalankan lagi perintah ini untuk kode baru."
        exit 1
      fi
      VALUE="$(waha GET "/api/$SESSION/auth/qr?format=raw" | jq -r '.value // empty')"
      if [ -n "$VALUE" ]; then
        clear || true
        echo "Scan pakai HP: WhatsApp > Perangkat tertaut > Tautkan perangkat"
        echo "(QR berganti tiap ~20 detik, layar ini ikut diperbarui. Ctrl+C untuk berhenti.)"
        echo
        qrencode -t ANSIUTF8 -m 2 "$VALUE"
      fi
      sleep 15
      ;;
    *)
      sleep 3
      ;;
  esac
done
echo "Belum tersambung. Status: $(status). Coba jalankan lagi perintah ini."
exit 1
