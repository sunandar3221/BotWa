import path from 'path';
import { fileURLToPath } from 'url';
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestWaWebVersion,
    fetchLatestBaileysVersion,
    Browsers
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import { applyAudioStickerPatch } from './audio-sticker-patch.js';
import { handleIncomingMessage } from './handler.js';

try {
    process.chdir(path.dirname(fileURLToPath(import.meta.url)));
} catch {}

applyAudioStickerPatch();

const botStartTimeSec = Math.floor(Date.now() / 1000);

function emitEvent(payload) {
    console.log(`[BOTWA_EVENT]${JSON.stringify(payload)}`);
}

function log(message) {
    emitEvent({ type: 'log', message });
}

function normalizePhoneNumber(raw) {
    let digits = String(raw || '').replace(/[^0-9]/g, '');
    if (digits.startsWith('0')) {
        digits = '62' + digits.slice(1);
    }
    return digits;
}

const mode = process.env.BOT_MODE === 'qr' ? 'qr' : 'pairing';
const phoneNumber = normalizePhoneNumber(process.env.BOT_PHONE || '');
const authDir = process.env.BOT_AUTH_DIR || './auth_session';

async function startBot() {
    emitEvent({ type: 'status', status: 'Menghubungkan...' });

    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    let version;
    try {
        const waWeb = await fetchLatestWaWebVersion();
        version = waWeb.version;
    } catch {
        const baileysVer = await fetchLatestBaileysVersion();
        version = baileysVer.version;
    }

    log(`🌐 Versi WA Web: ${version.join('.')}`);

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        browser: Browsers.ubuntu('Chrome'),
        connectTimeoutMs: 60000,
        logger: pino({ level: 'silent' })
    });

    let pairingRequested = false;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr && !sock.authState.creds.registered) {
            if (mode === 'pairing') {
                if (!pairingRequested) {
                    pairingRequested = true;
                    try {
                        const code = await sock.requestPairingCode(phoneNumber);
                        const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
                        emitEvent({ type: 'pairing_code', code: formatted });
                        log(`🔑 Kode Pairing: ${formatted}`);
                    } catch (err) {
                        pairingRequested = false;
                        log(`❌ Gagal meminta pairing code: ${err?.message || err}`);
                    }
                }
            } else {
                emitEvent({ type: 'qr', qr });
                log('📷 QR Code siap, silakan scan.');
            }
        }

        if (connection === 'close') {
            const err = lastDisconnect?.error;
            const statusCode = new Boom(err)?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            log(`⚠️ Koneksi terputus (code: ${statusCode ?? 'unknown'}). Reconnect: ${shouldReconnect}`);
            if (shouldReconnect) {
                emitEvent({ type: 'status', status: 'Menghubungkan ulang...' });
                setTimeout(() => startBot(), 2500);
            } else {
                emitEvent({ type: 'status', status: 'Logout (tekan Reset)' });
                log('🚪 Sesi logout. Tekan tombol Reset lalu Start ulang.');
            }
        } else if (connection === 'open') {
            emitEvent({ type: 'status', status: 'Terhubung' });
            log('✅ Bot WhatsApp terhubung & siap digunakan!');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            await handleIncomingMessage(sock, msg, botStartTimeSec);
        }
    });
}

startBot().catch((err) => {
    log(`❌ Fatal error: ${err?.message || err}`);
    emitEvent({ type: 'status', status: 'Error' });
});
