import crypto from 'crypto';

/**
 * Kumpulan konten & utilitas hiburan untuk perintah-perintah bot.
 */

const QUOTES: string[] = [
    'Jangan menunggu waktu yang tepat, karena waktu tidak akan pernah benar-benar tepat. Mulai saja sekarang.',
    'Kegagalan bukan akhir dari segalanya, tapi guru terbaik sebelum keberhasilan.',
    'Sedikit kemajuan setiap hari jauh lebih baik daripada diam di tempat.',
    'Fokus pada proses, bukan hanya hasil akhir.',
    'Orang sukses bukan yang tidak pernah gagal, tapi yang tidak pernah berhenti mencoba.'
];

const PANTUNS: string[] = [
    'Jalan-jalan ke Kota Baru,\nJangan lupa membeli duku.\nKalau kamu sedang ragu,\nIngatlah selalu ada doa untukmu.',
    'Pergi ke pasar membeli jamu,\nJamu diminum terasa hangat.\nWalau rintangan datang bertamu,\nTetaplah tersenyum dan semangat!',
    'Burung merpati terbang melayang,\nHinggap sebentar di pohon jati.\nJanganlah sedih janganlah bimbang,\nRezeki sudah ada yang mengatur pasti.',
    'Makan siang pakai ikan patin,\nMinumnya es kelapa muda.\nBekerja keras jangan lupa batin,\nAgar hidup tenang dan bahagia.'
];

const FACTS: string[] = [
    'Madu adalah satu-satunya makanan alami yang tidak pernah basi bahkan setelah ribuan tahun.',
    'Gurita memiliki tiga jantung dan darah berwarna biru.',
    'Kilat lima kali lebih panas daripada permukaan matahari.',
    'Pisang secara botani termasuk buah beri, sedangkan stroberi bukan.',
    'Sidik jari koala hampir identik dengan sidik jari manusia.'
];

const KHODAMS: string[] = [
    'Harimau Putih',
    'Naga Langit',
    'Macan Kumbang',
    'Elang Emas',
    'Kucing Oren Sakti',
    'Rawa Rontek',
    'Kulkas 2 Pintu',
    'Mie Ayam Bakso',
    'Sapu Terbang',
    'Biawak Cyber'
];

const TRUTHS: string[] = [
    'Siapa orang yang terakhir kamu kepoin di media sosial?',
    'Apa hal paling memalukan yang pernah kamu lakukan di depan umum?',
    'Pernahkah kamu pura-pura tidur biar nggak disuruh-suruh?',
    'Apa kebohongan terbesar yang pernah kamu bilang ke temanmu?',
    'Siapa di grup ini yang paling sering bikin kamu ketawa?'
];

const DARES: string[] = [
    'Kirim voice note nyanyi lagu anak-anak ke grup ini!',
    'Ganti foto profil WhatsApp kamu jadi foto paling kocak selama 1 jam.',
    'Ketik "Aku ganteng/cantik banget hari ini" tanpa hapus sampai ada yang balas.',
    'Kirim stiker paling random yang kamu punya sekarang!',
    'Bilang "kangen" ke chat terakhir sebelum grup ini dan screenshot hasilnya.'
];

const GOMBALS: string[] = [
    'Kamu tahu nggak bedanya kamu sama WiFi? Kalau WiFi nyambungin internet, kalau kamu nyambungin hidup aku.',
    'Aku nggak butuh Google, soalnya semua yang aku cari ada di kamu.',
    'Kalau kamu jadi kopi, aku rela begadang tiap malam.',
    'Senyummu itu kayak charger, sekali lihat langsung penuh lagi semangatku.'
];

const RIDDLES: string[] = [
    'Hewan apa yang paling hening? — *Semut* (se-mute)!',
    'Kenapa pohon kelapa di depan rumah harus ditebang? — Soalnya kalau dicabut berat!',
    'Ikan apa yang matanya banyak? — Ikan teri satu kilo!',
    'Monyet apa yang suka maju mundur? — Monyet-rika baju!',
    'Kota apa yang banyak bapak-bapaknya? — Purwo-daddy!'
];

const MAGIC_ANSWERS: string[] = [
    'Ya, tentu saja! ✅',
    'Tidak! ❌',
    'Mungkin saja 🤔',
    'Coba tanya lagi nanti 🔄',
    'Pasti berhasil! 🔥',
    'Sepertinya tidak 😅'
];

const MORSE_MAP: Record<string, string> = {
    a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.',
    g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..',
    m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.',
    s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
    y: '-.--', z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    ' ': '/'
};

export function randomItem<T>(list: readonly T[]): T {
    return list[Math.floor(Math.random() * list.length)];
}

export function getRandomQuote(): string {
    return `💬 *Quote Hari Ini:*\n"${randomItem(QUOTES)}"`;
}

