# BotWa Windows PowerShell Auto Installer
# by Sunandar (GNU AGPL-3.0)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Green
Write-Host "  BotWa PowerShell Auto Installer" -ForegroundColor Green
Write-Host "  by Sunandar (GNU AGPL-3.0)" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

function Ensure-Command($cmd, $wingetId, $label) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Host "[*] Menginstal $label via winget..." -ForegroundColor Yellow
        winget install --id $wingetId -e --accept-package-agreements --accept-source-agreements
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    } else {
        Write-Host "[OK] $label sudah terinstal." -ForegroundColor Cyan
    }
}

Ensure-Command "git" "Git.Git" "Git"
Ensure-Command "node" "OpenJS.NodeJS.LTS" "Node.js LTS"

$InstallDir = Join-Path $HOME "BotWa"

if (Test-Path (Join-Path $InstallDir ".git")) {
    Write-Host "[*] Memperbarui repositori BotWa di $InstallDir..." -ForegroundColor Yellow
    Set-Location $InstallDir
    git pull --rebase
} else {
    Write-Host "[*] Mengunduh BotWa ke $InstallDir..." -ForegroundColor Yellow
    git clone https://github.com/sunandar3221/BotWa.git $InstallDir
    Set-Location $InstallDir
}

Write-Host "[*] Menginstal dependensi Node.js..." -ForegroundColor Yellow
npm install --omit=dev --no-audit --no-fund

Write-Host ""
Write-Host "✅ Instalasi selesai! Menjalankan BotWa..." -ForegroundColor Green
npm start
