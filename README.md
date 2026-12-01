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

## Versi Android (APK)
BotWa juga tersedia sebagai aplikasi Android (`arm64-v8a`) untuk **hosting bot langsung di HP Android** (berjalan sebagai *Foreground Service* di latar belakang) dengan dukungan **Pairing Code** maupun **QR Code** langsung dari layar aplikasi.
- Build APK dilakukan otomatis melalui **GitHub Actions** ([android-release.yml](.github/workflows/android-release.yml)).
- File APK siap instal (`BotWa-Android-arm64.apk`) otomatis tersedia di tab **Releases** GitHub.

## Lisensi
Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0) with Sunandar Additional Terms (Section 7)** — lihat file lengkap [LICENSE](LICENSE).
- **Fondasi Resmi AGPL-3.0**: Semua modifikasi dan layanan backend/bot wajib tetap open-source di bawah lisensi yang sama.
- **Batas Tegas API Publik vs Bot API (Additional Term 1)**:
  - Menjalankan Program ini sebagai **Bot API Service** (termasuk memisahkannya ke container Docker, microservice, webhook, atau HTTP/IPC lokal yang dipanggil backend lain) **wajib membuka seluruh source code** sistem backend/wrapper-nya di bawah AGPL-3.0 + Additional Terms ini.
  - **Independent External Client** (aplikasi klien terpisah/frontend/pihak ketiga yang hanya memanggil endpoint API publik yang server Bot API-nya sudah open-source) diperbolehkan tanpa harus ikut berlisensi AGPL-3.0.
- **Kompatibilitas Satu Arah (Additional Term 3)**: Library berlisensi MIT, ISC, BSD, Apache-2.0, GPL-3.0, atau AGPL-3.0 boleh dipakai *di dalam* proyek ini, tetapi kode proyek ini **tidak boleh** dimasukkan ke proyek closed-source atau proyek MIT/BSD/Apache tanpa mengikuti AGPL-3.0 + Additional Terms ini.
- **Kredit Wajib Jelas (Additional Term 2)**: Nama **Sunandar** wajib tetap ada di header source code, `LICENSE`, `package.json`, `README.md`, output `.menu`/`.help` bot, footer aplikasi Android, dan halaman info layanan API.
- **Pemulihan Hak Kapanpun (Additional Term 4)**: Pelanggar yang memperbaiki kesalahannya dan kembali patuh 100% terhadap lisensi akan mendapatkan haknya kembali secara otomatis, kapanpun.
