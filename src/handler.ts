import {
    downloadMediaMessage,
    generateWAMessageContent,
    generateWAMessageFromContent
} from '@whiskeysockets/baileys';
import type { WASocket, WAMessage } from '@whiskeysockets/baileys';
import pino from 'pino';
import {
    imageToSticker,
    videoToSticker,
    videoToPureSticker,
    mediaToOpusAudio,
    mediaToOpusAudioWithMeta,
    stickerToImage,
    changeStickerExif,
    mediaToMp3,
    applyImageFilter,
    mediaToMp4,
    transformVideo,
    transformAudio
} from './sticker.js';
import type { StickerOptions } from './sticker.js';
import { createBratSticker, createAnimatedBratSticker } from './brat.js';
import { askAi, setupAiProvider, clearAiHistory } from './ai.js';
import { googleTtsVoiceNote } from './tts.js';
import {
    getRandomQuote,
    getRandomPantun,
    getRandomFact,
    checkKhodam,
    checkJodoh,
    safeCalculate,
    rollDice,
    flipCoin,
    pickRandomOption,
    rateSomething,
    askMagicShell,
    toAlayText,
    reverseText,
    base64Encode,
    base64Decode,
    generatePassword,
    getCurrentTimeText,
    generateUuid,
    hashText,
    textToHex,
    hexToText,
    textToBinary,
    binaryToText,
    textToMorse,
    countTextStats,
    toSlug,
    formatJsonText,
    playSuit,
    randomNumber,
    getRandomTruth,
    getRandomDare,
    getRandomGombal,
    getRandomRiddle
} from './fun.js';

type MediaType = 'image' | 'video' | 'audio' | 'sticker';

interface ParsedCommand {
    text: string;
    quotedText: string;
    targetMsg: WAMessage | null;
    mediaType: MediaType | null;
}

interface StickerMeta {
    packname: string;
    author: string;
}

const silentLogger = pino({ level: 'silent' });
const startTime = Date.now();

const HELP_TEXT = `*🤖 Menu BotStiker WA*

1️⃣ *AI Assistant (Multi-Provider)*
• \`.aisetup\` — Setup & pilih provider AI (Gemini, OpenAI, Groq, OpenRouter, DeepSeek, Cloudflare)
• \`.aisetup model <model>\` — Ganti model tanpa ulang token/provider
• \`.ai <pertanyaan>\` — Tanya AI (ingat riwayat chat)
• \`.aiclear\` — Hapus ingatan/riwayat chat AI

2️⃣ *Stiker & Brat*
• \`.s\` / \`.stiker\` — Gambar/video (maks 30d, prioritaskan durasi) ➔ stiker
• \`.spure\` / \`.stikerpure\` / \`.shd\` — Stiker HD 512x512 pure (durasi dipotong)
• \`.s NamaPack|Author\` — Stiker dengan custom pack
• \`.sa\` / \`.stikeraudio\` — Video ➔ stiker audio asli WA
• \`.sapure\` / \`.stikeraudiopure\` — Stiker audio HD 512x512 pure (durasi dipotong)
• \`.brat <teks>\` — Stiker Brat hijau
• \`.bratwhite <teks>\` — Stiker Brat putih
• \`.bratanim <teks>\` / \`.bratvid <teks>\` — Stiker Brat animasi

3️⃣ *Konverter & Editor Stiker/Media*
• \`.toimg\` — Stiker ➔ gambar PNG
• \`.togif\` — Stiker animasi/video ➔ GIF
• \`.tovid\` / \`.tomedia\` — Stiker animasi ➔ video MP4
• \`.wm <pack>|<author>\` — Ganti watermark stiker
• \`.flip\` / \`.flop\` — Balik gambar/stiker horizontal/vertikal
• \`.rotate <90|180|270>\` — Putar gambar/video/stiker
• \`.grayscale\` / \`.bw\` — Efek hitam-putih
• \`.sepia\` / \`.mirror\` / \`.pixel\` — Efek vintage, cermin, & pixel
• \`.invert\` — Efek warna negatif
• \`.blur\` — Efek blur
• \`.speed <0.5-2.0>\` — Ubah kecepatan video/audio
• \`.reverse\` — Putar balik video/audio

4️⃣ *Efek Audio & Suara*
• \`.tovn\` — Video/audio ➔ Voice Note
• \`.tomp3\` — Video/audio ➔ file MP3
• \`.tts <teks>\` — Ubah teks jadi Voice Note suara Google
• \`.bass\` / \`.nightcore\` / \`.robot\` / \`.tupai\` — Efek suara

5️⃣ *Fun & Utilitas*
• \`.quote\` / \`.pantun\` / \`.fakta\` — Konten acak
• \`.khodam <nama>\` / \`.cekjodoh <a>|<b>\` — Hiburan
• \`.dadu\` / \`.koin\` / \`.pilih <a>|<b>\` / \`.rate\` / \`.apakah\`
• \`.alay <teks>\` / \`.balik <teks>\` / \`.b64enc\` / \`.b64dec\`
• \`.upper\` / \`.lower\` / \`.count\` / \`.slug\` / \`.morse\`
• \`.hex\` / \`.unhex\` / \`.bin\` / \`.unbin\` / \`.hash\` / \`.uuid\` / \`.json\`
• \`.suit\` / \`.random\` / \`.truth\` / \`.dare\` / \`.gombal\` / \`.tebaktebakan\`
• \`.tagall [pesan]\` — Mention semua anggota grup
• \`.pass [panjang]\` / \`.calc <ekspresi>\` / \`.jam\`
• \`.ping\` / \`.info\` — Cek status & info bot

_BotWa by Sunandar (GNU AGPL-3.0)_`;

