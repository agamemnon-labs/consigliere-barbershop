# Chatbot WhatsApp lewat WAHA

Chatbot yang sama dengan web dan Telegram, sekarang juga di WhatsApp. Jalannya lewat
[WAHA](https://waha.devlike.pro), server kecil milik kita sendiri yang "login" ke WhatsApp
seperti WhatsApp Web.

> **Demo, jalur tidak resmi.** WAHA bukan API resmi WhatsApp dan melanggar ketentuan
> WhatsApp, jadi nomornya bisa diblokir kapan saja. Pakai nomor cadangan, bukan nomor utama.
> Untuk toko sungguhan, pakai WhatsApp Cloud API resmi (sudah ada di `src/server/whatsapp.ts`,
> tinggal verifikasi bisnis di Meta).

## Yang bot lakukan

- Menjawab pertanyaan pelanggan (harga, antrean, cabang, jadwal barber, member) pakai otak yang sama dengan `/tanya` dan Telegram.
- Struk otomatis: pelanggan kirim **STRUK** (atau tekan "Kirim struk ke WhatsApp" di tiket online / kartu member). Setelah kasir tekan "Lunas", struknya masuk ke WhatsApp. Member dapat info poin. **STOP** untuk berhenti.
- Kode lupa PIN dan "giliranmu sudah dekat", tapi **hanya** ke nomor yang pernah chat ke bot duluan.
- Semua percakapan kelihatan di Admin › Chat (nomor disamarkan).

## Biar nomor tidak diblokir (sudah otomatis di kode)

- Bot **hanya membalas**, tidak pernah mengirim pesan duluan ke orang asing, tidak pernah broadcast.
- Sebelum membalas: tandai sudah dibaca, jeda sebentar, tampil "sedang mengetik…" 1,5 sampai 7 detik (acak, sesuai panjang balasan), baru kirim.
- Rem: satu chat yang kirim lebih dari 6 pesan semenit didiamkan dulu; total balasan dibatasi 60 per jam (`WAHA_REPLIES_PER_HOUR`); 40 pesan per chat per hari.
- Grup, Status, saluran dan broadcast diabaikan.
- Tips dari kamu: pasang nama "Consigliere Barbershop" dan foto profil (pakai `brand/consigliere-avatar-640.png`) di nomor bot.

## Keamanan (sudah diatur skrip)

- WAHA cuma mendengar di dalam server (127.0.0.1). Satu-satunya pintu dari internet adalah Caddy: HTTPS, dan hanya 5 perintah yang dipakai aplikasi. Selain itu 404.
- Dashboard dan Swagger WAHA **mati**. Tiap perintah wajib pakai API key acak 64 karakter.
- Tiap pesan dari WAHA ke situs ditandatangani (HMAC-SHA512). Situs menolak (401) yang tanda tangannya salah, sebelum isinya dibaca. Pesan yang sama tidak dijawab dua kali, pesan lebih dari 10 menit diabaikan.
- Firewall cuma buka SSH, 80 dan 443. SSH hanya pakai kunci (password dimatikan), fail2ban memblokir yang coba-coba, update keamanan jalan otomatis tiap hari.
- Kunci rahasia cuma ada di dua tempat: file `/opt/consigliere-waha/.env` (hanya root yang bisa baca) dan Vercel (ditandai Sensitive). Tidak pernah di repo, dokumen, log, atau chat.
- Folder `/opt/consigliere-waha/sessions` **adalah login WhatsApp-nya**. Jangan disalin ke mana pun.
- Admin › Chat cuma menampilkan status, tidak bisa dipakai menautkan nomor. Menautkan nomor hanya bisa dari server.

## Pasang (sekali saja, ±30 menit)

### 1. Klaim kredit DigitalOcean (GitHub Student Pack)

1. Buka https://education.github.com/pack, login GitHub, cari **DigitalOcean**, klik tombol penawarannya.
2. Daftar DigitalOcean lewat tombol itu (login pakai GitHub paling gampang). Kredit $200, berlaku 1 tahun.
3. Kalau diminta kartu atau PayPal, itu untuk verifikasi. Server yang kita pakai $6 per bulan, dipotong dari kredit.

### 2. Bikin kunci SSH di laptop (Windows)

1. Buka **PowerShell**.
2. Ketik `ssh-keygen -t ed25519 -C "consigliere-waha"` lalu Enter. Tekan Enter terus sampai selesai (boleh isi passphrase kalau mau).
3. Ketik `Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | Set-Clipboard` lalu Enter. Kunci publiknya sekarang ada di clipboard (aman dibagikan ke DigitalOcean; file yang **tanpa** `.pub` jangan pernah dibagikan).

### 3. Bikin server (droplet)

1. Di DigitalOcean: **Create › Droplets**.
2. Region: **Singapore**. Image: **Ubuntu 24.04 (LTS) x64**.
3. Size: **Basic › Regular › $6/mo** (1 GB RAM).
4. Authentication: **SSH Key › New SSH Key**, tempel (Ctrl+V), kasih nama, **Add SSH Key**.
5. Hostname: `consigliere-waha`. Klik **Create Droplet**, tunggu sampai jadi.

### 4. Jalankan skrip pemasang

1. Buka droplet-nya, klik **Console** (kanan atas). Terminal hitam terbuka di browser.
2. Tempel dua baris ini (klik kanan › Paste), Enter:

   ```
   curl -fsSL https://raw.githubusercontent.com/agamemnon-labs/consigliere-barbershop/053291c71365f8eb8453f692aa06f80e59013c66/deploy/waha/setup.sh -o setup.sh
   sudo bash setup.sh
   ```

3. Tunggu 3 sampai 5 menit sampai muncul **"7/7 Selesai"** dengan tiga nilai: `WAHA_URL`, `WAHA_API_KEY`, `WAHA_WEBHOOK_SECRET`. Jangan di-screenshot atau dikirim ke siapa pun.

### 5. Isi Vercel

1. Vercel › project **consigliere-barbershop** › **Settings › Environment Variables**.
2. Tambah satu per satu (Environment: Production, centang **Sensitive** untuk yang rahasia):

   | Nama                  | Isi                                                                                                                                                       |
   | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `WAHA_URL`            | dari skrip                                                                                                                                                |
   | `WAHA_API_KEY`        | dari skrip (Sensitive)                                                                                                                                    |
   | `WAHA_WEBHOOK_SECRET` | dari skrip (Sensitive)                                                                                                                                    |
   | `WAHA_NUMBER`         | nomor bot, format 62…, misal `6287712345678`                                                                                                              |
   | `WAHA_ANSWER_ONLY`    | opsional: nomor yang boleh dijawab, dipisah koma. Isi kalau nomor bot juga dipakai chat pribadi atau masih uji coba. Kosongkan supaya semua orang dijawab |

3. **Deployments** › titik tiga di deployment teratas › **Redeploy**.

### 6. Sambungkan nomor WhatsApp

Nomor bot harus aktif di aplikasi WhatsApp (atau WhatsApp Business) di sebuah HP.
HP dual SIM bisa: WhatsApp biasa untuk nomor utama, WhatsApp Business untuk nomor bot.

1. Di Console droplet: `sudo bash /opt/consigliere-waha/link.sh`
2. QR muncul di layar. Di HP nomor bot: **WhatsApp › titik tiga › Perangkat tertaut › Tautkan perangkat**, scan QR-nya.
3. Muncul **"Tersambung"**. Selesai.

Kalau QR susah discan: `sudo bash /opt/consigliere-waha/link.sh --kode 6287712345678` (nomor bot), lalu di HP pilih **Tautkan dengan nomor telepon** dan ketik kode 8 hurufnya.

### 7. Coba

Dari nomor lain, kirim "halo" ke nomor bot. Balasan datang beberapa detik kemudian (sengaja,
biar mirip manusia). Cek Admin › Chat: status WhatsApp "Tersambung" dan percakapannya muncul.

## Ganti nomor (tidak permanen)

1. Di HP nomor lama: **Perangkat tertaut** › pilih perangkat WAHA › **Keluar**.
2. Di Console droplet: `sudo bash /opt/consigliere-waha/link.sh --ganti`, scan pakai HP nomor baru.
3. Vercel: ubah `WAHA_NUMBER`, hapus `WAHA_ANSWER_ONLY` kalau sudah tidak perlu, lalu Redeploy.

Nomor lama tidak tersentuh apa-apa: WhatsApp-nya tetap jalan normal di HP.

## Mematikan

- Sementara: hapus `WAHA_URL` di Vercel lalu Redeploy. Situs langsung berhenti memakai WhatsApp.
- Total: Console droplet › `cd /opt/consigliere-waha && sudo docker compose down`, lalu hapus droplet di DigitalOcean.

## Kalau kunci bocor

1. Console droplet: `sudo rm /opt/consigliere-waha/.env && sudo bash setup.sh` (nomor WhatsApp tetap tersambung).
2. Ganti tiga nilai di Vercel dengan yang baru, Redeploy.

## Perintah berguna

- Status: `sudo bash /opt/consigliere-waha/link.sh --status`
- Log: `cd /opt/consigliere-waha && sudo docker compose logs --tail 50`
- Update WAHA: ubah tag image di `docker-compose.yml` di repo dan merge. Lalu ganti alamat `RAW` di `setup.sh` ke commit baru itu, merge lagi, dan ganti alamat `curl` di langkah 4 ke commit yang memuat `setup.sh` itu. Di server, unduh `setup.sh` dari alamat baru dan jalankan lagi. Skrip sengaja dikunci ke satu commit, bukan `main`, supaya perubahan di repo tidak otomatis ikut jalan di server sebagai root.