export function getRandomPantun(): string {
    return `📜 *Pantun:*\n${randomItem(PANTUNS)}`;
}

export function getRandomFact(): string {
    return `🧠 *Fakta Unik:*\n${randomItem(FACTS)}`;
}

export function checkKhodam(name: string): string {
    const clean = name.trim();
    if (!clean) return '❌ Masukkan nama! Contoh: `.khodam Budi`';
    let hash = 0;
    for (const ch of clean.toLowerCase()) {
        hash = (hash * 31 + ch.charCodeAt(0)) % 100000;
    }
    const khodam = KHODAMS[hash % KHODAMS.length];
    return `🔮 *Cek Khodam*\n• Nama: *${clean}*\n• Khodam: *${khodam}*`;
}

export function checkJodoh(rawArgs: string): string {
    const parts = rawArgs.split('|').map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2) {
        return '❌ Format salah! Contoh: `.cekjodoh Budi|Ani`';
    }
    const [a, b] = parts;
    const combined = `${a.toLowerCase()}&${b.toLowerCase()}`;
    let hash = 0;
    for (const ch of combined) {
        hash = (hash * 37 + ch.charCodeAt(0)) % 101;
    }
    const ket =
        hash >= 80 ? 'Cocok banget! 💍' : hash >= 50 ? 'Lumayan serasi 😊' : 'Butuh perjuangan ekstra 😅';
    return `💘 *Cek Jodoh*\n• ${a} ❤️ ${b}\n• Kecocokan: *${hash}%*\n• Status: ${ket}`;
}

export function safeCalculate(expr: string): string {
    const cleaned = expr.replace(/\s+/g, '');
    if (!cleaned || !/^[0-9+\-*/().%]+$/.test(cleaned)) {
        return '❌ Ekspresi tidak valid! Gunakan angka & operator `+ - * / ( )`. Contoh: `.calc (12+8)*3`';
    }
    try {
        const result = Function(`"use strict"; return (${cleaned});`)();
        if (typeof result !== 'number' || !Number.isFinite(result)) {
            return '❌ Hasil perhitungan tidak valid.';
        }
        return `🧮 *Hasil:* \`${cleaned}\` = *${result}*`;
    } catch {
        return '❌ Gagal menghitung ekspresi.';
    }
}

export function rollDice(): string {
    const val = Math.floor(Math.random() * 6) + 1;
    return `🎲 Dadu menunjukkan angka: *${val}*`;
}

export function flipCoin(): string {
    const side = Math.random() < 0.5 ? 'Angka 🪙' : 'Gambar 🦅';
    return `🪙 Hasil lempar koin: *${side}*`;
}

export function pickRandomOption(rawArgs: string): string {
    const opts = rawArgs.split('|').map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2) {
        return '❌ Berikan minimal 2 pilihan dipisah `|`! Contoh: `.pilih Bakso|Mie Ayam|Sate`';
    }
    return `🎯 Pilihan jatuh ke: *${randomItem(opts)}*`;
}

export function rateSomething(subject: string): string {
    const clean = subject.trim();
    if (!clean) return '❌ Masukkan sesuatu untuk dirating! Contoh: `.rate ketampananku`';
    const score = Math.floor(Math.random() * 101);
    return `⭐ Rating untuk *${clean}*: *${score}%*`;
}

export function askMagicShell(question: string): string {
    if (!question.trim()) return '❌ Tanyakan sesuatu! Contoh: `.apakah aku kaya`';
    return `🐚 *Kerang Ajaib:*\n${randomItem(MAGIC_ANSWERS)}`;
}

export function toAlayText(text: string): string {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.alay halo semuanya`';
    const map: Record<string, string> = { a: '4', i: '1', e: '3', o: '0', s: '5', g: '9', t: '7' };
    return text
        .split('')
        .map((c, idx) => map[c.toLowerCase()] || (idx % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
        .join('');
}

export function reverseText(text: string): string {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.balik halo`';
    return text.split('').reverse().join('');
}

export function base64Encode(text: string): string {
    if (!text) return '❌ Masukkan teks! Contoh: `.b64enc halo`';
    return Buffer.from(text, 'utf-8').toString('base64');
}

export function base64Decode(text: string): string {
    if (!text.trim()) return '❌ Masukkan teks Base64! Contoh: `.b64dec aGFsbw==`';
    return Buffer.from(text.trim(), 'base64').toString('utf-8');
}

export function generatePassword(rawLen: string): string {
    const len = Math.min(64, Math.max(6, parseInt(rawLen, 10) || 12));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let pass = '';
    for (let i = 0; i < len; i++) {
        pass += chars[Math.floor(Math.random() * chars.length)];
    }
    return `🔐 *Password (${len} karakter):*\n\`${pass}\``;
}