const IMAGE_FILTERS: Record<string, string> = {
    flip: 'hflip',
    flop: 'vflip',
    grayscale: 'format=gray',
    bw: 'format=gray',
    invert: 'negate',
    blur: 'boxblur=5:1',
    sepia: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131',
    mirror: 'crop=iw/2:ih:0:0,split[l][t];[t]hflip[r];[l][r]hstack',
    pixel: 'scale=max(8\\,iw/14):max(8\\,ih/14):flags=neighbor,scale=iw*14:ih*14:flags=neighbor'
};

const AUDIO_EFFECTS: Record<string, string> = {
    bass: 'bass=g=12:f=110:w=0.6',
    nightcore: 'asetrate=44100*1.25,aresample=44100,atempo=1.05',
    robot: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
    tupai: 'asetrate=44100*1.5,aresample=44100',
    chipmunk: 'asetrate=44100*1.5,aresample=44100'
};

async function downloadMedia(sock: WASocket, targetMsg: WAMessage): Promise<Buffer> {
    return await downloadMediaMessage(
        targetMsg,
        'buffer',
        {},
        {
            logger: silentLogger,
            reuploadRequest: sock.updateMediaMessage
        }
    );
}

function extractCommandAndMedia(msg: WAMessage): ParsedCommand {
    const m: any = msg.message;
    if (!m) return { text: '', quotedText: '', targetMsg: null, mediaType: null };

    const viewOnce =
        m.viewOnceMessage?.message ||
        m.viewOnceMessageV2?.message ||
        m.audioStickerMessage?.message;
    const content: any = viewOnce || m;

    const text: string =
        content.conversation ||
        content.extendedTextMessage?.text ||
        content.imageMessage?.caption ||
        content.videoMessage?.caption ||
        '';

    if (content.imageMessage) return { text, quotedText: '', targetMsg: msg, mediaType: 'image' };
    if (content.videoMessage) return { text, quotedText: '', targetMsg: msg, mediaType: 'video' };
    if (content.audioMessage) return { text, quotedText: '', targetMsg: msg, mediaType: 'audio' };
    if (content.stickerMessage) return { text, quotedText: '', targetMsg: msg, mediaType: 'sticker' };

    const contextInfo = content.extendedTextMessage?.contextInfo;
    const quoted = contextInfo?.quotedMessage;
    if (quoted) {
        const quotedContent: any =
            quoted.viewOnceMessage?.message ||
            quoted.viewOnceMessageV2?.message ||
            quoted.audioStickerMessage?.message ||
            quoted;
        const quotedText: string =
            quotedContent.conversation ||
            quotedContent.extendedTextMessage?.text ||
            quotedContent.imageMessage?.caption ||
            quotedContent.videoMessage?.caption ||
            '';

        const syntheticMsg = {
            key: {
                remoteJid: msg.key.remoteJid,
                id: contextInfo.stanzaId,
                participant: contextInfo.participant
            },
            message: quotedContent
        } as WAMessage;

        if (quotedContent.imageMessage) return { text, quotedText, targetMsg: syntheticMsg, mediaType: 'image' };
        if (quotedContent.videoMessage) return { text, quotedText, targetMsg: syntheticMsg, mediaType: 'video' };
        if (quotedContent.audioMessage) return { text, quotedText, targetMsg: syntheticMsg, mediaType: 'audio' };
        if (quotedContent.stickerMessage) return { text, quotedText, targetMsg: syntheticMsg, mediaType: 'sticker' };
        return { text, quotedText, targetMsg: null, mediaType: null };
    }

    return { text, quotedText: '', targetMsg: null, mediaType: null };
}

