# BotWa — Bot WhatsApp Stiker, Brat, & Audio

Bot WhatsApp berbasis `@whiskeysockets/baileys` dan `ffmpeg` dengan dukungan login **Pairing Code** maupun **QR Code**, berjalan lancar di **Android (Termux)** maupun **Windows (PowerShell)**.

Kode sumber ditulis dengan **TypeScript** (`src/*.ts`) dan dikompilasi ke folder `dist/`. Folder `dist/` sudah ikut disertakan di repositori sehingga bot bisa langsung dijalankan tanpa proses build.

---

## Cara Pakai di Android (Termux)

1. Instal aplikasi **Termux** dari F-Droid atau GitHub Releases (hindari versi Play Store yang usang).
2. Buka Termux, lalu jalankan perintah satu baris ini:
   ```bash
   curl -sSL https://raw.githubusercontent.com/sunandar3221/BotWa/main/install-termux.sh | bash
   ```
3. Script [install-termux.sh](install-termux.sh) otomatis:
   - Memperbarui paket Termux.
   - Menginstal `nodejs-lts`, `ffmpeg`, dan `git`.
   - Mengunduh kode `BotWa` ke `~/BotWa` dan menginstal dependensi.
   - Menjalankan bot secara otomatis.
4. Pilih metode login:
   - Ketik **`1`** untuk **Pairing Code** (masukkan nomor WA bot, mis. `6281234567890`, lalu masukkan kode 8 digit di *WhatsApp → Perangkat Tertaut → Tautkan dengan nomor telepon saja*).
   - Ketik **`2`** untuk **QR Code**.
5. Untuk menjalankan ulang bot di lain waktu:
   ```bash
   cd ~/BotWa && npm start
   ```

---

## Cara Pakai di Windows (PowerShell)

1. Buka **PowerShell**, lalu jalankan:
   ```powershell
   irm https://raw.githubusercontent.com/sunandar3221/BotWa/main/install-windows.ps1 | iex
   ```
2. Script [install-windows.ps1](install-windows.ps1) otomatis mengecek/menginstal `Git` & `Node.js LTS` via `winget`, mengunduh `BotWa` ke `$HOME\BotWa`, menginstal dependensi, dan menjalankan bot.
3. Untuk menjalankan ulang di lain waktu:
   ```powershell
   cd $HOME\BotWa
   npm start
   ```

---

## Pengembangan (TypeScript)

Butuh Node.js 18+ untuk build dari source.

```bash
npm install        # instal semua dependensi (termasuk TypeScript)
npm run build      # kompilasi src/*.ts -> dist/*.js
npm run typecheck  # cek tipe tanpa menghasilkan file
npm start          # jalankan bot dari dist/index.js
```

Saat mengubah file di `src/`, jalankan `npm run build` sebelum `npm start`.

---

## Daftar Command WhatsApp

### AI Assistant (Multi-Provider)
- `.aisetup` — Lihat status, daftar provider (`gemini`, `openai`, `groq`, `openrouter`, `deepseek`, `cloudflare`), dan cara setup API key
- `.aisetup <provider> <api_key> [model]` — Simpan & aktifkan provider AI (contoh: `.aisetup gemini AIzaSy...`)
- `.aisetup cloudflare <account_id> <api_token> [model]` — Setup Cloudflare Workers AI (atau pakai URL worker: `.aisetup cloudflare https://...workers.dev [api_key] [model]`)
- `.aisetup model <nama_model>` — Ganti model AI aktif tanpa perlu memasukkan ulang token & provider
- `.aisetup provider <nama>` — Ganti provider AI yang aktif
- `.ai <pertanyaan>` — Tanya AI (otomatis mengingat riwayat percakapan per chat, bisa reply pesan sebagai konteks)
- `.aiclear` / `.aireset` — Hapus ingatan/riwayat chat AI

