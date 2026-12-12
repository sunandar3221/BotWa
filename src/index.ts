import dns from 'dns';
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestWaWebVersion,
    fetchLatestBaileysVersion,
    Browsers
} from '@whiskeysockets/baileys';
import type { WAVersion } from '@whiskeysockets/baileys';

dns.setDefaultResultOrder('ipv4first');
import { Boom } from '@hapi/boom';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import readline from 'readline';
import { applyAudioStickerPatch } from './audio-sticker-patch.js';
import { handleIncomingMessage } from './handler.js';
import { googleTtsVoiceNote } from './tts.js';

applyAudioStickerPatch();

const botStartTimeSec = Math.floor(Date.now() / 1000);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q: string): Promise<string> => new Promise((resolve) => rl.question(q, resolve));

type LoginMode = 'pairing' | 'qr';

interface LoginConfig {
    mode: LoginMode;
    phoneNumber: string;
}

let selectedMode: LoginMode | '' = '';
let cachedPhoneNumber = process.env.WA_PHONE || '';

function normalizePhoneNumber(raw: string): string {
    let digits = raw.replace(/[^0-9]/g, '');
    if (digits.startsWith('0')) {
        digits = '62' + digits.slice(1);
    }
    return digits;
}

async function selectLoginConfig(): Promise<LoginConfig> {
    if (!selectedMode) {
        console.log('\n=== PILIH METODE LOGIN WHATSAPP ===');
        console.log('1. Pairing Code (masukkan nomor HP, tanpa scan QR)');
        console.log('2. QR Code (scan QR di terminal)');
        const choice = (await ask('Pilih [1/2] (default 2): ')).trim();
        selectedMode = choice === '1' ? 'pairing' : 'qr';
    }

    if (selectedMode === 'pairing' && !cachedPhoneNumber) {
        const input = await ask(
            '📱 Masukkan nomor WhatsApp bot (contoh: 6281234567890): '
        );
        cachedPhoneNumber = normalizePhoneNumber(input);
        if (!cachedPhoneNumber || cachedPhoneNumber.length < 10) {
            console.error('❌ Nomor telepon tidak valid. Jalankan ulang bot dan masukkan nomor yang benar.');
            process.exit(1);
        }
    }

    return {
        mode: selectedMode,
        phoneNumber: cachedPhoneNumber
    };
}

async function startBot(): Promise<void> {
    const { state, saveCreds } = await useMultiFileAuthState('./auth_session');

    let loginConfig: LoginConfig = { mode: 'qr', phoneNumber: '' };
    if (!state.creds.registered) {
        loginConfig = await selectLoginConfig();
        console.log(
            loginConfig.mode === 'pairing'
                ? `⏳ Menghubungkan ke WhatsApp (Pairing Code: ${loginConfig.phoneNumber})...`
                : '⏳ Menghubungkan ke WhatsApp (QR Code)...'
        );
    }

    let version: WAVersion;
    try {
        const waWeb = await fetchLatestWaWebVersion();
        version = waWeb.version;
    } catch {
        const baileysVer = await fetchLatestBaileysVersion();
        version = baileysVer.version;
    }

    const sock = makeWASocket({
        version,
        auth: state,
        browser: Browsers.ubuntu('Chrome'),
        connectTimeoutMs: 60000,
        logger: pino({ level: 'silent' })
    });

    let pairingRequested = false;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr && !sock.authState.creds.registered) {
            if (loginConfig.mode === 'pairing') {
                if (!pairingRequested) {
                    pairingRequested = true;
                    try {
                        const code = await sock.requestPairingCode(loginConfig.phoneNumber);
                        const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
                        console.log('\n========================================');
                        console.log(`🔑 KODE PAIRING WA: ${formatted}`);
                        console.log('========================================');
                        console.log('Cara memasukkan kode:');
                        console.log('1. Buka WhatsApp di HP Anda');
                        console.log('2. Ketuk titik tiga / Pengaturan -> Perangkat Tertaut');
                        console.log('3. Ketuk "Tautkan Perangkat" -> "Tautkan dengan nomor telepon saja"');
                        console.log(`4. Masukkan kode: ${formatted}\n`);
                    } catch (err) {
                        pairingRequested = false;
                        console.error('❌ Gagal meminta pairing code:', (err as Error)?.message || err);
                        console.log('💡 Tips: Jika pairing code terus gagal, jalankan ulang dan pilih opsi 2 (QR Code).');
                    }
                }
            } else {
                console.log('\n📷 Scan QR Code di bawah ini lewat WhatsApp -> Perangkat Tertaut -> Tautkan Perangkat:\n');
                qrcode.generate(qr, { small: true });
            }
        }

        if (connection === 'close') {
            const err = lastDisconnect?.error;
            const statusCode = new Boom(err as Error)?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            console.log(
                `⚠️ Koneksi terputus (code: ${statusCode ?? 'unknown'}, reason: ${(err as Error)?.message || 'unknown'}). Reconnect: ${shouldReconnect}`
            );
            if (shouldReconnect) {
                setTimeout(() => startBot(), 2000);
            } else {
                console.log('🚪 Sesi logout. Hapus folder "auth_session" lalu jalankan ulang untuk login kembali.');
                process.exit(0);
            }
        } else if (connection === 'open') {
            console.log('✅ Bot WhatsApp berhasil terhubung! Kirim .menu ke bot untuk melihat perintah.');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            await handleIncomingMessage(sock, msg, botStartTimeSec);
        }
    });

    // Tolak panggilan masuk (telepon / video call) dan balas dengan suara Google TTS
    const handledCalls = new Set<string>();
    sock.ev.on('call', async (calls) => {
        for (const call of calls) {
            if (call.status !== 'offer' || call.offline) continue;
            if (handledCalls.has(call.id)) continue;
            handledCalls.add(call.id);
            setTimeout(() => handledCalls.delete(call.id), 60000);

            const callerJid = call.from || call.chatId;
            if (!callerJid) continue;

            try {
                await sock.rejectCall(call.id, callerJid);
            } catch {}

            const callType = call.isVideo ? 'video call' : 'telepon';
            const ttsText = `Halo, ini adalah nomor bot WhatsApp. Mohon maaf, bot tidak bisa menerima panggilan ${callType}. Silakan kirim pesan teks atau ketik titik menu.`;

            try {
                const vnBuffer = await googleTtsVoiceNote(ttsText, 'id');
                await sock.sendMessage(callerJid, {
                    audio: vnBuffer,
                    mimetype: 'audio/ogg; codecs=opus',
                    ptt: true
                });
            } catch (err) {
                console.error('Gagal kirim TTS anti-call:', (err as Error)?.message || err);
                await sock.sendMessage(callerJid, {
                    text: `📵 Halo, ini adalah nomor *Bot WhatsApp*. Bot tidak bisa menerima panggilan ${callType}. Silakan kirim pesan teks atau ketik \`.menu\`.`
                });
            }
        }
    });
}

startBot().catch((err) => {
    console.error('❌ Fatal error:', err);
    process.exit(1);
});
