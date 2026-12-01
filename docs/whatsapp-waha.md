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

- WAHA cuma mendengar di dalam server (127.0.0.1). Satu-satunya pintu dari internet adalah Caddy: HTTPS, dan hanya 6 perintah yang dipakai aplikasi. Selain itu 404.
- Dashboard dan Swagger WAHA **mati**. Tiap perintah wajib pakai API key acak 64 karakter.
- Tiap pesan dari WAHA ke situs ditandatangani (HMAC-SHA512). Situs menolak (401) yang tanda tangannya salah, sebelum isinya dibaca. Pesan yang sama tidak dijawab dua kali, pesan lebih dari 10 menit diabaikan.
- Firewall cuma buka SSH, 80 dan 443. SSH hanya pakai kunci (password dimatikan), fail2ban memblokir yang coba-coba, update keamanan jalan otomatis tiap hari.
- Kunci rahasia cuma ada di dua tempat: file `/opt/consigliere-waha/.env` (hanya root yang bisa baca) dan Vercel (ditandai Sensitive). Tidak pernah di repo, dokumen, log, atau chat.
- Folder `/opt/consigliere-waha/sessions` **adalah login WhatsApp-nya**. Jangan disalin ke mana pun.
- Admin › Chat cuma menampilkan status, tidak bisa dipakai menautkan nomor. Menautkan nomor hanya bisa dari server.

## Pasang (sekali saja, ±45 menit)

Servernya di **Azure for Students**: kredit $100, berlaku 12 bulan, **tanpa kartu kredit**.
Kalau kreditnya habis, server berhenti sendiri. Tidak ada tagihan ke kamu.
(DigitalOcean sudah keluar dari GitHub Student Pack sejak Juli 2026, jadi tidak dipakai lagi.)

### 1. Aktifkan Azure for Students

1. Buka https://azure.microsoft.com/free/students, klik **Start free** (atau **Mulai gratis**).
2. Login pakai akun Microsoft. Belum punya? Bikin baru, boleh pakai email kampus.
3. Isi data dan **email kampus** (misal `...@student.unmul.ac.id`). Buka email kampus, masukkan kode verifikasinya.
4. Verifikasi nomor HP lewat SMS. Selesai: muncul langganan **Azure for Students** dengan kredit $100.

Kalau email kampus ditolak: buka https://education.github.com/pack, cari **Microsoft Azure**, klik penawarannya. Hasilnya sama.

### 2. Bikin kunci SSH di laptop (Windows)

1. Buka **PowerShell**.
2. Ketik `ssh-keygen -t ed25519 -C "consigliere-waha"` lalu Enter. Tekan Enter terus sampai selesai (boleh isi passphrase kalau mau).
3. Ketik `Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | Set-Clipboard` lalu Enter. Kunci publiknya sekarang ada di clipboard (aman ditempel ke Azure; file yang **tanpa** `.pub` jangan pernah dibagikan).

### 3. Bikin server (virtual machine)

1. Buka https://portal.azure.com. Di kolom cari paling atas, ketik **Virtual machines**, buka.
2. Klik **Create › Virtual machine** (di beberapa tampilan: **Azure virtual machine**).
3. Tab **Basics**, isi:

   | Kolom                    | Isi                                                                                 |
   | ------------------------ | ----------------------------------------------------------------------------------- |
   | Subscription             | **Azure for Students**                                                              |
   | Resource group           | **Create new** › `consigliere` › OK                                                 |
   | Virtual machine name     | `consigliere-waha`                                                                  |
   | Region                   | **(Asia Pacific) Southeast Asia**                                                   |
   | Availability options     | **No infrastructure redundancy required**                                           |
   | Security type            | biarkan                                                                             |
   | Image                    | **Ubuntu Server 24.04 LTS - x64 Gen2**                                              |
   | Size                     | **See all sizes** › cari `B1s` › pilih **Standard_B1s** › Select                    |
   | Authentication type      | **SSH public key**                                                                  |
   | Username                 | `azureuser`                                                                         |
   | SSH public key source    | **Use existing public key**                                                         |
   | SSH public key           | tempel (Ctrl+V) kunci dari langkah 2                                                |
   | Public inbound ports     | **Allow selected ports**                                                            |
   | Select inbound ports     | centang **SSH (22)**, **HTTP (80)**, **HTTPS (443)**. Tiga ini saja                 |

   B1s (1 GB RAM) sudah cukup, skrip menambah memori cadangan sendiri. Kalau B1s tulisannya
   tidak tersedia di region itu, pilih **Standard_B2ats_v2**. Kalau region ditolak
   ("not allowed by policy"), ganti Region ke **East Asia**.