export function getCurrentTimeText(): string {
    const now = new Date();
    const wib = now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'medium' });
    const wita = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Makassar' });
    const wit = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jayapura' });
    return `🕒 *Waktu Saat Ini:*\n• WIB: ${wib}\n• WITA: ${wita}\n• WIT: ${wit}`;
}

export function generateUuid(): string {
    return `🆔 *UUID v4:*\n\`${crypto.randomUUID()}\``;
}

export function hashText(text: string): string {
    if (!text) return '❌ Masukkan teks! Contoh: `.hash rahasia`';
    const sha256 = crypto.createHash('sha256').update(text, 'utf-8').digest('hex');
    const md5 = crypto.createHash('md5').update(text, 'utf-8').digest('hex');
    return `🔐 *Hash:*\n• MD5: \`${md5}\`\n• SHA256: \`${sha256}\``;
}

export function textToHex(text: string): string {
    if (!text) return '❌ Masukkan teks! Contoh: `.hex halo`';
    return Buffer.from(text, 'utf-8').toString('hex');
}

export function hexToText(hex: string): string {
    const clean = hex.replace(/\s+/g, '');
    if (!clean || !/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2 !== 0) {
        return '❌ Format Hex tidak valid! Contoh: `.unhex 68616c6f`';
    }
    return Buffer.from(clean, 'hex').toString('utf-8');
}

export function textToBinary(text: string): string {
    if (!text) return '❌ Masukkan teks! Contoh: `.bin hai`';
    return Array.from(Buffer.from(text, 'utf-8'))
        .map((b) => b.toString(2).padStart(8, '0'))
        .join(' ');
}

export function binaryToText(bin: string): string {
    const parts = bin.trim().split(/\s+/).filter(Boolean);
    if (!parts.length || parts.some((p) => !/^[01]{1,8}$/.test(p))) {
        return '❌ Format Biner tidak valid! Contoh: `.unbin 01101000 01101001`';
    }
    return Buffer.from(parts.map((p) => parseInt(p, 2))).toString('utf-8');
}

export function textToMorse(text: string): string {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.morse sos`';
    return text
        .toLowerCase()
        .split('')
        .map((c) => MORSE_MAP[c] || c)
        .join(' ');
}

export function countTextStats(text: string): string {
    if (!text) return '❌ Masukkan teks! Contoh: `.count halo dunia`';
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text.split(/\r?\n/).length;
    return `📊 *Statistik Teks:*\n• Karakter: *${chars}*\n• Kata: *${words}*\n• Baris: *${lines}*`;
}

export function toSlug(text: string): string {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.slug Judul Artikel Baru!`';
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

export function formatJsonText(text: string): string {
    if (!text.trim()) return '❌ Masukkan JSON! Contoh: `.json {"a":1,"b":2}`';
    try {
        const parsed: unknown = JSON.parse(text);
        return '```json\n' + JSON.stringify(parsed, null, 2) + '\n```';
    } catch (e) {
        return `❌ JSON tidak valid: ${(e as Error).message}`;
    }
}

export function playSuit(choice: string): string {
    const user = choice.trim().toLowerCase();
    const valid = ['batu', 'gunting', 'kertas'];
    if (!valid.includes(user)) {
        return '❌ Pilih `batu`, `gunting`, atau `kertas`! Contoh: `.suit batu`';
    }
    const bot = randomItem(valid);
    let result = 'Seri! 🤝';
    if (
        (user === 'batu' && bot === 'gunting') ||
        (user === 'gunting' && bot === 'kertas') ||
        (user === 'kertas' && bot === 'batu')
    ) {
        result = 'Kamu Menang! 🎉';
    } else if (user !== bot) {
        result = 'Bot Menang! 🤖';
    }
    return `✊✌️🖐️ *Suit*\n• Kamu: *${user}*\n• Bot: *${bot}*\n• Hasil: *${result}*`;
}

export function randomNumber(rawArgs: string): string {
    const nums = rawArgs.trim().split(/\s+/).map((n) => parseInt(n, 10)).filter((n) => !Number.isNaN(n));
    let min = 1;
    let max = 100;
    if (nums.length === 1) {
        max = Math.max(1, nums[0]);
    } else if (nums.length >= 2) {
        min = Math.min(nums[0], nums[1]);
        max = Math.max(nums[0], nums[1]);
    }
    const val = Math.floor(Math.random() * (max - min + 1)) + min;
    return `🎰 Angka acak (${min}–${max}): *${val}*`;
}

export function getRandomTruth(): string {
    return `🤫 *Truth:*\n${randomItem(TRUTHS)}`;
}

export function getRandomDare(): string {
    return `🔥 *Dare:*\n${randomItem(DARES)}`;
}

export function getRandomGombal(): string {
    return `💘 *Gombalan:*\n${randomItem(GOMBALS)}`;
}

export function getRandomRiddle(): string {
    return `🧩 *Tebak-Tebakan:*\n${randomItem(RIDDLES)}`;
}
