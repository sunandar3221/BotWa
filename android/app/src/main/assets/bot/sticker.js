import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import webpmux from 'node-webpmux';

const execFileAsync = promisify(execFile);

function getFfmpegPath() {
    return process.env.BOT_FFMPEG_PATH || 'ffmpeg';
}

function tempFile(ext) {
    const dir = process.env.BOT_TMP_DIR || os.tmpdir();
    return path.join(dir, `botwa_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`);
}

async function addStickerExif(webpBuffer, packname = 'BotWa', author = 'Sunandar') {
    const img = new webpmux.Image();
    await img.load(webpBuffer);

    const json = {
        'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
        'sticker-pack-name': packname,
        'sticker-pack-publisher': author,
        emojis: ['✨']
    };

    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
        0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ]);
    const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8');
    const exif = Buffer.concat([exifAttr, jsonBuff]);
    exif.writeUIntLE(jsonBuff.length, 14, 4);

    img.exif = exif;
    return await img.save(null);
}

export async function imageToSticker(inputBuffer, options = {}) {
    const inPath = tempFile('img');
    const outPath = tempFile('webp');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(getFfmpegPath(), [
            '-y',
            '-i', inPath,
            '-vcodec', 'libwebp',
            '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
            '-lossless', '1',
            '-preset', 'default',
            '-an',
            outPath
        ]);

        const webpBuffer = await fs.readFile(outPath);
        return await addStickerExif(webpBuffer, options.packname, options.author);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

export async function videoToSticker(inputBuffer, options = {}) {
    const inPath = tempFile('mp4');
    const outPath = tempFile('webp');

    const attempts = [
        { duration: '10', fps: 15, quality: 55 },
        { duration: '10', fps: 12, quality: 40 },
        { duration: '10', fps: 10, quality: 28 },
        { duration: '10', fps: 8, quality: 20 },
        { duration: '8', fps: 10, quality: 25 },
        { duration: '6', fps: 10, quality: 22 }
    ];

    try {
        await fs.writeFile(inPath, inputBuffer);

        let webpBuffer = null;
        for (const cfg of attempts) {
            await execFileAsync(getFfmpegPath(), [
                '-y',
                '-i', inPath,
                '-t', cfg.duration,
                '-vcodec', 'libwebp',
                '-vf', `scale=512:512:force_original_aspect_ratio=decrease,fps=${cfg.fps},pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
                '-lossless', '0',
                '-compression_level', '6',
                '-q:v', String(cfg.quality),
                '-loop', '0',
                '-preset', 'default',
                '-an',
                '-vsync', '0',
                outPath
            ]);

            webpBuffer = await fs.readFile(outPath);
            if (webpBuffer.length <= 950 * 1024) {
                break;
            }
        }

        return await addStickerExif(webpBuffer, options.packname, options.author);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

export async function mediaToOpusAudio(inputBuffer, inputExt = 'mp4', maxDurationSec = 30) {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('ogg');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(getFfmpegPath(), [
            '-y',
            '-i', inPath,
            '-t', String(maxDurationSec),
            '-vn',
            '-c:a', 'libopus',
            '-b:a', '64k',
            '-ac', '1',
            '-ar', '48000',
            outPath
        ]);

        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

export async function stickerToImage(webpBuffer) {
    const inPath = tempFile('webp');
    const outPath = tempFile('png');

    try {
        await fs.writeFile(inPath, webpBuffer);
        await execFileAsync(getFfmpegPath(), ['-y', '-i', inPath, '-vframes', '1', outPath]);
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

export async function changeStickerExif(webpBuffer, packname = 'BotWa', author = 'Sunandar') {
    return await addStickerExif(webpBuffer, packname, author);
}

export async function mediaToMp3(inputBuffer, inputExt = 'mp4') {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('mp3');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(getFfmpegPath(), [
            '-y',
            '-i', inPath,
            '-vn',
            '-c:a', 'libmp3lame',
            '-b:a', '128k',
            outPath
        ]);
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}
