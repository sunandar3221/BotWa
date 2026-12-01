import {
    downloadMediaMessage,
    generateWAMessageContent,
    generateWAMessageFromContent
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { imageToSticker, videoToSticker, mediaToOpusAudio } from './sticker.js';

const silentLogger = pino({ level: 'silent' });

const HELP_TEXT = `*🤖 Menu BotStiker WA*

1️⃣ *Stiker Gambar / Video / GIF*
Kirim gambar atau video (maks 10 detik), lalu beri caption:
• \`.s\` atau \`.stiker\` atau \`.sticker\`
• Bisa juga *reply* gambar/video dengan \`.s\`
• Custom nama pack: \`.s NamaPack|Author\`

2️⃣ *Stiker Audio (Sound Sticker Asli WA)*
Kirim atau reply video dengan caption:
• \`.sa\` atau \`.stikeraudio\` atau \`.stickeraudio\`
Bot akan mengubah video menjadi *stiker bersuara* (stiker yang langsung bisa diputar audionya saat diketuk).

3️⃣ *Audio ke Voice Note*
Kirim/reply video atau audio dengan caption:
• \`.tovn\` atau \`.toaudio\`

Ketik \`.menu\` atau \`.help\` untuk melihat panduan ini lagi.
_BotWa by Sunandar (AGPL-3.0 + Additional Terms)_`;

/**
 * Mengambil teks perintah dan target pesan media (langsung atau dari reply/quoted).
 */
function extractCommandAndMedia(msg) {
    const m = msg.message;
    if (!m) return { text: '', targetMsg: null, mediaType: null };

    const viewOnce = m.viewOnceMessage?.message || m.viewOnceMessageV2?.message;
    const content = viewOnce || m;

    const text =
        content.conversation ||
        content.extendedTextMessage?.text ||
        content.imageMessage?.caption ||
        content.videoMessage?.caption ||
        '';

    if (content.imageMessage) {
        return { text, targetMsg: msg, mediaType: 'image' };
    }
    if (content.videoMessage) {
        return { text, targetMsg: msg, mediaType: 'video' };
    }
    if (content.audioMessage) {
        return { text, targetMsg: msg, mediaType: 'audio' };
    }

    // Cek pesan yang di-reply (quotedMessage)
    const contextInfo = content.extendedTextMessage?.contextInfo;
    const quoted = contextInfo?.quotedMessage;
    if (quoted) {
        const quotedContent = quoted.viewOnceMessage?.message || quoted.viewOnceMessageV2?.message || quoted;
        const syntheticMsg = {
            key: {
                remoteJid: msg.key.remoteJid,
                id: contextInfo.stanzaId,
                participant: contextInfo.participant
            },
            message: quotedContent
        };

        if (quotedContent.imageMessage) return { text, targetMsg: syntheticMsg, mediaType: 'image' };
        if (quotedContent.videoMessage) return { text, targetMsg: syntheticMsg, mediaType: 'video' };
        if (quotedContent.audioMessage) return { text, targetMsg: syntheticMsg, mediaType: 'audio' };
    }

    return { text, targetMsg: null, mediaType: null };
}

/**
 * Mem-parse argumen opsional "PackName|AuthorName" setelah command.
 */
function parseStickerMeta(argsText) {
    const trimmed = argsText.trim();
    if (!trimmed) return { packname: 'BotWa', author: 'Sticker Bot' };
    const [pack, author] = trimmed.split('|').map((s) => s.trim());
    return {
        packname: pack || 'BotWa',
        author: author || 'Sticker Bot'
    };
}

/**
 * Handler utama pesan masuk Baileys.
 */
export async function handleIncomingMessage(sock, msg) {
    if (!msg.message || msg.key.fromMe) return;

    const jid = msg.key.remoteJid;
    if (!jid || jid === 'status@broadcast') return;

    const { text, targetMsg, mediaType } = extractCommandAndMedia(msg);
    const trimmedText = text.trim();
    if (!trimmedText.startsWith('.') && !trimmedText.startsWith('!')) return;

    const [rawCmd, ...rest] = trimmedText.slice(1).split(/\s+/);
    const cmd = rawCmd.toLowerCase();
    const argsText = rest.join(' ');

    if (cmd === 'menu' || cmd === 'help' || cmd === 'start') {
        await sock.sendMessage(jid, { text: HELP_TEXT }, { quoted: msg });
        return;
    }

    // 1. Fitur Stiker Gambar / Video
    if (cmd === 's' || cmd === 'stiker' || cmd === 'sticker') {
        if (!targetMsg || (mediaType !== 'image' && mediaType !== 'video')) {
            await sock.sendMessage(
                jid,
                { text: '❌ Kirim atau reply *gambar/video* dengan caption `.s`' },
                { quoted: msg }
            );
            return;
        }

        const meta = parseStickerMeta(argsText);
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });

        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const stickerBuffer =
                mediaType === 'image'
                    ? await imageToSticker(buffer, meta)
                    : await videoToSticker(buffer, meta);

            await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat stiker:', err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(
                jid,
                { text: '⚠️ Gagal mengonversi media ke stiker. Pastikan durasi video tidak terlalu panjang.' },
                { quoted: msg }
            );
        }
        return;
    }

    // 2. Fitur Stiker Audio Asli WhatsApp (Sound Sticker: StickerMessage + embedded AudioMessage)
    if (cmd === 'sa' || cmd === 'stikeraudio' || cmd === 'stickeraudio') {
        if (!targetMsg || mediaType !== 'video') {
            await sock.sendMessage(
                jid,
                { text: '❌ Kirim atau reply *video* (yang ada suaranya) dengan caption `.sa`' },
                { quoted: msg }
            );
            return;
        }

        const meta = parseStickerMeta(argsText);
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });

        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });

            const [stickerBuffer, audioBuffer] = await Promise.all([
                videoToSticker(buffer, meta),
                mediaToOpusAudio(buffer, 'mp4', 30)
            ]);

            // Upload kedua media (WebP stiker + OGG Opus audio) ke server WA
            const [stickerContent, audioContent] = await Promise.all([
                generateWAMessageContent(
                    { sticker: stickerBuffer, isAnimated: true },
                    { upload: sock.waUploadToServer }
                ),
                generateWAMessageContent(
                    { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false },
                    { upload: sock.waUploadToServer }
                )
            ]);

            // Gabungkan audioMessage ke dalam stickerMessage (tag 26 via audio-sticker-patch)
            const soundStickerMsg = generateWAMessageFromContent(
                jid,
                {
                    stickerMessage: {
                        ...stickerContent.stickerMessage,
                        isAnimated: true,
                        stickerSentTs: Date.now(),
                        audioMessage: audioContent.audioMessage
                    }
                },
                { userJid: sock.user?.id, quoted: msg }
            );

            await sock.relayMessage(jid, soundStickerMsg.message, {
                messageId: soundStickerMsg.key.id
            });

            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat stiker audio:', err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(
                jid,
                { text: '⚠️ Gagal memproses stiker audio. Pastikan video memiliki trek audio yang valid.' },
                { quoted: msg }
            );
        }
        return;
    }

    // 3. Fitur Ekstrak Audio / Konversi ke Voice Note
    if (cmd === 'tovn' || cmd === 'toaudio') {
        if (!targetMsg || (mediaType !== 'video' && mediaType !== 'audio')) {
            await sock.sendMessage(
                jid,
                { text: '❌ Kirim atau reply *video/audio* dengan caption `.tovn`' },
                { quoted: msg }
            );
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const audioBuffer = await mediaToOpusAudio(buffer, mediaType === 'video' ? 'mp4' : 'mp3', 60);
            await sock.sendMessage(
                jid,
                {
                    audio: audioBuffer,
                    mimetype: 'audio/ogg; codecs=opus',
                    ptt: true
                },
                { quoted: msg }
            );
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal mengonversi ke VN:', err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi ke Voice Note.' }, { quoted: msg });
        }
    }
}