function parseStickerMeta(argsText: string): StickerMeta {
    const trimmed = argsText.trim();
    if (!trimmed) return { packname: 'BotWa', author: 'Sunandar' };
    const [pack, author] = trimmed.split('|').map((s) => s.trim());
    return {
        packname: pack || 'BotWa',
        author: author || 'Sunandar'
    };
}

function splitLongText(text: string, maxLen = 3800): string[] {
    if (text.length <= maxLen) return [text];
    const chunks: string[] = [];
    let remaining = text;
    while (remaining.length > maxLen) {
        let cut = remaining.lastIndexOf('\n', maxLen);
        if (cut < maxLen * 0.5) cut = remaining.lastIndexOf(' ', maxLen);
        if (cut < maxLen * 0.5) cut = maxLen;
        chunks.push(remaining.slice(0, cut).trim());
        remaining = remaining.slice(cut).trim();
    }
    if (remaining) chunks.push(remaining);
    return chunks;
}

function formatUptime(ms: number): string {
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}j ${m}m ${s}d`;
}

export async function handleIncomingMessage(
    sock: WASocket,
    msg: WAMessage,
    botStartTimeSec = 0
): Promise<void> {
    if (!msg.message || msg.key.fromMe) return;

    const msgTs = Number(msg.messageTimestamp || 0);
    if (botStartTimeSec > 0 && msgTs > 0 && msgTs < botStartTimeSec - 5) {
        return; // Abaikan pesan lama sebelum bot dijalankan
    }

    const jid = msg.key.remoteJid;
    if (!jid || jid === 'status@broadcast') return;

    const { text, quotedText, targetMsg, mediaType } = extractCommandAndMedia(msg);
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

    // AI Setup & Chat (.aisetup, .ai, .aiclear)
    if (cmd === 'aisetup') {
        const reply = await setupAiProvider(argsText);
        await sock.sendMessage(jid, { text: reply }, { quoted: msg });
        return;
    }

    if (cmd === 'aiclear' || cmd === 'aireset') {
        clearAiHistory(jid);
        await sock.sendMessage(jid, { text: '🧹 Ingatan/riwayat chat AI untuk chat ini sudah dihapus.' }, { quoted: msg });
        return;
    }

    if (cmd === 'ai') {
        const prompt = quotedText
            ? `${argsText ? argsText + '\n\n' : ''}Konteks:\n${quotedText}`
            : argsText.trim();
        if (!prompt) {
            await sock.sendMessage(jid, { text: '❌ Masukkan pertanyaan! Contoh: `.ai jelaskan lubang hitam`\nAtau setup dulu dengan `.aisetup`' }, { quoted: msg });
            return;
        }
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const answer = await askAi(prompt, jid);
            const parts = splitLongText(answer);
            for (let i = 0; i < parts.length; i++) {
                await sock.sendMessage(jid, { text: parts[i] }, i === 0 ? { quoted: msg } : undefined);
            }
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal AI:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: `⚠️ Error AI: ${(err as Error)?.message || 'gagal menghubungi provider'}` }, { quoted: msg });
        }
        return;
    }

    // Fun & Utilitas teks (total 16+ command)
    if (cmd === 'quote' || cmd === 'q') return void (await sock.sendMessage(jid, { text: getRandomQuote() }, { quoted: msg }));
    if (cmd === 'pantun') return void (await sock.sendMessage(jid, { text: getRandomPantun() }, { quoted: msg }));
    if (cmd === 'fakta') return void (await sock.sendMessage(jid, { text: getRandomFact() }, { quoted: msg }));
    if (cmd === 'khodam') return void (await sock.sendMessage(jid, { text: checkKhodam(argsText) }, { quoted: msg }));
    if (cmd === 'cekjodoh') return void (await sock.sendMessage(jid, { text: checkJodoh(argsText) }, { quoted: msg }));
    if (cmd === 'calc') return void (await sock.sendMessage(jid, { text: safeCalculate(argsText) }, { quoted: msg }));
    if (cmd === 'dadu') return void (await sock.sendMessage(jid, { text: rollDice() }, { quoted: msg }));
    if (cmd === 'koin') return void (await sock.sendMessage(jid, { text: flipCoin() }, { quoted: msg }));
    if (cmd === 'pilih') return void (await sock.sendMessage(jid, { text: pickRandomOption(argsText) }, { quoted: msg }));
    if (cmd === 'rate') return void (await sock.sendMessage(jid, { text: rateSomething(argsText) }, { quoted: msg }));
    if (cmd === 'apakah') return void (await sock.sendMessage(jid, { text: askMagicShell(argsText) }, { quoted: msg }));
    if (cmd === 'alay') return void (await sock.sendMessage(jid, { text: toAlayText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'balik') return void (await sock.sendMessage(jid, { text: reverseText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'b64enc') return void (await sock.sendMessage(jid, { text: base64Encode(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'b64dec') return void (await sock.sendMessage(jid, { text: base64Decode(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'pass') return void (await sock.sendMessage(jid, { text: generatePassword(argsText) }, { quoted: msg }));
    if (cmd === 'jam' || cmd === 'waktu') return void (await sock.sendMessage(jid, { text: getCurrentTimeText() }, { quoted: msg }));
    if (cmd === 'uuid') return void (await sock.sendMessage(jid, { text: generateUuid() }, { quoted: msg }));
    if (cmd === 'hash') return void (await sock.sendMessage(jid, { text: hashText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'hex') return void (await sock.sendMessage(jid, { text: textToHex(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'unhex') return void (await sock.sendMessage(jid, { text: hexToText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'bin') return void (await sock.sendMessage(jid, { text: textToBinary(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'unbin') return void (await sock.sendMessage(jid, { text: binaryToText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'morse') return void (await sock.sendMessage(jid, { text: textToMorse(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'upper') return void (await sock.sendMessage(jid, { text: (argsText || quotedText || '').toUpperCase() || '❌ Masukkan teks!' }, { quoted: msg }));
    if (cmd === 'lower') return void (await sock.sendMessage(jid, { text: (argsText || quotedText || '').toLowerCase() || '❌ Masukkan teks!' }, { quoted: msg }));
    if (cmd === 'count') return void (await sock.sendMessage(jid, { text: countTextStats(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'slug') return void (await sock.sendMessage(jid, { text: toSlug(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'json') return void (await sock.sendMessage(jid, { text: formatJsonText(argsText || quotedText) }, { quoted: msg }));
    if (cmd === 'suit') return void (await sock.sendMessage(jid, { text: playSuit(argsText) }, { quoted: msg }));
    if (cmd === 'random') return void (await sock.sendMessage(jid, { text: randomNumber(argsText) }, { quoted: msg }));
    if (cmd === 'truth') return void (await sock.sendMessage(jid, { text: getRandomTruth() }, { quoted: msg }));
    if (cmd === 'dare') return void (await sock.sendMessage(jid, { text: getRandomDare() }, { quoted: msg }));
    if (cmd === 'gombal') return void (await sock.sendMessage(jid, { text: getRandomGombal() }, { quoted: msg }));
    if (cmd === 'tebaktebakan') return void (await sock.sendMessage(jid, { text: getRandomRiddle() }, { quoted: msg }));

    // Tag all member grup (.tagall [pesan])
    if (cmd === 'tagall') {
        if (!jid.endsWith('@g.us')) {
            await sock.sendMessage(jid, { text: '❌ Command `.tagall` hanya bisa dipakai di dalam grup.' }, { quoted: msg });
            return;
        }
        try {
            const meta = await sock.groupMetadata(jid);
            const mentions = meta.participants.map((p) => p.id);
            const header = argsText.trim() || '📢 Perhatian semuanya!';
            const body = mentions.map((id) => `@${id.split('@')[0]}`).join(' ');
            await sock.sendMessage(jid, { text: `${header}\n\n${body}`, mentions }, { quoted: msg });
        } catch (err) {
            console.error('Gagal tagall:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengambil daftar anggota grup.' }, { quoted: msg });
        }
        return;
    }

    // Google TTS (.tts <teks>)
    if (cmd === 'tts') {
        const ttsInput = (argsText || quotedText).trim();
        if (!ttsInput) {
            await sock.sendMessage(jid, { text: '❌ Masukkan teks! Contoh: `.tts halo ini suara mbah google`' }, { quoted: msg });
            return;
        }
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const vnBuffer = await googleTtsVoiceNote(ttsInput, 'id');
            await sock.sendMessage(jid, { audio: vnBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal TTS:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal membuat suara Google TTS.' }, { quoted: msg });
        }
        return;
    }

    // Brat Generator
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
            console.error('Gagal membuat brat:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal membuat stiker Brat.' }, { quoted: msg });
        }
        return;
    }

    // Stiker Gambar / Video (Normal & Pure HD 512x512)
    if (
        cmd === 's' ||
        cmd === 'stiker' ||
        cmd === 'sticker' ||
        cmd === 'spure' ||
        cmd === 'stikerpure' ||
        cmd === 'shd'
    ) {
        if (!targetMsg || (mediaType !== 'image' && mediaType !== 'video')) {
            await sock.sendMessage(jid, { text: `❌ Kirim atau reply *gambar/video* dengan caption \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        const isPure = cmd === 'spure' || cmd === 'stikerpure' || cmd === 'shd';
        const meta = parseStickerMeta(argsText);
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });

        try {
            const buffer = await downloadMedia(sock, targetMsg);
            const stickerBuffer =
                mediaType === 'image'
                    ? await imageToSticker(buffer, meta)
                    : isPure
                        ? await videoToPureSticker(buffer, meta)
                        : await videoToSticker(buffer, meta);

            await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat stiker:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi media ke stiker.' }, { quoted: msg });
        }
        return;
    }

    // Stiker Audio (Sound Sticker Normal & Pure HD 512x512)
    if (cmd === 'sa' || cmd === 'stikeraudio' || cmd === 'stickeraudio' || cmd === 'sapure' || cmd === 'stikeraudiopure') {
        if (!targetMsg || mediaType !== 'video') {
            await sock.sendMessage(jid, { text: `❌ Kirim atau reply *video* (yang ada suaranya) dengan caption \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        const isPure = cmd === 'sapure' || cmd === 'stikeraudiopure';
        const meta = parseStickerMeta(argsText);
        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });

        try {
            const buffer = await downloadMedia(sock, targetMsg);
            const saMeta: StickerOptions = { ...meta, maxBytes: 480 * 1024 };
            const [stickerBuffer, audioResult] = await Promise.all([
                isPure ? videoToPureSticker(buffer, saMeta) : videoToSticker(buffer, saMeta),
                mediaToOpusAudioWithMeta(buffer, 'mp4', 30)
            ]);

            const [stickerContent, audioContent] = (await Promise.all([
                generateWAMessageContent({ sticker: stickerBuffer, isAnimated: true } as any, { upload: sock.waUploadToServer }),
                generateWAMessageContent(
                    { audio: audioResult.buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
                    { upload: sock.waUploadToServer }
                )
            ])) as any[];

            audioContent.audioMessage.seconds = Math.max(
                1,
                Math.round(Number(audioContent.audioMessage.seconds) || audioResult.seconds)
            );
            if (!audioContent.audioMessage.waveform || audioContent.audioMessage.waveform.length === 0) {
                const fallbackWave = new Uint8Array(64);
                for (let i = 0; i < 64; i++) {
                    fallbackWave[i] = 20 + ((i * 17) % 60);
                }
                audioContent.audioMessage.waveform = fallbackWave;
            }

            const soundStickerMsg = generateWAMessageFromContent(
                jid,
                {
                    stickerMessage: {
                        ...stickerContent.stickerMessage,
                        isAnimated: true,
                        stickerSentTs: Date.now(),
                        audioMessage: audioContent.audioMessage
                    }
                } as any,
                { userJid: sock.user?.id as string, quoted: msg }
            );

            await sock.relayMessage(jid, soundStickerMsg.message!, { messageId: soundStickerMsg.key.id ?? undefined });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal membuat stiker audio:', (err as Error)?.message || err);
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
            const buffer = await downloadMedia(sock, targetMsg);
            const pngBuffer = await stickerToImage(buffer);
            await sock.sendMessage(jid, { image: pngBuffer, caption: '✅ Berhasil diubah ke gambar' }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal toimg:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengubah stiker ke gambar.' }, { quoted: msg });
        }
        return;
    }

    // Stiker animasi / video -> GIF atau MP4
    if (cmd === 'togif' || cmd === 'tovid' || cmd === 'tomedia') {
        if (!targetMsg || (mediaType !== 'sticker' && mediaType !== 'video')) {
            await sock.sendMessage(jid, { text: `❌ Reply *stiker animasi/video* dengan \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMedia(sock, targetMsg);
            let audioBuffer: Buffer | null = null;

            const embeddedAudio = (targetMsg.message as any)?.stickerMessage?.audioMessage;
            if (mediaType === 'sticker' && embeddedAudio && cmd !== 'togif') {
                try {
                    audioBuffer = await downloadMedia(sock, {
                        key: targetMsg.key,
                        message: { audioMessage: embeddedAudio }
                    } as WAMessage);
                } catch (e) {
                    console.warn('Gagal mengunduh audio dari stiker audio:', (e as Error)?.message || e);
                }
            }

            const mp4Buffer = await mediaToMp4(buffer, mediaType === 'sticker' ? 'webp' : 'mp4', audioBuffer);
            await sock.sendMessage(
                jid,
                { video: mp4Buffer, gifPlayback: cmd === 'togif' },
                { quoted: msg }
            );
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error(`Gagal ${cmd}:`, (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: `⚠️ Gagal mengonversi ke ${cmd === 'togif' ? 'GIF' : 'video'}.` }, { quoted: msg });
        }
        return;
    }

    // Filter Gambar/Stiker
    const imageFilter = IMAGE_FILTERS[cmd];
    if (imageFilter) {
        if (!targetMsg || (mediaType !== 'image' && mediaType !== 'sticker')) {
            await sock.sendMessage(jid, { text: `❌ Kirim/reply *gambar atau stiker* dengan \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMedia(sock, targetMsg);
            const pngOut = await applyImageFilter(buffer, imageFilter, mediaType === 'sticker' ? 'webp' : 'png');
            if (mediaType === 'sticker') {
                const stickerOut = await imageToSticker(pngOut, { packname: 'BotWa', author: 'Sunandar' });
                await sock.sendMessage(jid, { sticker: stickerOut }, { quoted: msg });
            } else {
                await sock.sendMessage(jid, { image: pngOut }, { quoted: msg });
            }
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error(`Gagal ${cmd}:`, (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: `⚠️ Gagal menerapkan efek \`.${cmd}\`.` }, { quoted: msg });
        }
        return;
    }

    // Rotate
    if (cmd === 'rotate') {
        if (!targetMsg || (mediaType !== 'image' && mediaType !== 'sticker' && mediaType !== 'video')) {
            await sock.sendMessage(jid, { text: '❌ Kirim/reply *gambar/video/stiker* dengan `.rotate 90` (90/180/270)' }, { quoted: msg });
            return;
        }
        const deg = argsText.trim() || '90';
        const vfMap: Record<string, string> = {
            '90': 'transpose=1',
            '180': 'transpose=2,transpose=2',
            '270': 'transpose=2'
        };
        const vf = vfMap[deg];
        if (!vf) {
            await sock.sendMessage(jid, { text: '❌ Sudut harus `90`, `180`, atau `270`.' }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMedia(sock, targetMsg);
            if (mediaType === 'video') {
                const out = await transformVideo(buffer, { vf });
                await sock.sendMessage(jid, { video: out }, { quoted: msg });
            } else {
                const pngOut = await applyImageFilter(buffer, vf, mediaType === 'sticker' ? 'webp' : 'png');
                if (mediaType === 'sticker') {
                    await sock.sendMessage(jid, { sticker: await imageToSticker(pngOut) }, { quoted: msg });
                } else {
                    await sock.sendMessage(jid, { image: pngOut }, { quoted: msg });
                }
            }
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal rotate:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal memutar media.' }, { quoted: msg });
        }
        return;
    }

    // Speed & Reverse
    if (cmd === 'speed' || cmd === 'reverse') {
        if (!targetMsg || (mediaType !== 'video' && mediaType !== 'audio')) {
            await sock.sendMessage(jid, { text: `❌ Kirim/reply *video/audio* dengan \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMedia(sock, targetMsg);
            if (cmd === 'reverse') {
                if (mediaType === 'video') {
                    const out = await transformVideo(buffer, { reverse: true });
                    await sock.sendMessage(jid, { video: out }, { quoted: msg });
                } else {
                    const out = await transformAudio(buffer, 'ogg', 'areverse');
                    await sock.sendMessage(jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
                }
            } else {
                const spd = Math.min(2.0, Math.max(0.5, parseFloat(argsText) || 1.5));
                if (mediaType === 'video') {
                    const out = await transformVideo(buffer, {
                        vf: `setpts=${(1 / spd).toFixed(2)}*PTS`,
                        af: `atempo=${spd}`
                    });
                    await sock.sendMessage(jid, { video: out }, { quoted: msg });
                } else {
                    const out = await transformAudio(buffer, 'ogg', `atempo=${spd}`);
                    await sock.sendMessage(jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
                }
            }
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error(`Gagal ${cmd}:`, (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: `⚠️ Gagal memproses \`.${cmd}\`.` }, { quoted: msg });
        }
        return;
    }

    // Efek Audio
    const audioEffect = AUDIO_EFFECTS[cmd];
    if (audioEffect) {
        if (!targetMsg || (mediaType !== 'audio' && mediaType !== 'video')) {
            await sock.sendMessage(jid, { text: `❌ Kirim/reply *audio/VN/video* dengan \`.${cmd}\`` }, { quoted: msg });
            return;
        }

        await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
        try {
            const buffer = await downloadMedia(sock, targetMsg);
            const out = await transformAudio(buffer, mediaType === 'video' ? 'mp4' : 'ogg', audioEffect);
            await sock.sendMessage(jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error(`Gagal efek ${cmd}:`, (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: `⚠️ Gagal menerapkan efek \`.${cmd}\`.` }, { quoted: msg });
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
            const buffer = await downloadMedia(sock, targetMsg);
            const updatedSticker = await changeStickerExif(buffer, meta.packname, meta.author);
            await sock.sendMessage(jid, { sticker: updatedSticker }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal wm:', (err as Error)?.message || err);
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
            const buffer = await downloadMedia(sock, targetMsg);
            const audioBuffer = await mediaToOpusAudio(buffer, mediaType === 'video' ? 'mp4' : 'mp3', 60);
            await sock.sendMessage(jid, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal mengonversi ke VN:', (err as Error)?.message || err);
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
            const buffer = await downloadMedia(sock, targetMsg);
            const mp3Buffer = await mediaToMp3(buffer, mediaType === 'video' ? 'mp4' : 'ogg');
            await sock.sendMessage(jid, { audio: mp3Buffer, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
            await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
        } catch (err) {
            console.error('Gagal tomp3:', (err as Error)?.message || err);
            await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } });
            await sock.sendMessage(jid, { text: '⚠️ Gagal mengonversi ke MP3.' }, { quoted: msg });
        }
    }
}
