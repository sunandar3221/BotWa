import fs from 'fs/promises';
import path from 'path';

const CONFIG_PATH = path.resolve('./ai_config.json');

export const AI_PROVIDERS = {
    gemini: {
        name: 'Google Gemini',
        defaultModel: 'gemini-2.5-flash',
        url: (model, apiKey) =>
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    },
    openai: {
        name: 'OpenAI',
        defaultModel: 'gpt-4o-mini',
        url: 'https://api.openai.com/v1/chat/completions'
    },
    groq: {
        name: 'Groq',
        defaultModel: 'llama-3.3-70b-versatile',
        url: 'https://api.groq.com/openai/v1/chat/completions'
    },
    openrouter: {
        name: 'OpenRouter',
        defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
        url: 'https://openrouter.ai/api/v1/chat/completions'
    },
    deepseek: {
        name: 'DeepSeek',
        defaultModel: 'deepseek-chat',
        url: 'https://api.deepseek.com/chat/completions'
    }
};

export async function loadAiConfig() {
    try {
        const raw = await fs.readFile(CONFIG_PATH, 'utf-8');
        return JSON.parse(raw);
    } catch {
        return { activeProvider: '', providers: {} };
    }
}

export async function saveAiConfig(config) {
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

export async function setupAiProvider(argsText) {
    const parts = argsText.trim().split(/\s+/).filter(Boolean);
    const config = await loadAiConfig();
    const providerList = Object.keys(AI_PROVIDERS).join(', ');

    if (parts.length === 0) {
        const active = config.activeProvider || 'Belum diatur';
        const configured = Object.keys(config.providers || {});
        return [
            `*⚙️ Pengaturan AI (.aisetup)*`,
            `• Provider Aktif: *${active}*`,
            `• Sudah Dikonfigurasi: ${configured.length ? configured.join(', ') : '_kosong_'}`,
            `• Provider Tersedia: \`${providerList}\``,
            ``,
            `*Cara Setup:*`,
            `\`.aisetup <provider> <api_key> [model]\``,
            `Contoh:`,
            `• \`.aisetup gemini AIzaSy...\``,
            `• \`.aisetup groq gsk_...\``,
            `• \`.aisetup openai sk-... gpt-4o-mini\``,
            ``,
            `*Ganti Provider Aktif:*`,
            `\`.aisetup provider <nama>\``
        ].join('\n');
    }

    if (parts[0].toLowerCase() === 'provider' && parts[1]) {
        const target = parts[1].toLowerCase();
        if (!AI_PROVIDERS[target]) {
            return `❌ Provider \`${target}\` tidak dikenal. Pilihan: \`${providerList}\``;
        }
        if (!config.providers?.[target]?.apiKey) {
            return `❌ Provider \`${target}\` belum punya API key. Jalankan:\n\`.aisetup ${target} <api_key>\``;
        }
        config.activeProvider = target;
        await saveAiConfig(config);
        return `✅ Provider AI aktif diganti ke *${AI_PROVIDERS[target].name}* (\`${config.providers[target].model}\`).`;
    }

    const provider = parts[0].toLowerCase();
    const apiKey = parts[1];
    const model = parts[2] || AI_PROVIDERS[provider]?.defaultModel;

    if (!AI_PROVIDERS[provider]) {
        return `❌ Provider \`${provider}\` tidak dikenal.\nPilihan tersedia: \`${providerList}\``;
    }
    if (!apiKey) {
        return `❌ API key belum dimasukkan!\nContoh: \`.aisetup ${provider} <api_key>\``;
    }

    config.activeProvider = provider;
    config.providers = config.providers || {};
    config.providers[provider] = { apiKey, model };
    await saveAiConfig(config);

    return `✅ *${AI_PROVIDERS[provider].name}* berhasil disimpan & diaktifkan!\n• Model: \`${model}\`\n• Sekarang kamu bisa pakai \`.ai <pertanyaan>\``;
}

export async function askAi(prompt) {
    const config = await loadAiConfig();
    const providerKey = config.activeProvider;
    const providerCfg = config.providers?.[providerKey];

    if (!providerKey || !providerCfg?.apiKey) {
        return '⚠️ AI belum disetup. Ketik `.aisetup` untuk melihat cara memilih provider & memasukkan API key.';
    }

    const spec = AI_PROVIDERS[providerKey];
    const model = providerCfg.model || spec.defaultModel;

    if (providerKey === 'gemini') {
        const res = await fetch(spec.url(model, providerCfg.apiKey), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data?.error?.message || `HTTP ${res.status}`);
        }
        const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('')?.trim();
        return reply || '⚠️ AI tidak mengembalikan jawaban.';
    }

    // OpenAI-compatible providers: openai, groq, openrouter, deepseek
    const res = await fetch(spec.url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${providerCfg.apiKey}`
        },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }]
        })
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    const reply = data?.choices?.[0]?.message?.content?.trim();
    return reply || '⚠️ AI tidak mengembalikan jawaban.';
}
