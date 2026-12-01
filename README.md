# BotWa — Bot WhatsApp Stiker Video & Stiker Audio

Bot WhatsApp berbasis `@whiskeysockets/baileys` dan `ffmpeg-static` untuk mengubah **gambar/video/GIF menjadi stiker WebP** dan **video menjadi Stiker Audio (Sound Sticker) asli WhatsApp**, dengan dukungan login **Pairing Code** maupun **QR Code**.

## Fitur Utama
- **Login Fleksibel**: Mendukung **Pairing Code** (kode 8 digit tanpa scan QR) dan **QR Code** di terminal.
- **Stiker Gambar & Video (`.s` / `.stiker`)**: Konversi gambar/video/GIF hingga durasi maksimal **10 detik** menjadi stiker WebP `512×512` lengkap dengan metadata pack & author (`node-webpmux`).
- **Stiker Audio Asli WA (`.sa` / `.stikeraudio`)**: Mengonversi video menjadi stiker animasi WebP + audio OGG Opus yang tertanam langsung di dalam `StickerMessage`.
- **Voice Note (`.tovn` / `.toaudio`)**: Ekstrak/konversi video atau audio menjadi Voice Note (OGG Opus PTT).

## Cara Menjalankan
1. Install dependensi:
   ```bash
   npm install
   ```
2. Jalankan bot:
   ```bash
   npm start
   ```
3. Pilih metode login:
   - `1` untuk **Pairing Code** (masukkan nomor WhatsApp bot, misal `6281234567890`).
   - `2` untuk **QR Code** (scan QR yang muncul di terminal).

## Lisensi
Proyek ini dilisensikan di bawah **Sunandar Strict Open License (SSOL v1.1)** — lihat file [LICENSE](LICENSE).
- Berbasis fondasi copyleft ketat **AGPL-3.0**.
- **API Publik diperbolehkan**; yang wajib dibuka source code-nya adalah **Bot / Bot API Service** yang menjalankan atau membungkus Program ini.
- **Kompatibel** untuk digabungkan dengan proyek berlisensi AGPL-3.0, GPL-3.0, MIT, Apache-2.0, BSD, dan ISC.
- **Anti penghapusan kredit**: wajib menjaga kredit penulis asli (**Sunandar**).
- **Pemulihan hak kapanpun**: jika pernah melanggar lalu memperbaiki dan mematuhi seluruh isi lisensi, hak penggunaan otomatis pulih kembali.
