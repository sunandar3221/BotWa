import {
    downloadMediaMessage,
    generateWAMessageContent,
    generateWAMessageFromContent
} from '@whiskeysockets/baileys';
import pino from 'pino';
import {
    imageToSticker,
    videoToSticker,
    mediaToOpusAudio,
    stickerToImage,
    changeStickerExif,
    mediaToMp3
} from './sticker.js';
import { createBratSticker, createAnimatedBratSticker } from './brat.js';

const silentLogger = pino({ level: 'silent' });
const startTime = Date.now();

const HELP_TEXT = `*🤖 Menu BotStiker WA*

1️⃣ *Stiker Gambar / Video / GIF*
• \`.s\` / \`.stiker\` — Ubah gambar/video (maks 10 detik) jadi stiker
• \`.s NamaPack|Author\` — Custom nama pack & author

2️⃣ *Stiker Audio (Sound Sticker Asli WA)*
• \`.sa\` / \`.stikeraudio\` — Video ➔ stiker bersuara asli WA

3️⃣ *Brat Generator (Teks ➔ Stiker Brat)*
• \`.brat <teks>\` — Stiker Brat hijau klasik
• \`.bratwhite <teks>\` — Stiker Brat latar putih
• \`.bratanim <teks>\` / \`.bratvid <teks>\` — Stiker Brat animasi kata-per-kata

4️⃣ *Alat Media & Stiker*
• \`.toimg\` — Reply stiker ➔ gambar PNG
• \`.wm <pack>|<author>\` — Reply stiker ➔ ganti watermark pack
• \`.tovn\` — Video/audio ➔ Voice Note
• \`.tomp3\` — Video/audio ➔ file MP3

5️⃣ *Utilitas*
• \`.ping\` — Cek kecepatan respon & uptime bot
• \`.info\` — Info bot & lisensi
• \`.menu\` / \`.help\` — Tampilkan menu ini

_BotWa by Sunandar (AGPL-3.0)_`;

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

    if (content.imageMessage) return { text, targetMsg: msg, mediaType: 'image' };
    if (content.videoMessage) return { text, targetMsg: msg, mediaType: 'video' };
    if (content.audioMessage) return { text, targetMsg: msg, mediaType: 'audio' };
    if (content.stickerMessage) return { text, targetMsg: msg, mediaType: 'sticker' };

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
        if (quotedContent.stickerMessage) return { text, targetMsg: syntheticMsg, mediaType: 'sticker' };
    }

    return { text, targetMsg: null, mediaType: null };
}

function parseStickerMeta(argsText) {
    const trimmed = argsText.trim();
    if (!trimmed) return { packname: 'BotWa', author: 'Sunandar' };
    const [pack, author] = trimmed.split('|').map((s) => s.trim());
    return {
        packname: pack || 'BotWa',
        author: author || 'Sunandar'
    };
}

