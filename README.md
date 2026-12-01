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
Proyek ini dilisensikan di bawah **Sunandar Strict Open License (SSOL v1.0)** — lihat file [LICENSE](LICENSE).
- Berbasis fondasi copyleft ketat **AGPL-3.0**.
- Menutup celah pemisahan layanan via API/microservice/wrapper (wajib membuka seluruh source code sistem gabungan jika dijalankan sebagai layanan jaringan/API).
- Melarang keras penghapusan, penyembunyian, atau pengubahan kredit penulis asli (**Sunandar**).
