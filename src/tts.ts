import { mediaToOpusAudio } from './sticker.js';

/**
 * Mengambil audio MP3 dari Google Translate TTS (tanpa API key)
 * dan mengonversinya ke Voice Note OGG Opus.
 */
export async function googleTtsVoiceNote(text: string, lang = 'id'): Promise<Buffer> {
    const cleanText = String(text || '').trim().slice(0, 200);
    if (!cleanText) {
        throw new Error('Teks TTS kosong');
    }

    const url =
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(cleanText)}` +
        `&tl=${encodeURIComponent(lang)}&client=tw-ob`;

    const res = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    });

    if (!res.ok) {
        throw new Error(`Google TTS HTTP ${res.status}`);
    }

    const mp3Buffer = Buffer.from(await res.arrayBuffer());
    return await mediaToOpusAudio(mp3Buffer, 'mp3', 30);
}
