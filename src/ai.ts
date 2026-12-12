import fs from 'fs/promises';
import path from 'path';

/** Satu pesan dalam riwayat percakapan AI. */
interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

/** Konfigurasi kredensial satu provider AI. */
interface ProviderConfig {
    apiKey?: string;
    model?: string;
    accountId?: string;
    workerUrl?: string;
}

/** Struktur file `ai_config.json`. */
interface AiConfig {
    activeProvider: string;
    providers: Record<string, ProviderConfig>;
}

/** Spesifikasi statis sebuah provider AI. */
interface AiProviderSpec {
    name: string;
    defaultModel: string;
    url: string | ((model: string, credential: string) => string);
}

const CONFIG_PATH = path.resolve('./ai_config.json');
const MAX_HISTORY_MESSAGES = 20;
const chatHistories = new Map<string, ChatMessage[]>();

export function clearAiHistory(jid: string): void {
    chatHistories.delete(jid);
}

export const AI_PROVIDERS: Record<string, AiProviderSpec> = {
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
    },
    cloudflare: {
        name: 'Cloudflare Workers AI',
        defaultModel: '@cf/meta/llama-3.1-8b-instruct',
        url: (model, accountId) =>
            `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`
    }
};

export async function loadAiConfig(): Promise<AiConfig> {
    try {
        const raw = await fs.readFile(CONFIG_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<AiConfig>;
        return {
            activeProvider: parsed.activeProvider || '',
            providers: parsed.providers || {}
        };
    } catch {
        return { activeProvider: '', providers: {} };
    }
}

export async function saveAiConfig(config: AiConfig): Promise<void> {
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

export async function setupAiProvider(argsText: string): Promise<string> {
    const parts = argsText.trim().split(/\s+/).filter(Boolean);
    const config = await loadAiConfig();
    const providerList = Object.keys(AI_PROVIDERS).join(', ');

    if (parts.length === 0) {
        const active = config.activeProvider || 'Belum diatur';
        const activeModel = config.providers?.[active]?.model || '-';
        const configured = Object.keys(config.providers || {});
        return [
            `*⚙️ Pengaturan AI (.aisetup)*`,
            `• Provider Aktif: *${active}* (\`${activeModel}\`)`,
            `• Sudah Dikonfigurasi: ${configured.length ? configured.join(', ') : '_kosong_'}`,
            `• Provider Tersedia: \`${providerList}\``,
            ``,
            `*Cara Setup:*`,
            `• \`.aisetup <provider> <api_key> [model]\``,
            `• Cloudflare Workers AI: \`.aisetup cloudflare <account_id> <api_token> [model]\``,
            `• Custom Worker URL: \`.aisetup cloudflare https://worker-anda.workers.dev [api_key] [model]\``,
            ``,
            `*Ganti Model Tanpa Ulang Token/Provider:*`,
            `• \`.aisetup model <nama_model>\``,
            ``,
            `*Ganti Provider Aktif:*`,
            `• \`.aisetup provider <nama>\``
        ].join('\n');
    }

    const sub = parts[0].toLowerCase();

    // Ganti model langsung tanpa perlu masukkan token & provider lagi
    if (sub === 'model') {
        const newModel = parts[1];
        if (!newModel) {
            return '❌ Masukkan nama model! Contoh:\n`.aisetup model gemini-2.5-pro`\n`.aisetup model @cf/meta/llama-3.3-70b-instruct-fp8-fast`';
        }
        const active = config.activeProvider;
        if (!active || !config.providers?.[active]) {
            return '❌ Belum ada provider AI yang aktif. Setup dulu dengan `.aisetup`.';
        }
        config.providers[active].model = newModel;
        await saveAiConfig(config);
        return `✅ Model untuk *${AI_PROVIDERS[active]?.name || active}* diubah ke \`${newModel}\` (token tetap tersimpan).`;
    }

    // Ganti provider aktif tanpa perlu masukkan token lagi
    if (sub === 'provider' && parts[1]) {
        const target = parts[1].toLowerCase();
        if (!AI_PROVIDERS[target]) {
            return `❌ Provider \`${target}\` tidak dikenal. Pilihan: \`${providerList}\``;
        }
        if (!config.providers?.[target]?.apiKey && !config.providers?.[target]?.workerUrl) {
            return `❌ Provider \`${target}\` belum disetup. Jalankan \`.aisetup\` untuk melihat formatnya.`;
        }
        config.activeProvider = target;
        await saveAiConfig(config);
        return `✅ Provider AI aktif diganti ke *${AI_PROVIDERS[target].name}* (\`${config.providers[target].model}\`).`;
    }

    const provider = sub;
    if (!AI_PROVIDERS[provider]) {
        return `❌ Provider \`${provider}\` tidak dikenal.\nPilihan tersedia: \`${providerList}\``;
    }

    config.providers = config.providers || {};

    // Setup khusus Cloudflare Workers AI / Custom Worker URL
    if (provider === 'cloudflare') {
        const arg1 = parts[1];
        if (!arg1) {
            return '❌ Format Cloudflare:\n• `.aisetup cloudflare <account_id> <api_token> [model]`\n• `.aisetup cloudflare https://worker-anda.workers.dev [api_key] [model]`';
        }

        if (arg1.startsWith('http://') || arg1.startsWith('https://')) {
            const workerUrl = arg1;
            const apiKey = parts[2] || '';
            const model = parts[3] || AI_PROVIDERS.cloudflare.defaultModel;
            config.activeProvider = 'cloudflare';
            config.providers.cloudflare = { workerUrl, apiKey, model };
            await saveAiConfig(config);
            return `✅ *Cloudflare Worker* berhasil disimpan!\n• URL: \`${workerUrl}\`\n• Model: \`${model}\``;
        }

        let accountId = arg1;
        let apiKey = parts[2];
        let model = parts[3];
        if (arg1.includes(':')) {
            const [acc, tok] = arg1.split(':');
            accountId = acc;
            apiKey = tok;
            model = parts[2];
        }

        if (!accountId || !apiKey) {
            return '❌ Masukkan Account ID dan API Token Cloudflare!\nContoh: `.aisetup cloudflare <account_id> <api_token>`';
        }
        const finalModel = model || AI_PROVIDERS.cloudflare.defaultModel;
        config.activeProvider = 'cloudflare';
        config.providers.cloudflare = { accountId, apiKey, model: finalModel };
        await saveAiConfig(config);
        return `✅ *Cloudflare Workers AI* berhasil disimpan & diaktifkan!\n• Model: \`${finalModel}\`\n• Ganti model kapan saja dengan \`.aisetup model <nama_model>\``;
    }

    const apiKey = parts[1];
    const model = parts[2] || AI_PROVIDERS[provider].defaultModel;

    if (!apiKey) {
        return `❌ API key belum dimasukkan!\nContoh: \`.aisetup ${provider} <api_key>\``;
    }

    config.activeProvider = provider;
    config.providers[provider] = { apiKey, model };
    await saveAiConfig(config);

    return `✅ *${AI_PROVIDERS[provider].name}* berhasil disimpan & diaktifkan!\n• Model: \`${model}\`\n• Sekarang kamu bisa pakai \`.ai <pertanyaan>\``;
}

export async function askAi(prompt: string, chatId = 'default'): Promise<string> {
    const config = await loadAiConfig();
    const providerKey = config.activeProvider;
    const providerCfg = config.providers?.[providerKey];

    if (!providerKey || !providerCfg || (!providerCfg.apiKey && !providerCfg.workerUrl)) {
        return '⚠️ AI belum disetup. Ketik `.aisetup` untuk melihat cara memilih provider & memasukkan API key.';
    }

    const spec = AI_PROVIDERS[providerKey];
    const model = providerCfg.model || spec.defaultModel;

    const history = chatHistories.get(chatId) || [];
    const messages: ChatMessage[] = [...history, { role: 'user', content: prompt }];

    let reply = '';

    if (providerKey === 'gemini') {
        const contents = messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }));
        const url = typeof spec.url === 'function' ? spec.url(model, providerCfg.apiKey || '') : spec.url;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents,
                generationConfig: { maxOutputTokens: 4096 }
            })
        });
        const data: any = await res.json();
        if (!res.ok) {
            throw new Error(data?.error?.message || `HTTP ${res.status}`);
        }
        reply = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('')?.trim() || '';
    } else if (providerKey === 'cloudflare') {
        const endpoint =
            providerCfg.workerUrl ||
            (typeof spec.url === 'function' ? spec.url(model, providerCfg.accountId || '') : spec.url);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (providerCfg.apiKey) {
            headers.Authorization = `Bearer ${providerCfg.apiKey}`;
        }
        const res = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model,
                messages,
                max_tokens: 2048
            })
        });
        const data: any = await res.json();
        if (!res.ok || data?.success === false) {
            const errMsg = data?.errors?.[0]?.message || data?.error?.message || `HTTP ${res.status}`;
            throw new Error(errMsg);
        }
        reply = String(
            data?.result?.response ||
                data?.result?.choices?.[0]?.message?.content ||
                data?.choices?.[0]?.message?.content ||
                data?.response ||
                ''
        ).trim();
    } else {
        // OpenAI-compatible providers: openai, groq, openrouter, deepseek
        const url = typeof spec.url === 'function' ? spec.url(model, providerCfg.apiKey || '') : spec.url;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${providerCfg.apiKey}`
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: 4096
            })
        });
        const data: any = await res.json();
        if (!res.ok) {
            throw new Error(data?.error?.message || `HTTP ${res.status}`);
        }
        reply = data?.choices?.[0]?.message?.content?.trim() || '';
    }

    if (!reply) {
        return '⚠️ AI tidak mengembalikan jawaban.';
    }

    // Simpan riwayat percakapan per chat agar AI ingat konteks sebelumnya
    const updated: ChatMessage[] = [...messages, { role: 'assistant', content: reply }];
    chatHistories.set(chatId, updated.slice(-MAX_HISTORY_MESSAGES));

    return reply;
}
