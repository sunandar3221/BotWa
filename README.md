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
Proyek ini dilisensikan di bawah **Sunandar Strict Open License (SSOL v1.2)** — lihat file lengkap [LICENSE](LICENSE).
- **Fondasi Copyleft Ketat (AGPL-3.0)**: Semua modifikasi dan layanan backend/bot wajib tetap open-source di bawah SSOL v1.2.
- **Batas Tegas API Publik vs Bot API (Pasal 1.4, 1.5, & 3)**:
  - Menjalankan Program ini sebagai **Bot API Service** (termasuk memisahkannya ke container Docker, microservice, webhook, atau HTTP/IPC lokal yang dipanggil backend lain) **wajib membuka seluruh source code** sistem backend/wrapper-nya di bawah SSOL v1.2.
  - **Independent External Client** (aplikasi klien terpisah/frontend/pihak ketiga yang hanya memanggil endpoint API publik yang server Bot API-nya sudah open-source) diperbolehkan tanpa harus ikut berlisensi SSOL.
- **Kompatibilitas Satu Arah (Pasal 5)**: Library berlisensi MIT, ISC, BSD, Apache-2.0, GPL-3.0, atau AGPL-3.0 boleh dipakai *di dalam* proyek ini, tetapi kode proyek ini **tidak boleh** dimasukkan ke proyek closed-source atau proyek MIT/BSD/Apache tanpa mengikuti SSOL v1.2.
- **Kredit Wajib Jelas (Pasal 4)**: Nama **Sunandar** wajib tetap ada di header source code, `LICENSE`, `package.json`, `README.md`, output `.menu`/`.help` bot, dan halaman info layanan API.
- **Pemulihan Hak Kapanpun (Pasal 6)**: Pelanggar yang memperbaiki kesalahannya dan kembali patuh 100% terhadap lisensi akan mendapatkan haknya kembali secara otomatis, kapanpun.
