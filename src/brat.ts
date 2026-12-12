import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import ffmpegPath from 'ffmpeg-static';
import webpmux from 'node-webpmux';

const execFileAsync = promisify(execFile);

/** Opsi pembuatan stiker Brat. */
export interface BratOptions {
    white?: boolean;
    packname?: string;
    author?: string;
    ffmpegPath?: string;
}

type Rgb = [number, number, number];

function getFfmpegPath(customFfmpeg?: string): string {
    const bundled = ffmpegPath as unknown as string | null;
    return (
        customFfmpeg ||
        process.env.BOT_FFMPEG_PATH ||
        (process.platform === 'android' ? 'ffmpeg' : bundled || 'ffmpeg')
    );
}

function getTempDir(): string {
    return process.env.BOT_TMP_DIR || os.tmpdir();
}

// Crisp 5x7 condensed sans-serif bitmap glyphs for Brat lowercase rendering
const GLYPHS: Record<string, number[]> = {
    a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
    b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
    c: [0x00, 0x00, 0x0e, 0x10, 0x10, 0x10, 0x0e],
    d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
    e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
    f: [0x06, 0x08, 0x1e, 0x08, 0x08, 0x08, 0x08],
    g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
    h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
    i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
    j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
    k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
    l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
    m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
    n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
    o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
    p: [0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10],
    q: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x01],
    r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
    s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
    t: [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
    u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x11, 0x0f],
    v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
    w: [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a],
    x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
    y: [0x00, 0x11, 0x11, 0x11, 0x0f, 0x01, 0x0e],
    z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
    '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
    '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
    '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
    '3': [0x1f, 0x02, 0x04, 0x06, 0x01, 0x11, 0x0e],
    '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
    '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
    '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
    '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
    '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
    '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
    '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
    ',': [0x00, 0x00, 0x00, 0x00, 0x00, 0x04, 0x08],
    '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
    '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
    '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
    "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
    ':': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
    '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
    ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
};

function wrapLines(text: string, maxCharsPerLine: number): string[] {
    const words = text.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
        if (!current) {
            current = word;
        } else if (current.length + 1 + word.length <= maxCharsPerLine) {
            current += ' ' + word;
        } else {
            lines.push(current);
            current = word;
        }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [' '];
}

function renderBratBmp(text: string, bgRgb: Rgb = [138, 206, 0], fgRgb: Rgb = [0, 0, 0]): Buffer {
    const W = 512;
    const H = 512;
    const margin = 42;
    const usableW = W - margin * 2;
    const usableH = H - margin * 2;

    // Pick largest scale that fits all wrapped lines cleanly
    let chosenScale = 4;
    let chosenLines: string[] = [text.toLowerCase()];
    for (let scale = 14; scale >= 3; scale--) {
        const charAdv = Math.max(4, Math.floor(scale * 5.2));
        const maxChars = Math.max(4, Math.floor(usableW / charAdv));
        const lines = wrapLines(text, maxChars);
        const lineHeight = Math.floor(scale * 9.5);
        if (lines.length * lineHeight <= usableH) {
            chosenScale = scale;
            chosenLines = lines;
            break;
        }
    }

    const headerSize = 54;
    const rowSize = W * 3;
    const buf = Buffer.alloc(headerSize + rowSize * H);

    // BMP Header
    buf.write('BM', 0);
    buf.writeUInt32LE(buf.length, 2);
    buf.writeUInt32LE(headerSize, 10);
    buf.writeUInt32LE(40, 14);
    buf.writeInt32LE(W, 18);
    buf.writeInt32LE(H, 22);
    buf.writeUInt16LE(1, 26);
    buf.writeUInt16LE(24, 28);

    // Fill background (BMP stores BGR bottom-up)
    const [bR, bG, bB] = bgRgb;
    for (let i = headerSize; i < buf.length; i += 3) {
        buf[i] = bB;
        buf[i + 1] = bG;
        buf[i + 2] = bR;
    }

    const [fR, fG, fB] = fgRgb;
    const scaleX = Math.max(2, Math.floor(chosenScale * 0.85)); // Slightly condensed like Arial Narrow
    const scaleY = chosenScale;
    const charAdv = scaleX * 5 + Math.max(2, Math.floor(scaleX * 0.9));
    const lineHeight = Math.floor(scaleY * 9.5);
    const totalHeight = chosenLines.length * lineHeight;
    const startY = Math.floor((H - totalHeight) / 2);

    for (let li = 0; li < chosenLines.length; li++) {
        const line = chosenLines[li];
        const lineWidth = line.length * charAdv;
        const startX = Math.floor((W - lineWidth) / 2);
        const yBase = startY + li * lineHeight;

        for (let ci = 0; ci < line.length; ci++) {
            const ch = line[ci];
            const glyph = GLYPHS[ch] || GLYPHS[' '];
            const xBase = startX + ci * charAdv;

            for (let row = 0; row < 7; row++) {
                const bits = glyph[row];
                for (let col = 0; col < 5; col++) {
                    if ((bits >> (4 - col)) & 1) {
                        for (let dy = 0; dy < scaleY; dy++) {
                            const py = yBase + row * scaleY + dy;
                            if (py < 0 || py >= H) continue;
                            const bmpRow = H - 1 - py;
                            for (let dx = 0; dx < scaleX; dx++) {
                                const px = xBase + col * scaleX + dx;
                                if (px < 0 || px >= W) continue;
                                const off = headerSize + bmpRow * rowSize + px * 3;
                                buf[off] = fB;
                                buf[off + 1] = fG;
                                buf[off + 2] = fR;
                            }
                        }
                    }
                }
            }
        }
    }

    return buf;
}