### Stiker & Brat
- `.s` / `.stiker` — Gambar atau video (maks 30 detik, prioritaskan durasi) jadi stiker (`NamaPack|Author` opsional)
- `.spure` / `.stikerpure` / `.shd` — Stiker HD `512×512` pure (resolusi tidak diturunkan, durasi otomatis dipotong agar muat)
- `.sa` / `.stikeraudio` — Video jadi Stiker Audio (Sound Sticker asli WA)
- `.sapure` / `.stikeraudiopure` — Stiker Audio HD `512×512` pure (resolusi tidak diturunkan, durasi video dipotong)
- `.brat <teks>` — Stiker Brat hijau klasik
- `.bratwhite <teks>` — Stiker Brat latar putih
- `.bratanim <teks>` / `.bratvid <teks>` — Stiker Brat animasi kata-per-kata

### Konverter & Editor Media
- `.toimg` — Reply stiker ➔ gambar PNG
- `.togif` — Reply stiker animasi/video ➔ GIF
- `.tovid` / `.tomedia` — Reply stiker animasi ➔ video MP4
- `.wm <pack>|<author>` — Reply stiker ➔ ganti watermark pack
- `.flip` — Balik gambar/stiker secara horizontal
- `.flop` — Balik gambar/stiker secara vertikal
- `.rotate <90|180|270>` — Putar gambar/video/stiker
- `.grayscale` / `.bw` — Efek hitam-putih
- `.sepia` / `.mirror` / `.pixel` — Efek vintage sepia, cermin simetris, & pixelate
- `.invert` — Efek warna negatif
- `.blur` — Efek blur
- `.speed <0.5-2.0>` — Ubah kecepatan video/audio
- `.reverse` — Putar balik video/audio

### Efek Audio
- `.tovn` — Video/audio ➔ Voice Note (OGG Opus)
- `.tomp3` — Video/audio ➔ file MP3
- `.tts <teks>` — Ubah teks jadi Voice Note suara Google (otomatis membalas penelepon/video call bot)
- `.bass` — Efek Bass Boost
- `.nightcore` — Efek Nightcore
- `.robot` — Efek suara robot
- `.tupai` / `.chipmunk` — Efek suara tupai

### Fun & Utilitas
- `.quote` / `.q` — Kutipan bijak acak
- `.pantun` — Pantun acak
- `.fakta` — Fakta unik acak
- `.khodam <nama>` — Cek khodam
- `.cekjodoh <nama1>|<nama2>` — Cek kecocokan nama
- `.calc <ekspresi>` — Kalkulator cepat
- `.dadu` — Lempar dadu (1–6)
- `.koin` — Lempar koin (Angka/Gambar)
- `.pilih <opsi1>|<opsi2>` — Pilih acak dari beberapa opsi
- `.rate <sesuatu>` — Beri rating 0–100%
- `.apakah <pertanyaan>` — Jawaban kerang ajaib
- `.alay <teks>` — Ubah teks ke gaya alay
- `.balik <teks>` — Balik urutan huruf teks
- `.b64enc <teks>` / `.b64dec <teks>` — Encode/Decode Base64
- `.pass [panjang]` — Generator password acak
- `.jam` / `.waktu` — Tampilkan waktu WIB, WITA, WIT
- `.uuid` — Generate UUID v4 acak
- `.hash <teks>` — Hitung hash MD5 & SHA-256
- `.hex <teks>` / `.unhex <hex>` — Konversi teks ↔ Hexadecimal
- `.bin <teks>` / `.unbin <biner>` — Konversi teks ↔ Biner
- `.morse <teks>` — Ubah teks ke kode Morse
- `.upper <teks>` / `.lower <teks>` — Ubah huruf KAPITAL / kecil
- `.count <teks>` — Hitung jumlah karakter, kata, & baris
- `.slug <teks>` — Ubah teks ke format URL slug
- `.json <json>` — Rapikan/validasi format JSON
- `.suit <batu|gunting|kertas>` — Main suit lawan bot
- `.random [min] [max]` — Angka acak
- `.truth` / `.dare` — Pertanyaan Truth & tantangan Dare acak
- `.gombal` / `.tebaktebakan` — Gombalan & tebak-tebakan acak
- `.tagall [pesan]` — Mention semua anggota grup
- `.ping` — Cek respon & uptime bot
- `.info` — Info bot & lisensi
- `.menu` / `.help` — Tampilkan menu

---

## Lisensi
Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)** — lihat file [LICENSE](LICENSE).
