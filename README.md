# BotWa — Bot WhatsApp Stiker Video & Stiker Audio

Bot WhatsApp berbasis `@whiskeysockets/baileys` dan `ffmpeg` untuk mengubah **gambar/video/GIF menjadi stiker WebP** dan **video menjadi Stiker Audio (Sound Sticker) asli WhatsApp**, dengan dukungan login **Pairing Code** maupun **QR Code**.

## Fitur Utama
- **Login Fleksibel**: Mendukung **Pairing Code** (kode 8 digit tanpa scan QR) dan **QR Code**.
- **Stiker Gambar & Video (`.s` / `.stiker`)**: Konversi gambar/video/GIF hingga durasi maksimal **10 detik** menjadi stiker WebP `512×512` lengkap dengan metadata pack & author (`node-webpmux`).
- **Stiker Audio Asli WA (`.sa` / `.stikeraudio`)**: Mengonversi video menjadi stiker animasi WebP + audio OGG Opus yang tertanam langsung di dalam `StickerMessage`.
- **Voice Note (`.tovn` / `.toaudio`)**: Ekstrak/konversi video atau audio menjadi Voice Note (OGG Opus PTT).

## Versi Android (APK)
BotWa tersedia sebagai aplikasi Android (`arm64-v8a`) untuk **hosting bot langsung di HP Android** (berjalan sebagai *Foreground Service* di latar belakang) dengan dukungan **Pairing Code** maupun **QR Code** langsung dari layar aplikasi.
- Build APK dilakukan otomatis melalui **GitHub Actions** ([android-release.yml](.github/workflows/android-release.yml)).
- File APK siap instal (`BotWa-Android-arm64.apk`) otomatis tersedia di tab **Releases** GitHub.

## Cara Menjalankan (PC / Server)
1. Install dependensi:
   ```bash
   npm install
   ```
2. Jalankan bot:
   ```bash
   npm start
   ```
3. Pilih metode login (`1` Pairing Code atau `2` QR Code).

## Lisensi
Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)** murni — lihat file [LICENSE](LICENSE).
