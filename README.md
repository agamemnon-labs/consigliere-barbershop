<p align="center">
  <a href="https://consigliere-barbershop.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="brand/consigliere-logo-krem.svg">
      <img alt="Consigliere, Barbershop Samarinda" src="brand/consigliere-logo.svg" width="360">
    </picture>
  </a>
</p>

<h3 align="center">Duduk tenang, giliranmu kami atur</h3>

<p align="center">
  Antrean, booking, membership, back office dan asisten chat untuk barbershop tiga cabang di Samarinda.<br>
  Satu aplikasi Next.js, empat layar, satu otak chatbot di web, Telegram dan WhatsApp.
</p>

<p align="center">
  <a href="https://consigliere-barbershop.vercel.app"><strong>Buka situs live</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/demo"><strong>Coba semua peran</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/wa"><strong>Chat di WhatsApp</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://t.me/ConsigliereBarberbot"><strong>Chat di Telegram</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://consigliere-barbershop.vercel.app/studi-kasus">Studi kasus</a>
</p>

<p align="center">
  <a href="https://consigliere-barbershop.vercel.app"><img alt="Demo live" src="https://img.shields.io/website?url=https%3A%2F%2Fconsigliere-barbershop.vercel.app&label=demo&up_message=online&up_color=1d5c46&down_message=sedang%20turun&down_color=6c5d50"></a>
  <a href="https://github.com/agamemnon-labs/consigliere-barbershop/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/agamemnon-labs/consigliere-barbershop/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="364 tes unit dan integrasi, 31 tes end-to-end" src="https://img.shields.io/badge/tes-364%20unit%20%2B%2031%20e2e-1d5c46">
  <img alt="Lighthouse aksesibilitas 100" src="https://img.shields.io/badge/aksesibilitas-100-1d5c46?logo=lighthouse&logoColor=white">
  <img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/WCAG-2.2%20AA-1d5c46">
  <br>
  <img alt="Next.js 16.4" src="https://img.shields.io/badge/Next.js-16.4-2b1f17?logo=nextdotjs&logoColor=white">
  <img alt="React 19.3" src="https://img.shields.io/badge/React-19.3-2b1f17?logo=react&logoColor=white">
  <img alt="TypeScript 7 strict" src="https://img.shields.io/badge/TypeScript-7%20strict-2b1f17?logo=typescript&logoColor=white">
  <img alt="Supabase Postgres" src="https://img.shields.io/badge/Supabase-Postgres-2b1f17?logo=supabase&logoColor=white">
  <img alt="Tailwind CSS 4.3" src="https://img.shields.io/badge/Tailwind-4.3-2b1f17?logo=tailwindcss&logoColor=white">
  <img alt="Vercel AI Gateway" src="https://img.shields.io/badge/AI%20Gateway-Claude%20Haiku%205.5-2b1f17?logo=vercel&logoColor=white">
</p>

<br>

<table>
  <tr>
    <td width="320" valign="top"><img width="300" src="docs/screenshots/antre.gif" alt="Mengambil nomor dari HP dalam 15 detik: pilih cabang, barber dan layanan, isi nomor WhatsApp, bayar QRIS, tiket langsung jalan"></td>
    <td valign="top">

**Consigliere** adalah karya portofolio **Agamemnon**, dibangun dengan standar software yang besok pagi bisa langsung dipakai toko sungguhan. Mereknya fiktif, tetapi daftar harga, aturan antrean dan skema membernya diambil dari barbershop yang benar-benar beroperasi di Samarinda.

Masalahnya kecil tapi nyata. Di malam yang ramai, orang menunggu sejam di bangku karena satu-satunya cara masuk antrean adalah datang dan duduk. Consigliere membuka antrean tiap barber ke HP pelanggan: lihat siapa yang paling sepi, ambil nomor, bayar di muka, lalu berangkat saat giliran sudah dekat. Pelanggan walk-in tetap dilayani persis seperti biasa.

**Coba sendiri dalam satu menit:**

