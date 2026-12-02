const QUOTES = [
    'Jangan menunggu waktu yang tepat, karena waktu tidak akan pernah benar-benar tepat. Mulai saja sekarang.',
    'Kegagalan bukan akhir dari segalanya, tapi guru terbaik sebelum keberhasilan.',
    'Sedikit kemajuan setiap hari jauh lebih baik daripada diam di tempat.',
    'Fokus pada proses, bukan hanya hasil akhir.',
    'Orang sukses bukan yang tidak pernah gagal, tapi yang tidak pernah berhenti mencoba.'
];

const PANTUNS = [
    'Jalan-jalan ke Kota Baru,\nJangan lupa membeli duku.\nKalau kamu sedang ragu,\nIngatlah selalu ada doa untukmu.',
    'Pergi ke pasar membeli jamu,\nJamu diminum terasa hangat.\nWalau rintangan datang bertamu,\nTetaplah tersenyum dan semangat!',
    'Burung merpati terbang melayang,\nHinggap sebentar di pohon jati.\nJanganlah sedih janganlah bimbang,\nRezeki sudah ada yang mengatur pasti.',
    'Makan siang pakai ikan patin,\nMinumnya es kelapa muda.\nBekerja keras jangan lupa batin,\nAgar hidup tenang dan bahagia.'
];

const FACTS = [
    'Madu adalah satu-satunya makanan alami yang tidak pernah basi bahkan setelah ribuan tahun.',
    'Gurita memiliki tiga jantung dan darah berwarna biru.',
    'Kilat lima kali lebih panas daripada permukaan matahari.',
    'Pisang secara botani termasuk buah beri, sedangkan stroberi bukan.',
    'Sidik jari koala hampir identik dengan sidik jari manusia.'
];

const KHODAMS = [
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

export function randomItem(list) {
    return list[Math.floor(Math.random() * list.length)];
}

export function getRandomQuote() {
    return `💬 *Quote Hari Ini:*\n"${randomItem(QUOTES)}"`;
}

export function getRandomPantun() {
    return `📜 *Pantun:*\n${randomItem(PANTUNS)}`;
}

export function getRandomFact() {
    return `🧠 *Fakta Unik:*\n${randomItem(FACTS)}`;
}

export function checkKhodam(name) {
    const clean = name.trim();
    if (!clean) return '❌ Masukkan nama! Contoh: `.khodam Budi`';
    let hash = 0;
    for (const ch of clean.toLowerCase()) {
        hash = (hash * 31 + ch.charCodeAt(0)) % 100000;
    }
    const khodam = KHODAMS[hash % KHODAMS.length];
    return `🔮 *Cek Khodam*\n• Nama: *${clean}*\n• Khodam: *${khodam}*`;
}

export function checkJodoh(rawArgs) {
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

export function safeCalculate(expr) {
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

const MAGIC_ANSWERS = [
    'Ya, tentu saja! ✅',
    'Tidak! ❌',
    'Mungkin saja 🤔',
    'Coba tanya lagi nanti 🔄',
    'Pasti berhasil! 🔥',
    'Sepertinya tidak 😅'
];

export function rollDice() {
    const val = Math.floor(Math.random() * 6) + 1;
    return `🎲 Dadu menunjukkan angka: *${val}*`;
}

export function flipCoin() {
    const side = Math.random() < 0.5 ? 'Angka 🪙' : 'Gambar 🦅';
    return `🪙 Hasil lempar koin: *${side}*`;
}

export function pickRandomOption(rawArgs) {
    const opts = rawArgs.split('|').map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2) {
        return '❌ Berikan minimal 2 pilihan dipisah `|`! Contoh: `.pilih Bakso|Mie Ayam|Sate`';
    }
    return `🎯 Pilihan jatuh ke: *${randomItem(opts)}*`;
}

export function rateSomething(subject) {
    const clean = subject.trim();
    if (!clean) return '❌ Masukkan sesuatu untuk dirating! Contoh: `.rate ketampananku`';
    const score = Math.floor(Math.random() * 101);
    return `⭐ Rating untuk *${clean}*: *${score}%*`;
}

export function askMagicShell(question) {
    if (!question.trim()) return '❌ Tanyakan sesuatu! Contoh: `.apakah aku kaya`';
    return `🐚 *Kerang Ajaib:*\n${randomItem(MAGIC_ANSWERS)}`;
}

export function toAlayText(text) {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.alay halo semuanya`';
    const map = { a: '4', i: '1', e: '3', o: '0', s: '5', g: '9', t: '7' };
    return text
        .split('')
        .map((c, idx) => map[c.toLowerCase()] || (idx % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
        .join('');
}

export function reverseText(text) {
    if (!text.trim()) return '❌ Masukkan teks! Contoh: `.balik halo`';
    return text.split('').reverse().join('');
}

export function base64Encode(text) {
    if (!text) return '❌ Masukkan teks! Contoh: `.b64enc halo`';
    return Buffer.from(text, 'utf-8').toString('base64');
}

export function base64Decode(text) {
    if (!text.trim()) return '❌ Masukkan teks Base64! Contoh: `.b64dec aGFsbw==`';
    return Buffer.from(text.trim(), 'base64').toString('utf-8');
}

export function generatePassword(rawLen) {
    const len = Math.min(64, Math.max(6, parseInt(rawLen, 10) || 12));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let pass = '';
    for (let i = 0; i < len; i++) {
        pass += chars[Math.floor(Math.random() * chars.length)];
    }
    return `🔐 *Password (${len} karakter):*\n\`${pass}\``;
}

export function getCurrentTimeText() {
    const now = new Date();
    const wib = now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'medium' });
    const wita = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Makassar' });
    const wit = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jayapura' });
    return `🕒 *Waktu Saat Ini:*\n• WIB: ${wib}\n• WITA: ${wita}\n• WIT: ${wit}`;
}
