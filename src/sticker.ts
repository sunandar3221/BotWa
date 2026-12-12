import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import ffmpegPath from 'ffmpeg-static';
import webpmux from 'node-webpmux';

const execFileAsync = promisify(execFile);
const bundledFfmpeg = ffmpegPath as unknown as string | null;
const FFMPEG_BIN: string =
    process.env.BOT_FFMPEG_PATH ||
    (process.platform === 'android' ? 'ffmpeg' : bundledFfmpeg || 'ffmpeg');

/** Opsi pembuatan stiker. */
export interface StickerOptions {
    packname?: string;
    author?: string;
    maxBytes?: number;
}

/** Satu konfigurasi percobaan encoding stiker animasi. */
interface StickerAttempt {
    duration: string;
    size: number;
    fps: number;
    quality: number;
}

/** Opsi transformasi video. */
export interface TransformVideoOptions {
    vf?: string;
    af?: string;
    reverse?: boolean;
}

/** Hasil konversi audio beserta durasinya. */
export interface OpusAudioResult {
    buffer: Buffer;
    seconds: number;
}

/**
 * Menambahkan metadata EXIF (nama pack & author) ke buffer WebP
 * agar WhatsApp mengenalinya sebagai stiker resmi.
 */
async function addStickerExif(
    webpBuffer: Buffer,
    packname = 'BotWa',
    author = 'Sticker Bot'
): Promise<Buffer> {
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

/**
 * Membuat path file sementara yang unik di direktori temp OS.
 */
function tempFile(ext: string): string {
    return path.join(os.tmpdir(), `botwa_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`);
}

/**
 * Mengonversi gambar (jpg/png/webp) menjadi stiker WebP statis 512x512.
 */
export async function imageToSticker(inputBuffer: Buffer, options: StickerOptions = {}): Promise<Buffer> {
    const inPath = tempFile('img');
    const outPath = tempFile('webp');

    try {
        await fs.writeFile(inPath, inputBuffer);

        await execFileAsync(FFMPEG_BIN, [
            '-y',
            '-i', inPath,
            '-vcodec', 'libwebp',
            '-vf', 'format=rgba,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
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

/**
 * Helper internal untuk mengonversi video ke WebP dengan daftar preset attempts
 * hingga ukuran file <= 950 KB.
 */
async function encodeStickerAttempts(
    inputBuffer: Buffer,
    attempts: StickerAttempt[],
    options: StickerOptions = {}
): Promise<Buffer> {
    const inPath = tempFile('mp4');
    const outPath = tempFile('webp');
    const maxBytes = options.maxBytes || 950 * 1024;

    try {
        await fs.writeFile(inPath, inputBuffer);

        let webpBuffer = Buffer.alloc(0);
        for (const cfg of attempts) {
            const s = cfg.size;
            await execFileAsync(FFMPEG_BIN, [
                '-y',
                '-i', inPath,
                '-t', cfg.duration,
                '-vcodec', 'libwebp',
                '-vf', `format=rgba,scale=${s}:${s}:force_original_aspect_ratio=decrease,fps=${cfg.fps},pad=${s}:${s}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
                '-lossless', '0',
                '-compression_level', '6',
                '-q:v', String(cfg.quality),
                '-loop', '0',
                '-preset', 'default',
                '-an',
                outPath
            ]);

            webpBuffer = await fs.readFile(outPath);
            if (webpBuffer.length <= maxBytes) {
                break;
            }
        }

        return await addStickerExif(webpBuffer, options.packname, options.author);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

/**
 * Mengonversi video/GIF (mp4/gif) menjadi stiker WebP animasi dengan durasi maksimal
 * (hingga 30 detik) dengan menurunkan resolusi/FPS/kualitas sebelum memangkas durasi.
 */
export async function videoToSticker(inputBuffer: Buffer, options: StickerOptions = {}): Promise<Buffer> {
    return encodeStickerAttempts(
        inputBuffer,
        [
            { duration: '30', size: 512, fps: 15, quality: 55 },
            { duration: '30', size: 512, fps: 12, quality: 35 },
            { duration: '30', size: 384, fps: 10, quality: 30 },
            { duration: '30', size: 320, fps: 10, quality: 25 },
            { duration: '30', size: 256, fps: 8, quality: 22 },
            { duration: '25', size: 256, fps: 8, quality: 20 },
            { duration: '20', size: 256, fps: 8, quality: 20 },
            { duration: '15', size: 256, fps: 8, quality: 18 },
            { duration: '10', size: 256, fps: 8, quality: 18 }
        ],
        options
    );
}

/**
 * Mengonversi video/GIF menjadi stiker WebP animasi PURE 512x512 (resolusi & kualitas
 * tidak diturunkan, durasi yang dipangkas otomatis agar muat <= 950 KB).
 */
export async function videoToPureSticker(inputBuffer: Buffer, options: StickerOptions = {}): Promise<Buffer> {
    return encodeStickerAttempts(
        inputBuffer,
        [
            { duration: '15', size: 512, fps: 15, quality: 65 },
            { duration: '12', size: 512, fps: 15, quality: 60 },
            { duration: '10', size: 512, fps: 15, quality: 58 },
            { duration: '8', size: 512, fps: 15, quality: 58 },
            { duration: '6', size: 512, fps: 15, quality: 55 },
            { duration: '4', size: 512, fps: 15, quality: 55 }
        ],
        options
    );
}

/**
 * Mengekstrak/mengonversi audio dari video atau file audio ke format OGG Opus (WA Audio/VN)
 * beserta durasi aktual (detik) dari output FFmpeg.
 */
export async function mediaToOpusAudioWithMeta(
    inputBuffer: Buffer,
    inputExt = 'mp4',
    maxDurationSec = 30
): Promise<OpusAudioResult> {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('ogg');

    try {
        await fs.writeFile(inPath, inputBuffer);

        const { stderr } = await execFileAsync(FFMPEG_BIN, [
            '-y',
            '-i', inPath,
            '-t', String(maxDurationSec),
            '-map_metadata', '-1',
            '-vn',
            '-sn',
            '-dn',
            '-af', 'aresample=async=1:first_pts=0',
            '-c:a', 'libopus',
            '-b:a', '32k',
            '-vbr', 'on',
            '-ac', '1',
            '-ar', '48000',
            '-application', 'voip',
            '-frame_duration', '20',
            outPath
        ]);

        let seconds = 1;
        const matches = [...String(stderr || '').matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
        if (matches.length > 0) {
            const last = matches[matches.length - 1];
            const h = parseInt(last[1], 10);
            const m = parseInt(last[2], 10);
            const s = parseFloat(last[3]);
            seconds = Math.max(1, Math.round(h * 3600 + m * 60 + s));
        }

        return {
            buffer: await fs.readFile(outPath),
            seconds
        };
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

export async function mediaToOpusAudio(
    inputBuffer: Buffer,
    inputExt = 'mp4',
    maxDurationSec = 60
): Promise<Buffer> {
    const { buffer } = await mediaToOpusAudioWithMeta(inputBuffer, inputExt, maxDurationSec);
    return buffer;
}

/**
 * Mengonversi stiker WebP (statis maupun animasi) menjadi gambar PNG.
 */
export async function stickerToImage(webpBuffer: Buffer): Promise<Buffer> {
    const inPath = tempFile('webp');
    const outPath = tempFile('png');

    try {
        let targetBuffer = webpBuffer;
        const img = new webpmux.Image();
        await img.load(webpBuffer);
        if (img.hasAnim && img.frames?.length > 0) {
            const frames = (await img.demux({ buffers: true, frame: 0 })) as Buffer[];
            if (frames?.[0]) {
                targetBuffer = frames[0];
            }
        }

        await fs.writeFile(inPath, targetBuffer);
        await execFileAsync(FFMPEG_BIN, ['-y', '-i', inPath, '-vframes', '1', outPath]);
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

/**
 * Mengganti watermark (packname & author) pada stiker WebP yang sudah ada.
 */
export async function changeStickerExif(
    webpBuffer: Buffer,
    packname = 'BotWa',
    author = 'Sunandar'
): Promise<Buffer> {
    return await addStickerExif(webpBuffer, packname, author);
}

/**
 * Mengonversi video/audio menjadi file audio MP3.
 */
export async function mediaToMp3(inputBuffer: Buffer, inputExt = 'mp4'): Promise<Buffer> {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('mp3');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(FFMPEG_BIN, [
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

/**
 * Mengaplikasikan filter video FFmpeg pada gambar (atau stiker statis) dan menghasilkan PNG.
 */
export async function applyImageFilter(
    inputBuffer: Buffer,
    vfFilter: string,
    inputExt = 'png'
): Promise<Buffer> {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('png');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(FFMPEG_BIN, ['-y', '-i', inPath, '-vf', vfFilter, '-vframes', '1', outPath]);
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

/**
 * Mengonversi stiker WebP animasi/statis atau video ke MP4 (cocok untuk .togif / .tovid).
 * Jika audioBuffer diberikan (misalnya dari Stiker Audio), audio digabungkan ke MP4.
 */
export async function mediaToMp4(
    inputBuffer: Buffer,
    inputExt = 'webp',
    audioBuffer: Buffer | null = null
): Promise<Buffer> {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('mp4');
    const audioPath = audioBuffer ? tempFile('ogg') : null;
    const frameDir = path.join(os.tmpdir(), `botwa_demux_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`);

    try {
        if (audioPath && audioBuffer) {
            await fs.writeFile(audioPath, audioBuffer);
        }

        if (inputExt === 'webp') {
            const img = new webpmux.Image();
            await img.load(inputBuffer);

            if (img.hasAnim && img.frames?.length > 0) {
                await fs.mkdir(frameDir, { recursive: true });
                await img.demux({ path: frameDir, prefix: 'frame' });
                const avgDelay = img.frames[0]?.delay || 100;
                const fps = Math.max(2, Math.min(30, Math.round(1000 / avgDelay)));

                const args = ['-y'];
                if (audioPath) args.push('-stream_loop', '-1');
                args.push(
                    '-framerate', String(fps),
                    '-start_number', '0',
                    '-i', path.join(frameDir, 'frame_%d.webp')
                );
                if (audioPath) args.push('-i', audioPath);
                args.push(
                    '-movflags', 'faststart',
                    '-pix_fmt', 'yuv420p',
                    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                    '-c:v', 'libx264',
                    '-preset', 'veryfast'
                );
                if (audioPath) {
                    args.push('-c:a', 'aac', '-b:a', '128k', '-shortest');
                }
                args.push(outPath);

                await execFileAsync(FFMPEG_BIN, args);
                return await fs.readFile(outPath);
            }
        }

        await fs.writeFile(inPath, inputBuffer);
        const args = ['-y'];
        if (inputExt === 'webp') {
            if (audioPath) {
                args.push('-loop', '1', '-i', inPath, '-i', audioPath);
            } else {
                args.push('-loop', '1', '-t', '2', '-i', inPath);
            }
        } else {
            args.push('-i', inPath);
            if (audioPath) args.push('-i', audioPath);
        }
        args.push(
            '-movflags', 'faststart',
            '-pix_fmt', 'yuv420p',
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            '-c:v', 'libx264',
            '-preset', 'veryfast'
        );
        if (audioPath) {
            args.push('-c:a', 'aac', '-b:a', '128k', '-shortest');
        }
        args.push(outPath);
        await execFileAsync(FFMPEG_BIN, args);
        return await fs.readFile(outPath);
    } finally {
        const cleanups: Array<Promise<void>> = [
            fs.unlink(inPath),
            fs.unlink(outPath),
            fs.rm(frameDir, { recursive: true, force: true })
        ];
        if (audioPath) cleanups.push(fs.unlink(audioPath));
        await Promise.allSettled(cleanups);
    }
}

/**
 * Mengaplikasikan filter visual/kecepatan/reverse pada video.
 * Otomatis fallback tanpa filter audio jika video tidak memiliki trek audio.
 */
export async function transformVideo(
    inputBuffer: Buffer,
    { vf = '', af = '', reverse = false }: TransformVideoOptions = {}
): Promise<Buffer> {
    const inPath = tempFile('mp4');
    const outPath = tempFile('mp4');

    const runWithAudio = async (includeAudio: boolean): Promise<void> => {
        const args = ['-y', '-i', inPath];
        if (reverse) {
            args.push('-vf', 'reverse');
            if (includeAudio) args.push('-af', 'areverse');
            else args.push('-an');
        } else {
            if (vf) args.push('-vf', vf);
            if (includeAudio && af) args.push('-af', af);
            else if (!includeAudio && af) args.push('-an');
        }
        args.push('-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', outPath);
        await execFileAsync(FFMPEG_BIN, args);
    };

    try {
        await fs.writeFile(inPath, inputBuffer);
        try {
            await runWithAudio(true);
        } catch {
            // Video kemungkinan tidak punya trek audio, ulangi tanpa filter audio
            await runWithAudio(false);
        }
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

/**
 * Mengaplikasikan efek audio FFmpeg dan mengembalikan buffer MP3.
 */
export async function transformAudio(
    inputBuffer: Buffer,
    inputExt = 'ogg',
    afFilter = 'anull'
): Promise<Buffer> {
    const inPath = tempFile(inputExt);
    const outPath = tempFile('mp3');

    try {
        await fs.writeFile(inPath, inputBuffer);
        await execFileAsync(FFMPEG_BIN, [
            '-y',
            '-i', inPath,
            '-vn',
            '-af', afFilter,
            '-c:a', 'libmp3lame',
            '-b:a', '128k',
            outPath
        ]);
        return await fs.readFile(outPath);
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}