async function addStickerExif(
    webpBuffer: Buffer,
    packname = 'Brat',
    author = 'Sunandar'
): Promise<Buffer> {
    const img = new webpmux.Image();
    await img.load(webpBuffer);

    const json = {
        'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
        'sticker-pack-name': packname,
        'sticker-pack-publisher': author,
        emojis: ['💚']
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
 * Membuat stiker Brat statis (.brat / .bratwhite).
 */
export async function createBratSticker(text: string, options: BratOptions = {}): Promise<Buffer> {
    const bgRgb: Rgb = options.white ? [255, 255, 255] : [138, 206, 0];
    const bmpBuffer = renderBratBmp(text, bgRgb, [0, 0, 0]);
    const id = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const inPath = path.join(getTempDir(), `brat_${id}.bmp`);
    const outPath = path.join(getTempDir(), `brat_${id}.webp`);

    try {
        await fs.writeFile(inPath, bmpBuffer);
        await execFileAsync(getFfmpegPath(options.ffmpegPath), [
            '-y',
            '-i', inPath,
            '-vf', 'boxblur=2:1',
            '-vcodec', 'libwebp',
            '-lossless', '0',
            '-q:v', '80',
            outPath
        ]);
        const webp = await fs.readFile(outPath);
        return await addStickerExif(webp, options.packname || 'Brat', options.author || 'Sunandar');
    } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
    }
}

/**
 * Membuat stiker Brat animasi kata-per-kata (.bratanim / .bratvid).
 */
export async function createAnimatedBratSticker(text: string, options: BratOptions = {}): Promise<Buffer> {
    const words = text.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) {
        return createBratSticker(text, options);
    }

    const bgRgb: Rgb = options.white ? [255, 255, 255] : [138, 206, 0];
    const id = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const frameDir = path.join(getTempDir(), `bratanim_${id}`);
    const outPath = path.join(getTempDir(), `bratanim_${id}.webp`);

    try {
        await fs.mkdir(frameDir, { recursive: true });

        // Render progressive frames (1 frame per word + 2 hold frames at end)
        const frames: string[] = [];
        for (let i = 1; i <= words.length; i++) {
            frames.push(words.slice(0, i).join(' '));
        }
        frames.push(words.join(' '));
        frames.push(words.join(' '));

        for (let i = 0; i < frames.length; i++) {
            const bmp = renderBratBmp(frames[i], bgRgb, [0, 0, 0]);
            const name = `frame_${String(i + 1).padStart(3, '0')}.bmp`;
            await fs.writeFile(path.join(frameDir, name), bmp);
        }

        await execFileAsync(getFfmpegPath(options.ffmpegPath), [
            '-y',
            '-framerate', '2',
            '-i', path.join(frameDir, 'frame_%03d.bmp'),
            '-vf', 'boxblur=2:1,fps=6',
            '-vcodec', 'libwebp',
            '-lossless', '0',
            '-compression_level', '4',
            '-q:v', '65',
            '-loop', '0',
            outPath
        ]);

        const webp = await fs.readFile(outPath);
        return await addStickerExif(webp, options.packname || 'Brat Anim', options.author || 'Sunandar');
    } finally {
        await Promise.allSettled([
            fs.rm(frameDir, { recursive: true, force: true }),
            fs.unlink(outPath)
        ]);
    }
}
