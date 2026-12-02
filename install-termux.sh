#!/data/data/com.termux/files/usr/bin/bash
set -e

echo "========================================"
echo "  BotWa Termux Auto Installer"
echo "  by Sunandar (GNU AGPL-3.0)"
echo "========================================"

export DEBIAN_FRONTEND=noninteractive
DPKG_OPTS='-o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold'

echo "[1/4] Memperbaiki dpkg & memperbarui paket Termux..."
dpkg --configure -a --force-confdef --force-confold || true
apt-get update -y
apt-get upgrade -y $DPKG_OPTS || {
    dpkg --configure -a --force-confdef --force-confold || true
    apt-get -f install -y $DPKG_OPTS
}

echo "[2/4] Menginstal Node.js, FFmpeg, dan Git..."
pkg install -y $DPKG_OPTS nodejs-lts ffmpeg git

INSTALL_DIR="$HOME/BotWa"

if [ -d "$INSTALL_DIR/.git" ]; then
    echo "[3/4] Memperbarui repositori BotWa di $INSTALL_DIR..."
    cd "$INSTALL_DIR"
    git pull --rebase
else
    echo "[3/4] Mengunduh kode BotWa ke $INSTALL_DIR..."
    rm -rf "$INSTALL_DIR"
    git clone https://github.com/sunandar3221/BotWa.git "$INSTALL_DIR"
    cd "$INSTALL_DIR"
fi

echo "[4/4] Menginstal dependensi Node.js (menggunakan FFmpeg Termux)..."
export npm_config_ignore_scripts=true
npm install --omit=dev --no-audit --no-fund

echo ""
echo "✅ Instalasi selesai!"
echo "🚀 Menjalankan BotWa..."
echo ""
export BOT_FFMPEG_PATH="$(command -v ffmpeg)"
if [ -e /dev/tty ]; then
    npm start < /dev/tty
else
    npm start
fi