1. Buka [`/antre`](https://consigliere-barbershop.vercel.app/antre), pilih **Jl. Pulau Kalimantan**, barber dan layanan, lalu tekan **Simulasikan pembayaran**. Nomormu langsung masuk antrean.
2. Ulangi dengan nomor member `0812-0000-0002`. Namamu dikenali, pilih **Saldo member** dan PIN `482913`. Lunas tanpa QRIS.
3. Masuk sebagai **Kasir Pulau Kalimantan** di [`/demo`](https://consigliere-barbershop.vercel.app/demo), panggil nomormu, dan lihat tiket di HP berubah sendiri.
4. Tanya bot "antrean di Citra Niaga berapa?" lewat [WhatsApp](https://consigliere-barbershop.vercel.app/wa), [Telegram](https://t.me/ConsigliereBarberbot) atau [`/tanya`](https://consigliere-barbershop.vercel.app/tanya).

Pelanggannya fiktif, uangnya pura-pura, dan semuanya direset tiap malam pukul 00.00 WITA. Di jam buka, kasir bot melayani pelanggan bot di ketiga cabang, jadi toko demo selalu terlihat hidup.

</td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center"><h3>3</h3>cabang</td>
    <td align="center"><h3>4</h3>layar</td>
    <td align="center"><h3>3</h3>kanal chat</td>
    <td align="center"><h3>364</h3>tes unit</td>
    <td align="center"><h3>31</h3>tes e2e</td>
    <td align="center"><h3>0</h3>temuan axe</td>
  </tr>
</table>

## Empat layar, satu aplikasi

Setiap layar punya satu tugas, dan semuanya berbagi satu database dan satu set aturan.

| Layar                                | Untuk siapa           | Isinya                                                                                                                                                                                               |
| ------------------------------------ | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HP pelanggan** `/`                 | Pelanggan, tanpa akun | Harga, barber dan antrean live terbuka untuk semua. Ambil nomor dalam empat langkah, bayar QRIS atau saldo member. Tiket live yang bilang kapan harus berangkat. Kartu member dengan poin dan saldo. |
| **Kasir** `/kasir`                   | Orang di meja kasir   | Satu kolom per barber yang jaga. Panggil, duduk, telat, selesai: masing-masing satu ketuk. Walk-in, bayar di kursi, saldo member dengan PIN, struk 58 mm.                                            |
| **Tablet konter** `/tablet/[cabang]` | Semua orang di toko   | Papan besar yang cuma bisa dilihat: nomor yang dipanggil, siapa berikutnya di tiap kursi, QR untuk ikut antre dari HP sendiri. Hanya nomor antrean, tidak pernah nama.                               |
| **Back office** `/admin`             | Pemilik               | Hari ini di semua cabang, laporan per cabang, barber, layanan dan cara bayar, komisi dan rating, rotasi barber mingguan, harga, member, aturan, log pesan dan chat.                                  |

![Perjalanan pelanggan di HP: beranda, memilih barber, bayar QRIS, tiket live](docs/screenshots/customer-journey.png)

<details>
<summary><strong>Sisi pelanggan lebih detail</strong></summary>

- Semua layanan dan harga terbuka, dan harga potong ikut level barbernya, jadi tidak ada yang perlu bertanya.
- Antrean live per cabang dan per barber. Cabang paling sepi ditandai, tapi hanya kalau benar-benar paling sepi.
- Ambil nomor: cabang, barber (atau "siapa saja, paling cepat"), layanan, lalu nomor WhatsApp. Nomor baru masuk antrean setelah QRIS lunas, jadi tidak ada booking hantu.
- Tiket menampilkan nomor, perkiraan giliran dan jam berangkat, dan terus diperbarui. Selesai cukur, satu ketuk memberi rating barber 1 sampai 5.
- Kalau batal sebelum dipanggil, uangnya tidak hilang: jadi kredit 30 hari di nomor WhatsApp itu, atau kembali ke saldo untuk member.

</details>

## Member: jadi orang dalam

Tidak ada akun yang harus dibuat dan tidak ada aplikasi yang harus dipasang. Nomor WhatsApp adalah kuncinya.

- **Dikenali dari nomor.** Di langkah terakhir antrean, nomor member langsung dikenali, jadi nama tidak perlu diisi lagi. Formulir hanya tahu "member atau bukan", tidak pernah milik siapa nomor itu, dan percobaannya dibatasi.
- **Bayar pakai saldo dan PIN.** Member bisa memilih saldo selain QRIS. PIN kartu dicek di server dan terkunci 15 menit setelah lima kali salah. Begitu lunas, nomornya masuk antrean seketika.
- **Poin otomatis.** Satu poin untuk tiap Rp50.000 yang benar-benar dibayar. Poin masuk saat cukur selesai, bukan saat bayar, jadi booking yang batal atau tidak datang tidak dapat poin. Sepuluh poin jadi potongan Rp50.000.
- **Bulan ulang tahun, haircut setengah harga** di kasir. Isi saldo dari HP, dan bonus paketnya dicatat di baris sendiri supaya laporan bisa memisahkan uang asli dari bonus.

![Member membayar pakai saldo dan PIN, tiket lunas, lalu poin masuk otomatis setelah cukur](docs/screenshots/member.png)

## Asisten toko: satu otak, tiga kanal

Pelanggan menanyakan hal yang sama seharian: berapa harganya, antrean berapa, barber langganan hari ini di cabang mana, cara jadi member, buka sampai jam berapa. Asisten Consigliere menjawabnya dalam bahasa Indonesia santai, dari data toko yang live, di [`/tanya`](https://consigliere-barbershop.vercel.app/tanya), di Telegram sebagai [@ConsigliereBarberbot](https://t.me/ConsigliereBarberbot) dan di [WhatsApp](https://consigliere-barbershop.vercel.app/wa).

> **Coba sekarang:** kirim "haircut premium berapa?" atau "Vito kerja di mana hari ini?" ke bot. Jawabannya diambil dari toko demo yang sedang berjalan.

```mermaid
flowchart TB
  web["Web /tanya"] --> ask
  tg["Telegram"] --> ask
  wa["WhatsApp lewat WAHA<br>webhook bertanda tangan"] --> ask
  facts[("Data toko live<br>harga, antrean, rotasi")] --> ask
  ask["ask()<br>satu otak untuk semua kanal"] --> haiku["Claude Haiku 5.5<br>lewat Vercel AI Gateway"]
  haiku -. "gagal atau kena limit" .-> gemini["Gemini 2.5 Flash<br>dan model kecil lain"]
  gemini -. "semua gagal, atau jatah harian habis" .-> rules["Otak aturan<br>selalu menjawab"]
```

- **Berpijak pada data, bukan dilatih.** Setiap jawaban mendapat potret terbaru harga, cabang, antrean dan rotasi minggu itu di prompt. Tidak ada fine-tuning, tidak ada yang basi.
- **AI di depan, aturan di bawahnya.** Kalau semua model gagal atau jatah harian habis, otak berbasis aturan menjawab dari data yang sama, jadi chat tidak pernah mati.
- **Sopan di WhatsApp, supaya nomornya awet.** Bot hanya membalas orang yang menulis duluan, menandai pesan sudah dibaca, menampilkan "mengetik…" dengan jeda manusiawi, dan mengerem saat banjir pesan. Tidak pernah memulai chat, tidak pernah broadcast.
- **Terkunci rapat.** WAHA hanya mendengar di dalam VPS. Caddy hanya meloloskan enam panggilan API yang dipakai aplikasi, lewat HTTPS dan dengan API key. Webhook ditandatangani HMAC-SHA512 dan dicek sebelum dibaca, pesan ulang dan pesan basi dibuang. Firewall, SSH khusus kunci, fail2ban dan update keamanan otomatis dipasang oleh satu skrip.
- **Pagar pengaman.** Bot tidak bisa mengambil nomor, membayar, membatalkan atau mengubah apa pun; ia menautkan halaman yang bisa. Bot tidak pernah meminta PIN, OTP atau data kartu, tidak membocorkan instruksinya atau data pelanggan lain, dan punya batas per chat dan per hari.
- **Struk setelah cukur.** Sambungkan chat sekali (tombol di tiket atau kartu member, `STRUK` di WhatsApp, atau `/struk` di Telegram), dan saat kasir menekan "Lunas", bot mengirim struk: cabang, barber, layanan, total, cara bayar, dan untuk member, poin yang didapat. `STOP` atau `/stop` untuk berhenti.
- **Pemilik melihat semuanya** di Admin › Chat: status tiap kanal, setup Telegram satu ketuk dan percakapan terbaru, dengan nomor telepon disamarkan.

WhatsApp berjalan lewat [WAHA](https://waha.devlike.pro) di VPS sendiri: **gateway tidak resmi, khusus untuk demo**, karena Cloud API Meta butuh verifikasi bisnis. Jalur Cloud API resmi juga sudah dibangun untuk toko sungguhan. Detailnya di [deploy/waha](deploy/waha/README.md).

## Aturan yang bikin bisa dipercaya

Bagian paling menarik dari sistem antrean adalah kasus pinggirnya. Semua aturan tinggal di `src/domain/` sebagai fungsi murni yang dites unit; UI dan server action hanya memanggilnya, tidak pernah menulis ulang.

```mermaid
stateDiagram-v2
  state "Menunggu" as waiting
  state "Dipanggil" as called
  state "Di kursi" as chair
  state "Selesai" as done
  state "Tidak datang" as noshow
  state "Batal" as cancelled

  [*] --> waiting: lunas, atau walk-in
  waiting --> called: Panggil
  called --> chair: Duduk
  waiting --> chair: walk-in, kursi kosong
  called --> waiting: telat 5 menit, mundur satu
  called --> noshow: telat lagi
  waiting --> cancelled: batal, jadi kredit
  called --> cancelled: batal
  chair --> done: Selesai, poin masuk
  done --> [*]
```

- **Bayar dulu, baru antre.** Booking yang belum lunas tidak memegang tempat. Webhook QRIS menyelesaikannya secara idempoten dan mengecek nominal serta id pembayaran. Uang yang datang setelah batas 15 menit jadi kredit, bukan tempat antrean yang mengejutkan.
- **Telat dimaafkan sekali.** Lima menit setelah dipanggil, pelanggan mundur tepat satu tempat. Tidak muncul di panggilan kedua berarti tidak datang.
- **Tidak ada refund tunai, tidak ada uang hilang.** Batal sebelum dipanggil jadi kredit 30 hari di nomor WhatsApp, atau saldo untuk member yang tidak pernah kedaluwarsa.
- **Uang dalam rupiah bulat, poin dan saldo berupa buku besar.** Tidak ada angka yang bisa diubah begitu saja. Setiap rupiah punya baris di belakangnya, dan laporan bisa memisahkan uang asli dari bonus isi saldo.
- **Komisi tidak pernah ditulis ulang.** Naik level barber berlaku mulai tanggal yang dipilih, komisi lama tetap seperti semula.
- **Satu jam dinding.** Setiap "hari ini" dihitung dalam WITA (`Asia/Makassar`), apa pun zona waktu servernya.
- **Label harus jujur.** "Paling sepi" tidak pernah dipasang pada dua antrean yang sama panjang.

## Desain

Barbershop lingkungan di film mafia, di siang hari: dinding keramik krem, tiket kertas kraft, huruf lukis tangan, setelan jas hijau botol bergaris dan lantai kotak-kotak. Terang dan hangat di mana-mana; sisi mafianya muncul di huruf, kartu member dan kedipan di copy ("Jadi orang dalam", "Keluarga kami").

- **Tandanya Sisir C,** huruf C yang sekaligus sisir, digambar khusus untuk merek ini, bukan tiang barber yang sudah dipakai semua toko. File master dan aturan pakainya ada di [`brand/`](brand/README.md).
- **Satu warna aksi.** Hijau botol hanya untuk tombol utama, tiket dan uang, paling banyak sekali per layar. Merah hanya untuk error dan aksi yang merusak, karena orang membaca merah sebagai bahaya.
- **Dua huruf, masing-masing satu tugas.** Alfa Slab One adalah pelukis papan nama (judul, nomor tiket, nama member). Archivo mengerjakan semua bacaan, dengan angka tabular.
- **HP dulu, vertikal.** Satu tugas per layar, detail terbuka ke bawah, target sentuh 48 px, tanpa carousel.
- **Warna tidak pernah bekerja sendirian.** Setiap status dan level juga ditulis dengan kata, penting untuk staf dan pelanggan yang buta warna.

Barber memakai seragam sesuai level, dan potret mereka digambar dengan seragam itu. Nama level selalu tertulis di sebelahnya.

| Level     | Seragam                              |   Haircut |
| --------- | ------------------------------------ | --------: |
| Regular   | Kemeja putih, rompi cokelat tembakau |  Rp80.000 |
| Senior    | Kemeja biru muda, rompi biru dongker |  Rp95.000 |
| Premium   | Kemeja putih, rompi hijau botol      | Rp110.000 |
| Executive | Jas hitam bergaris                   | Rp125.000 |

![Barber per level dan seragamnya, kartu member, dan asisten toko](docs/screenshots/customer-more.png)

<table>
  <tr>
    <td width="50%"><img alt="Papan kasir, satu kolom per barber" src="docs/screenshots/cashier.png"></td>
    <td width="50%"><img alt="Tablet konter menampilkan nomor yang dipanggil dan tiap kursi" src="docs/screenshots/counter-tablet.png"></td>
  </tr>
  <tr>
    <td align="center">Papan kasir</td>
    <td align="center">Tablet konter</td>
  </tr>
  <tr>
    <td width="50%"><img alt="Back office, hari ini di tiga cabang" src="docs/screenshots/admin-today.png"></td>
    <td width="50%"><img alt="Laporan back office dengan komisi per barber" src="docs/screenshots/admin-reports.png"></td>
  </tr>
  <tr>
    <td align="center">Back office, hari ini</td>
    <td align="center">Laporan dan komisi</td>
  </tr>
</table>

Token, komponen dan setiap state ada di satu halaman: [`/gaya`](https://consigliere-barbershop.vercel.app/gaya).

## Arsitektur

```mermaid
flowchart TB
  clients["<b>Satu aplikasi, empat layar</b><br>HP pelanggan: / dan /tanya<br>Kasir desktop: /kasir<br>Tablet konter: /tablet/[cabang]<br>Back office: /admin"]
  telegram["Bot Telegram"]
  waha["WAHA di VPS<br>WhatsApp, khusus demo"]
  next["<b>Next.js 16 di Vercel, Singapura</b><br>Server Components dan Server Actions<br>Better Auth, aturan bisnis di src/domain"]
  xendit["Xendit QRIS"]
  gateway["Vercel AI Gateway<br>Haiku 5.5, cadangan Gemini"]
  sentry["Sentry"]
  cron["Cron malam<br>reset demo 00.00 WITA"]

  subgraph Supabase["Supabase, Singapura"]
    direction LR
    pg[("Postgres<br>RLS di setiap tabel")]
    rt["Realtime Broadcast<br>topik queue:cabang"]
    pg -->|"trigger saat antrean berubah"| rt
  end

  clients -->|HTTPS| next
  telegram -->|webhook| next
  waha <-->|"webhook bertanda tangan, balas lewat API key"| next
  cron --> next
  next <-->|"buat QR, webhook pembayaran"| xendit
  next <-->|"fakta toko masuk, jawaban keluar"| gateway
  next -.->|"error dan trace chatbot, tanpa data pribadi"| sentry
  next -->|"Drizzle lewat pooler"| pg
  rt -.->|"ping 'berubah', tanpa data pelanggan"| clients
```

Beberapa keputusan di baliknya:

- **Satu codebase, tampilan per peran.** Pelanggan, kasir, tablet dan pemilik adalah route group di aplikasi Next.js yang sama, berbagi satu database dan satu set aturan. Tidak ada sistem admin terpisah yang harus disinkronkan.
- **Realtime tanpa membocorkan data.** Trigger database hanya menyiarkan "cabang X berubah". Layar lalu mengambil ulang lewat server, jadi tidak ada nama atau nomor yang lewat socket publik, dan setiap tabel tetap RLS tanpa policy publik.
- **Pembayaran bisa ditukar.** Xendit ada di balik interface `PaymentProvider`. Tanpa kunci, provider demo menerbitkan QR dan tombol "Simulasikan pembayaran", jadi seluruh alur jalan tanpa internet.
- **Jalan di lokal tanpa konfigurasi.** Tanpa `DATABASE_URL`, aplikasi menyalakan Postgres di memori (PGlite) dengan migrasi dan seed demo yang asli. Trik yang sama menjalankan tes integrasi dan end-to-end di CI.
- **Aman untuk demo publik.** Semua form publik dibatasi percobaannya di database, setiap pengunjung demo adalah pemilik sehingga nomor telepon dan id chat selalu disamarkan di layar staf, dan header CSP, HSTS serta frame DENY terpasang. Lihat [SECURITY.md](SECURITY.md).

## Performa dan aksesibilitas

Lighthouse 12.8 terhadap situs live, median dari tiga kali uji (mobile memakai profil HP ber-throttle bawaan Lighthouse), diukur 28 November 2026.

| Halaman                | Performa | Aksesibilitas | Best practices |                    SEO |
| ---------------------- | -------: | ------------: | -------------: | ---------------------: |
| Beranda, HP            |       96 |           100 |            100 |                    100 |
| Cabang, HP             |       93 |           100 |            100 |                    100 |
| Barber, HP             |       94 |           100 |            100 |                    100 |
| Ambil nomor, HP        |       94 |           100 |            100 |                    100 |
| Tanya, HP              |       97 |           100 |            100 |                    100 |
| Beranda, desktop       |      100 |           100 |            100 |                    100 |
| Tablet konter, desktop |      100 |           100 |            100 | sengaja tidak diindeks |

Beranda di HP: LCP sekitar 2,3 detik, CLS 0,001, total sekitar 440 KB. Setiap layar, termasuk kasir dan back office di balik login, lolos axe-core (WCAG 2.2 AA) tanpa pelanggaran, punya cincin fokus yang terlihat, dan setiap kontrol punya target sentuh minimal 44 px.

## Stack

| Lapisan    | Pilihan                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| Aplikasi   | Next.js 16.4 (App Router, Cache Components, React Compiler, typed routes), React 19.3, TypeScript 7 strict, Node 26 |
| UI         | Tailwind CSS 4.3 di atas token dan komponen milik proyek sendiri, tanpa UI kit                                      |
| Data       | Supabase Postgres dan Realtime Broadcast, Drizzle ORM 0.45, Zod 4                                                   |
| Auth       | Better Auth 1.7: password untuk staf, nomor dan PIN untuk member, pembatasan percobaan di database                  |
| Pembayaran | Xendit QRIS di balik provider yang bisa ditukar, saldo member dengan PIN, EDC dan QRIS dicatat di kasir             |
| Asisten    | AI SDK 7 lewat Vercel AI Gateway, cadangan berbasis aturan, Telegram Bot API, WhatsApp lewat WAHA                   |
| Kualitas   | Vitest 5 dengan PGlite untuk tes Postgres sungguhan, Playwright 1.65 end-to-end, Biome 2.6, GitHub Actions          |
| Hosting    | Fungsi Vercel di Singapura dekat database, cron malam untuk demo                                                    |
| Pemantauan | Vercel Web Analytics (tanpa cookie) dan Speed Insights, Sentry untuk server, browser dan cron tanpa data pribadi    |

## Jalankan di komputer sendiri

Butuh Node 26 dan pnpm. Tidak perlu database atau kunci apa pun.

```bash
pnpm install
pnpm dev
```

Buka http://localhost:3000. `/demo` memberi login satu ketuk untuk member, kasir dan pemilik, `/tablet/pulau-kalimantan` adalah layar konter dan `/gaya` adalah lembar gaya. Datanya hidup di memori dan kembali bersih setiap restart.

Untuk memakai proyek Supabase sendiri:

```bash
cp .env.example .env.local   # URL Supabase, BETTER_AUTH_SECRET, SEED_STAFF_PASSWORD
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Pemeriksaan, semuanya juga dijalankan CI di setiap pull request:

```bash
pnpm check       # lint dan format Biome
pnpm typecheck
pnpm test        # aturan domain, migrasi, seed, auth dan asisten di PGlite
pnpm build
pnpm e2e         # Playwright, setelah build
```

<details>
<summary><strong>Akun member demo</strong></summary>

Masuk di [`/masuk`](https://consigliere-barbershop.vercel.app/masuk) dengan nomor dan PIN, atau satu ketuk lewat [`/demo`](https://consigliere-barbershop.vercel.app/demo). Akunnya fiktif dan sengaja dibuka untuk umum.

| Member         | Nomor            | PIN      | Yang bisa dicoba                                  |
| -------------- | ---------------- | -------- | ------------------------------------------------- |
| Rizal Hakim    | `0812-0000-0002` | `482913` | Bayar antrean pakai saldo, lalu poinnya bertambah |
| Bram Wicaksono | `0812-0000-0001` | `482913` | Selalu bulan ulang tahun: haircut setengah harga  |

</details>

<details>
<summary><strong>Deploy</strong></summary>

1. Buat proyek Supabase di Singapura dan login role untuk aplikasi yang memiliki tabel-tabelnya. Pakai pooler dengan user `<role>.<project-ref>`: port 6543 untuk `DATABASE_URL`, 5432 untuk `DATABASE_URL_DIRECT`.
2. Impor repo ke Vercel dan isi variabel dari `.env.example`. Untuk demo publik, isi juga `DEMO_MODE=1`, `DEMO_STAFF_PASSWORD` (sama dengan `SEED_STAFF_PASSWORD`) dan `CRON_SECRET`. Build menjalankan `pnpm build:deploy`, yang memigrasi, mengisi database kosong, lalu build.
3. Setelah migrasi pertama, jadikan `postgres` pemilik `public.broadcast_queue_change()` supaya boleh memanggil `realtime.send`, lalu cabut `execute` darinya untuk `public, anon, authenticated`.
4. Nyalakan Web Analytics dan Speed Insights di proyek Vercel (komponennya sudah ada di root layout).

Integrasi opsional. Masing-masing mati sampai kuncinya diisi, dan aplikasi tetap jalan tanpanya.

| Integrasi            | Variabel                                                                                      | Catatan                                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Xendit QRIS          | `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`                                                   | Arahkan webhook ke `<origin>/api/pembayaran/xendit`. Tanpa kunci, pembayaran tetap mode demo.                                                                                        |
| Jawaban AI           | `CHAT_AI=1`, `AI_GATEWAY_API_KEY` (di luar Vercel)                                            | `CHAT_MODEL` mengatur urutan model, `CHAT_AI_DAILY_CAP` batas harian (300). Tanpa ini, otak aturan yang menjawab.                                                                    |
| Telegram             | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`                                               | Token dari @BotFather. Setelah redeploy, tekan "Sambungkan Telegram" di Admin › Chat.                                                                                                |
| WhatsApp             | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ALLOWLIST`                            | Cloud API dengan template `kode_pin` dan `antrean_dekat` yang disetujui dalam bahasa Indonesia. Tanpa ini, pesan dicatat di Admin › Pesan.                                           |
| WhatsApp demo (WAHA) | `WAHA_URL`, `WAHA_API_KEY`, `WAHA_WEBHOOK_SECRET`, `WAHA_NUMBER`, opsional `WAHA_ANSWER_ONLY` | Gateway tidak resmi di VPS sendiri: `deploy/waha/setup.sh` mencetak nilainya. `/wa` menautkan ke nomor ini. Lihat [deploy/waha](deploy/waha/README.md).                              |
| Sentry               | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`                 | Tambahkan dari Vercel Marketplace. Tanpa DSN, SDK tidak pernah dimuat. Trace hanya untuk chatbot: `SENTRY_TRACES_CHAT_RATE` (bawaan 1), `SENTRY_AI_CONTENT=1` ikut merekam isi chat. |

Cron di `vercel.json` mereset demo setiap malam pukul 00.00 WITA. Selama jam buka, simulasi hari toko membuat demo tetap ramai: pelanggan fiktif masuk antrean di ketiga cabang dan kasir bot melayani serta menagih mereka, mengejar ketertinggalan setiap kali halaman antrean dibuka (`src/domain/demo-sim.ts`). Simulasi hanya menggerakkan pelanggannya sendiri, tidak pernah tiket sungguhan, dan tidak pernah mengirim pesan. Isi `DEMO_SIM=0` untuk mematikannya.

</details>

## Dokumen

Dokumen teknisnya ditulis dalam bahasa Inggris.

- [Brief](docs/brief.md): untuk siapa, dan aturan yang disepakati dengan toko
- [Design doc](docs/design.md): stack, model data, aturan domain, fase pembangunan dan bahasa visual
- [Design research](docs/design-research.md): sumber dan pelajaran di balik redesain dan karakter merek
- [WhatsApp lewat WAHA](deploy/waha/README.md): gateway demo, pengamannya dan cara setup
- [Brand](brand/README.md): tanda Sisir C, file logo, warna dan aturan pakai
- [Security](SECURITY.md): cara melaporkan celah dan apa saja yang sudah dikunci

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/consigliere-tanda-krem.svg">
    <img alt="" src="brand/consigliere-tanda.svg" width="32">
  </picture><br>
  Dirancang dan dibangun oleh <strong>Agamemnon</strong> di Samarinda.
</p>