function formatUptime(ms) {
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}j ${m}m ${s}d`;
}

export async function handleIncomingMessage(sock, msg, botStartTimeSec = 0) {
    if (!msg.message || msg.key.fromMe) return;

    const msgTs = Number(msg.messageTimestamp || 0);
    if (botStartTimeSec > 0 && msgTs > 0 && msgTs < botStartTimeSec - 5) {
        return; // Abaikan pesan lama sebelum bot dijalankan
    }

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

    if (cmd === 'ping') {
        const latency = Date.now() - ((Number(msg.messageTimestamp) || Math.floor(Date.now() / 1000)) * 1000);
        await sock.sendMessage(
            jid,
            { text: `🏓 *Pong!*\n• Respon: ~${Math.max(1, Math.abs(latency))} ms\n• Uptime: ${formatUptime(Date.now() - startTime)}` },
            { quoted: msg }
        );
        return;
    }

    if (cmd === 'info' || cmd === 'owner') {
        await sock.sendMessage(
            jid,
            {
                text: `*ℹ️ Info BotWa*\n• Author: Sunandar\n• Platform: ${process.platform} (${process.arch})\n• Node.js: ${process.version}\n• Uptime: ${formatUptime(Date.now() - startTime)}\n• Lisensi: GNU AGPL-3.0`
            },
            { quoted: msg }
        );
        return;
    }

    // Brat Generator (Statis & Animasi)
    if (cmd === 'brat' || cmd === 'bratwhite' || cmd === 'bratanim' || cmd === 'bratvid') {
        let bratText = argsText.trim();
        let animated = cmd === 'bratanim' || cmd === 'bratvid';
        let white = cmd === 'bratwhite';

        if (bratText.startsWith('-a ')) {
            animated = true;
            bratText = bratText.slice(3).trim();
        } else if (bratText.startsWith('-w ')) {
            white = true;
            bratText = bratText.slice(3).trim();
        }

        if (!bratText) {
            await sock.sendMessage(
                jid,
                { text: '❌ Masukkan teks! Contoh:\n`.brat santai aja`\n`.bratanim kata demi kata`\n`.bratwhite versi putih`' },
                { quoted: msg }
            );
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const stickerBuffer = animated
                ? await createAnimatedBratSticker(bratText, { white })
                : await createBratSticker(bratText, { white });
            await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat brat:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal membuat stiker Brat.' }, { quoted: msg });
        }
        return;
    }

    // Stiker Gambar / Video
    if (cmd === 's' || cmd === 'stiker' || cmd === 'sticker') {
        if (!targetMsg || (mediaType !== 'image' && mediaType !== 'video')) {
            await sock.sendMessage(jid, { text: '❌ Kirim atau reply *gambar/video* dengan caption `.s`' }, { quoted: msg });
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
            console.error('Gagal membuat stiker:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi media ke stiker.' }, { quoted: msg });
        }
        return;
    }

    // Stiker Audio (Sound Sticker)
    if (cmd === 'sa' || cmd === 'stikeraudio' || cmd === 'stickeraudio') {
        if (!targetMsg || mediaType !== 'video') {
            await sock.sendMessage(jid, { text: '❌ Kirim atau reply *video* (yang ada suaranya) dengan caption `.sa`' }, { quoted: msg });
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

            const [stickerContent, audioContent] = await Promise.all([
                generateWAMessageContent({ sticker: stickerBuffer, isAnimated: true }, { upload: sock.waUploadToServer }),
                generateWAMessageContent({ audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false }, { upload: sock.waUploadToServer })
            ]);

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

            await sock.relayMessage(jid, soundStickerMsg.message, { messageId: soundStickerMsg.key.id });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat stiker audio:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal memproses stiker audio.' }, { quoted: msg });
        }
        return;
    }

    // Stiker -> Gambar PNG
    if (cmd === 'toimg' || cmd === 'toimage') {
        if (!targetMsg || mediaType !== 'sticker') {
            await sock.sendMessage(jid, { text: '❌ Reply *stiker* dengan `.toimg`' }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const pngBuffer = await stickerToImage(buffer);
            await sock.sendMessage(jid, { image: pngBuffer, caption: '✅ Berhasil diubah ke gambar' }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal toimg:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengubah stiker ke gambar.' }, { quoted: msg });
        }
        return;
    }

    // Ganti Watermark Pack Stiker
    if (cmd === 'wm' || cmd === 'rename') {
        if (!targetMsg || mediaType !== 'sticker') {
            await sock.sendMessage(jid, { text: '❌ Reply *stiker* dengan `.wm NamaPack|Author`' }, { quoted: msg });
            return;
        }

        const meta = parseStickerMeta(argsText);
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const updatedSticker = await changeStickerExif(buffer, meta.packname, meta.author);
            await sock.sendMessage(jid, { sticker: updatedSticker }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal wm:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengganti watermark stiker.' }, { quoted: msg });
        }
        return;
    }

    // Voice Note
    if (cmd === 'tovn' || cmd === 'toaudio') {
        if (!targetMsg || (mediaType !== 'video' && mediaType !== 'audio')) {
            await sock.sendMessage(jid, { text: '❌ Kirim atau reply *video/audio* dengan caption `.tovn`' }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const audioBuffer = await mediaToOpusAudio(buffer, mediaType === 'video' ? 'mp4' : 'mp3', 60);
            await sock.sendMessage(jid, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal mengonversi ke VN:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi ke Voice Note.' }, { quoted: msg });
        }
        return;
    }

    // Video/Audio -> MP3
    if (cmd === 'tomp3') {
        if (!targetMsg || (mediaType !== 'video' && mediaType !== 'audio')) {
            await sock.sendMessage(jid, { text: '❌ Kirim atau reply *video/audio* dengan caption `.tomp3`' }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: silentLogger });
            const mp3Buffer = await mediaToMp3(buffer, mediaType === 'video' ? 'mp4' : 'ogg');
            await sock.sendMessage(jid, { audio: mp3Buffer, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal tomp3:', err?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi ke MP3.' }, { quoted: msg });
        }
    }
}