4. Peringatan kuning soal port 22 terbuka ke internet itu wajar: skrip nanti mematikan login
   password dan memblokir yang coba-coba.
5. Klik **Review + create**, lalu **Create**. Tunggu 1 sampai 2 menit sampai **Your deployment is complete**.
6. Klik **Go to resource**. Catat **Public IP address** (misal `20.195.12.34`). Ini alamat server kamu.

### 4. Masuk server dan jalankan skrip pemasang

1. Di laptop, buka **PowerShell**, ketik (ganti dengan IP kamu) lalu Enter:

   ```
   ssh azureuser@20.195.12.34
   ```

2. Pertama kali muncul pertanyaan `Are you sure you want to continue connecting`: ketik `yes`, Enter.
   Kalau tadi pakai passphrase, ketik passphrase-nya.
3. Sekarang kamu di dalam server (tulisannya `azureuser@consigliere-waha:~$`). Tempel dua baris
   ini (klik kanan untuk paste), Enter:

   ```
   curl -fsSL https://raw.githubusercontent.com/agamemnon-labs/consigliere-barbershop/29a6428193506e6c6b1bb5621e2552e09c55ffa7/deploy/waha/setup.sh -o setup.sh
   sudo bash setup.sh
   ```

4. Tunggu 3 sampai 5 menit sampai muncul **"7/7 Selesai"** dengan tiga nilai: `WAHA_URL`, `WAHA_API_KEY`, `WAHA_WEBHOOK_SECRET`. Jangan di-screenshot atau dikirim ke siapa pun.

Selanjutnya, **"masuk server"** artinya langkah 1 di atas: PowerShell › `ssh azureuser@IP-kamu`.
Keluar dari server: ketik `exit`.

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

1. Masuk server, lalu: `sudo bash /opt/consigliere-waha/link.sh`
2. QR muncul di layar PowerShell. Di HP nomor bot: **WhatsApp › titik tiga › Perangkat tertaut › Tautkan perangkat**, scan QR-nya.
3. Muncul **"Tersambung"**. Selesai.

Kalau QR susah discan (layar kekecilan, atau QR-nya pecah): `sudo bash /opt/consigliere-waha/link.sh --kode 6287712345678` (nomor bot), lalu di HP pilih **Tautkan dengan nomor telepon** dan ketik kode 8 hurufnya.

### 7. Coba

Dari nomor lain, kirim "halo" ke nomor bot. Balasan datang beberapa detik kemudian (sengaja,
biar mirip manusia). Cek Admin › Chat: status WhatsApp "Tersambung" dan percakapannya muncul.

## Ganti nomor (tidak permanen)

1. Di HP nomor lama: **Perangkat tertaut** › pilih perangkat WAHA › **Keluar**.
2. Masuk server: `sudo bash /opt/consigliere-waha/link.sh --ganti`, scan pakai HP nomor baru.
3. Vercel: ubah `WAHA_NUMBER`, hapus `WAHA_ANSWER_ONLY` kalau sudah tidak perlu, lalu Redeploy.

Nomor lama tidak tersentuh apa-apa: WhatsApp-nya tetap jalan normal di HP.

## Mematikan

- Sementara: hapus `WAHA_URL` di Vercel lalu Redeploy. Situs langsung berhenti memakai WhatsApp.
- Total: portal Azure › **Resource groups** › `consigliere` › **Delete resource group**, ketik namanya, Delete.
  Server, disk, IP dan firewall-nya ikut terhapus, kredit berhenti terpakai.

## Kalau kunci bocor

1. Masuk server: `sudo rm /opt/consigliere-waha/.env && sudo bash setup.sh` (nomor WhatsApp tetap tersambung).
2. Ganti tiga nilai di Vercel dengan yang baru, Redeploy.

## Perintah berguna (setelah masuk server)

- Status: `sudo bash /opt/consigliere-waha/link.sh --status`
- Log: `cd /opt/consigliere-waha && sudo docker compose logs --tail 50`
- Sisa kredit: portal Azure › cari **Subscriptions** › Azure for Students.
- Update WAHA: ubah tag image di `docker-compose.yml` di repo dan merge. Lalu ganti alamat `RAW` di `setup.sh` ke commit baru itu, merge lagi, dan ganti alamat `curl` di langkah 4 ke commit yang memuat `setup.sh` itu. Di server, unduh `setup.sh` dari alamat baru dan jalankan lagi. Skrip sengaja dikunci ke satu commit, bukan `main`, supaya perubahan di repo tidak otomatis ikut jalan di server sebagai root.
