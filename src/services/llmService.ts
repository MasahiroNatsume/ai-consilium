// Interfaces
export interface LLMMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface LLMModel {
    id: string;
    name: string;
    provider: 'ollama' | 'google' | 'groq' | 'mistral' | 'deepseek' | 'anthropic' | 'cohere' | 'openrouter';
}

import { Ollama } from 'ollama/browser'; // Use browser build if available or just fetch manually to avoid node dependencies in browser

// Environment Variables
const GOOGLE_KEYS = [
    import.meta.env.VITE_GOOGLE_API_KEY,
    import.meta.env.VITE_GOOGLE_API_KEY_2,
    import.meta.env.VITE_GOOGLE_API_KEY_3,
    import.meta.env.VITE_GOOGLE_API_KEY_4,
    import.meta.env.VITE_GOOGLE_API_KEY_5
].filter(Boolean);
let currentGoogleKeyIndex = 0;
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const MISTRAL_API_KEY = import.meta.env.VITE_MISTRAL_API_KEY || '';
const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || '';
const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY || '';
const COHERE_API_KEY = import.meta.env.VITE_COHERE_API_KEY || '';
const OPENROUTER_KEYS = [
    import.meta.env.VITE_OPENROUTER_API_KEY,
    import.meta.env.VITE_OPENROUTER_API_KEY_2,
    import.meta.env.VITE_OPENROUTER_API_KEY_3
].filter(Boolean);

const OLLAMA_HOST = import.meta.env.VITE_OLLAMA_HOST || 'http://127.0.0.1:11434';

// Ollama Instance
const ollama = new Ollama({ host: OLLAMA_HOST });

// Stable model whitelist (only reliable, production-ready models)
const STABLE_MODELS = {
    // ollama: [], // User must manually add pulled models
    google: ['gemini-2.0-flash-001', 'gemini-2.0-pro-exp-02-05'], // Stable Gemini models
    groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'], // Stable Llama models
    deepseek: ['deepseek-chat'], // Stable DeepSeek model
    mistral: ['mistral-large-latest'], // Stable Mistral model
    anthropic: ['claude-3-5-sonnet-latest'], // Stable Claude model
    cohere: ['command-r-plus'], // Stable Cohere model
    openrouter: [
        'meta-llama/llama-3.3-70b-instruct:free', // Agent 1 (Intelligence)
        'tngtech/deepseek-r1t2-chimera:free', // Agent 2 (Reasoning)
        'openai/gpt-oss-120b:free', // Agent 3 (Diversity)
        'openrouter/free', // Fallback / Auto Selection

        // New Models (Phase 11)
        'google/gemma-3-27b-it:free',
        'openai/gpt-oss-20b:free'
    ]
};

let currentRouterKeyIndex = 0;

export class LLMService {
    static async getModels(): Promise<LLMModel[]> {
        const models: LLMModel[] = [];

        // 1. Ollama (Local/Cloud)
        try {
            const ollamaList = await ollama.list();
            ollamaList.models.forEach(m => {
                // Prefix with 'ollama:' to ensure correct routing (avoid OpenRouter confusion)
                models.push({ id: `ollama:${m.name}`, name: `[Ollama] ${m.name}`, provider: 'ollama' });
            });
        } catch (e) {
            console.warn('Ollama not reachable at ' + OLLAMA_HOST);
        }

        // 2. Google Gemini - Fetch available models dynamically
        if (GOOGLE_KEYS.length > 0) {
            try {
                const geminiModels = await this.getGeminiModels();
                // Filter to only stable models
                const stableGemini = geminiModels.filter(m =>
                    STABLE_MODELS.google.some(stable => m.id.includes(stable))
                );
                models.push(...stableGemini);
            } catch (e) {
                console.warn('Failed to fetch Gemini models:', e);
                // Fallback to hardcoded stable models
                STABLE_MODELS.google.forEach(id => {
                    models.push({
                        id,
                        name: `[Google] ${id}`,
                        provider: 'google'
                    });
                });
            }
        }

        // 3. Groq - Only stable models
        if (GROQ_API_KEY) {
            STABLE_MODELS.groq.forEach(id => {
                const displayName = id.replace('llama-', 'Llama ').replace('-', ' ');
                models.push({ id, name: `[Groq] ${displayName}`, provider: 'groq' });
            });
        }

        // 4. DeepSeek - Only stable models
        if (DEEPSEEK_API_KEY) {
            STABLE_MODELS.deepseek.forEach(id => {
                models.push({ id, name: `[DeepSeek] ${id}`, provider: 'deepseek' });
            });
        }

        // 5. Mistral - Only stable models
        if (MISTRAL_API_KEY) {
            STABLE_MODELS.mistral.forEach(id => {
                models.push({ id, name: `[Mistral] ${id}`, provider: 'mistral' });
            });
        }

        // 6. Anthropic - Only stable models
        if (ANTHROPIC_API_KEY) {
            STABLE_MODELS.anthropic.forEach(id => {
                models.push({ id, name: `[Anthropic] ${id}`, provider: 'anthropic' });
            });
        }

        // 7. Cohere - Only stable models
        if (COHERE_API_KEY) {
            STABLE_MODELS.cohere.forEach(id => {
                models.push({ id, name: `[Cohere] ${id}`, provider: 'cohere' });
            });
        }

        // 8. OpenRouter - Free Models
        if (OPENROUTER_KEYS.length > 0) {
            STABLE_MODELS.openrouter.forEach(id => {
                // Shorten display names for UI
                let displayName = id.split('/').pop()?.replace(':free', '') || id;
                if (id.includes('llama-3.3-70b')) displayName = 'Llama 3.3 70B (Free)';
                else if (id.includes('deepseek-r1')) displayName = 'DeepSeek R1 (Free)';
                else if (id.includes('gemini-2.0-flash-lite')) displayName = 'Gemini 2.0 Flash Lite (Free)';
                else if (id.includes('gemma-3-27b')) displayName = 'Gemma 3 27B (Free)';
                else if (id.includes('gpt-oss-20b')) displayName = 'GPT OSS 20B (Free)';
                else if (id.includes('trinity-large')) displayName = 'Trinity Large (Free)';
                else if (id.includes('openrouter/free')) displayName = 'OpenRouter Auto (Free)';
                else if (id.includes('gemini-2.0-pro')) displayName = 'Gemini 2.0 Pro (Free)';

                models.push({ id, name: `[OpenRouter] ${displayName}`, provider: 'openrouter' as any });
            });
        }

        return models;
    }

    static async chat(modelId: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        let provider = '';

        // Prioritize explicit provider prefixes
        if (modelId.startsWith('ollama:')) {
            provider = 'ollama';
        }
        else if (modelId.includes('/') || modelId.endsWith(':free') || modelId === 'openrouter/free') {
            provider = 'openrouter';
        }
        else if (modelId.startsWith('gemini')) provider = 'google';
        else if (['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'].includes(modelId)) provider = 'groq';
        else if (modelId.startsWith('deepseek')) provider = 'deepseek';
        else if (modelId.startsWith('mistral')) provider = 'mistral';
        else if (modelId.startsWith('claude')) provider = 'anthropic';
        else if (modelId.startsWith('command')) provider = 'cohere';
        else if (!modelId.includes('/')) provider = 'ollama'; // Fallback for legacy/other local names

        switch (provider) {
            case 'google': return this.chatGoogle(modelId, messages, options);
            case 'groq': return this.chatGroq(modelId, messages, options);
            case 'deepseek': return this.chatDeepSeek(modelId, messages, options);
            case 'mistral': return this.chatMistral(modelId, messages, options);
            case 'anthropic': return this.chatAnthropic(modelId, messages, options);
            case 'cohere': return this.chatCohere(modelId, messages, options);
            case 'openrouter': return this.chatOpenRouter(modelId, messages, options);
            case 'ollama': return this.chatOllama(modelId, messages, options);
            default: throw new Error(`Unknown provider or model: ${modelId}`);
        }
    }

    static async checkModelStatus(modelId: string): Promise<boolean> {
        // Skip check for Ollama models as requested
        if (modelId.startsWith('ollama:') || !modelId.includes('/')) {
            return true;
        }

        try {
            // Send a tiny request to check availability
            await this.chat(modelId, [{ role: 'user', content: 'hi' }], { max_tokens: 1 });
            return true;
        } catch (e) {
            console.warn(`Health Check Failed for ${modelId}:`, e);
            return false;
        }
    }

    static async chatOpenRouter(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        let lastError: any;

        // Try each key at most once in a sequence if failures occur
        for (let attempt = 0; attempt < OPENROUTER_KEYS.length; attempt++) {
            const currentKey = OPENROUTER_KEYS[currentRouterKeyIndex];

            try {
                const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${currentKey}`,
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:5173",
                        "X-Title": "AI-Consilium"
                    },
                    body: JSON.stringify({
                        model,
                        messages,
                        temperature: options?.temperature || 0.7,
                        max_tokens: options?.max_tokens
                    })
                });

                if (!response.ok) {
                    // Check for rate limit (429) or payment issue (402)
                    if (response.status === 429 || response.status === 402) {
                        console.warn(`OpenRouter Key ${currentRouterKeyIndex + 1} exhausted/rate-limited (${response.status}). Switching to next key...`);
                        currentRouterKeyIndex = (currentRouterKeyIndex + 1) % OPENROUTER_KEYS.length;
                        continue; // Retry with new key
                    }

                    const errorText = await response.text();
                    throw new Error(`OpenRouter API Error: ${errorText}`);
                }

                const data = await response.json();
                return data.choices[0]?.message?.content || "";

            } catch (e: any) {
                lastError = e;
                // If the error was explicitly thrown above (non-switchable), rethrow it.
                // We only continue the loop if we explicitly decided to switch keys (via 'continue').
                // Wait, 'continue' skips the catch block? No, continue is inside try?
                // Actually 'continue' is not allowed inside a try block to control the loop?
                // It IS allowed if the loop is outside.

                // Let's refactor to be clearer. 'continue' inside 'try' works in JS/TS.
                // However, if we threw an error, we land in catch.
                // So the logic above: 
                // if 429/402 -> update index -> continue. This works and skips catch.
                // if other error -> throw -> catch -> rethrow.

                // What if fetch fails (network)?
                // We might want to switch keys on network failure? Probably not, connection issue is likely global.
                // So we assume valid failure unless handled above.
                if (!e.message.includes("OpenRouter API Error") && !e.message.includes("exhausted")) {
                    // Network checks?
                    // For now, let's keep it simple: only rotating on 429/402 response status which is handled in the try block.
                    throw e;
                }
                throw e; // Rethrow strict API errors
            }
        }

        throw lastError || new Error("All OpenRouter keys failed.");
    }

    // ... other methods ...

    // Helper to fetch available Gemini models from API
    private static async getGeminiModels(): Promise<LLMModel[]> {
        let lastError: any;

        for (let attempt = 0; attempt < GOOGLE_KEYS.length; attempt++) {
            const currentKey = GOOGLE_KEYS[currentGoogleKeyIndex];
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${currentKey}`;
                const response = await fetch(url);

                if (!response.ok) {
                    if (response.status === 429 || response.status === 403) {
                        console.warn(`Google Key ${currentGoogleKeyIndex + 1} exhausted (${response.status}). Switching...`);
                        currentGoogleKeyIndex = (currentGoogleKeyIndex + 1) % GOOGLE_KEYS.length;
                        continue;
                    }
                    throw new Error(`Failed to fetch Gemini models: ${response.status}`);
                }

                const data = await response.json();
                const models: LLMModel[] = [];

                // Filter models that support generateContent
                for (const model of data.models || []) {
                    const supportedMethods = model.supportedGenerationMethods || [];
                    if (supportedMethods.includes('generateContent')) {
                        // Extract model name from 'models/gemini-...' format
                        const modelId = model.name.replace('models/', '');
                        const displayName = model.displayName || modelId;
                        models.push({
                            id: modelId,
                            name: `[Google] ${displayName}`,
                            provider: 'google'
                        });
                    }
                }
                return models;

            } catch (e: any) {
                lastError = e;
                if (!e.message.includes('Failed to fetch') && !e.message.includes('exhausted')) {
                    throw e;
                }
            }
        }
        throw lastError || new Error("All Google keys failed to fetch models.");
    }

    // --- Private Implementations ---

    private static async chatOllama(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        try {
            // Remove 'ollama:' prefix if present
            const actualModel = model.replace('ollama:', '');
            const response = await ollama.chat({
                model: actualModel,
                messages: messages,
                options: {
                    num_predict: options?.max_tokens,
                    temperature: options?.temperature,
                },
                keep_alive: -1 // Keep model loaded in memory indefinitely to avoid reload delays
            });
            return response.message.content;
        } catch (e) {
            console.error('Ollama Chat Error:', e);
            throw e;
        }
    }

    private static async chatGoogle(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        let lastError: any;

        let systemMessage = messages.find(m => m.role === 'system');
        let userMessages = messages.filter(m => m.role !== 'system');

        // Fix for "contents is not specified" error:
        // If there are no user messages, but there is a system message,
        // treat the system message as the user prompt (content).
        // Gemini requires at least one message in 'contents'.
        if (userMessages.length === 0 && systemMessage) {
            userMessages = [{ role: 'user', content: systemMessage.content }];
            systemMessage = undefined; // Do not duplicate as systemInstruction
        }

        const body = {
            contents: userMessages.map(m => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }]
            })),
            generationConfig: {
                maxOutputTokens: options?.max_tokens || 2000,
                temperature: options?.temperature || 0.7
            },
            ...(systemMessage && { systemInstruction: { parts: [{ text: systemMessage.content }] } })
        };

        for (let attempt = 0; attempt < GOOGLE_KEYS.length; attempt++) {
            const currentKey = GOOGLE_KEYS[currentGoogleKeyIndex];
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${currentKey}`;

                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });

                if (!response.ok) {
                    if (response.status === 429 || response.status === 403) {
                        console.warn(`Google Key ${currentGoogleKeyIndex + 1} exhausted (${response.status}). Switching...`);
                        currentGoogleKeyIndex = (currentGoogleKeyIndex + 1) % GOOGLE_KEYS.length;

                        // Add a small delay before retrying with the next key to avoid tight loop bombardment
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        continue;
                    }

                    const errorText = await response.text();
                    console.error('Google API Error Details:', {
                        status: response.status,
                        statusText: response.statusText,
                        url: url,
                        model: model,
                        errorBody: errorText
                    });
                    throw new Error(`Google API Error (${response.status}): ${errorText}`);
                }

                const data = await response.json();
                const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

                if (!responseText) {
                    console.error('[Google API] Unexpected response structure:', JSON.stringify(data, null, 2));
                }

                return responseText || 'No response';

            } catch (e: any) {
                lastError = e;
                if (!e.message.includes("Google API Error") && !e.message.includes("exhausted")) {
                    throw e;
                }
            }
        }
        throw lastError || new Error("All Google keys failed.");
    }

    private static async chatGroq(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: options?.max_tokens || 2000,
                temperature: options?.temperature || 0.7
            })
        });

        if (!response.ok) throw new Error(`${model} API Error: ${await response.text()}`);
        const data = await response.json();
        const responseText = data.choices?.[0]?.message?.content;

        if (!responseText) {
            console.warn('[Groq API] Empty response, retrying once...');
            // Retry once
            const retryResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${GROQ_API_KEY}`
                },
                body: JSON.stringify({
                    model,
                    messages,
                    max_tokens: options?.max_tokens || 2000,
                    temperature: options?.temperature || 0.7
                })
            });

            if (!retryResponse.ok) throw new Error(`${model} API Retry Error: ${await retryResponse.text()}`);
            const retryData = await retryResponse.json();
            const retryText = retryData.choices?.[0]?.message?.content;

            if (!retryText) {
                console.error('[Groq API] Retry failed, unexpected response:', JSON.stringify(retryData, null, 2));
                throw new Error('Groq API returned empty response after retry');
            }
            return retryText;
        }

        return responseText;
    }

    private static async chatDeepSeek(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        if (!DEEPSEEK_API_KEY) throw new Error('DeepSeek API Key is missing. Please set VITE_DEEPSEEK_API_KEY.');
        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: options?.max_tokens || 2000,
                temperature: options?.temperature || 0.7
            })
        });

        if (!response.ok) throw new Error(`${model} API Error: ${await response.text()}`);
        const data = await response.json();
        return data.choices?.[0]?.message?.content || 'No response';
    }

    private static async chatMistral(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${MISTRAL_API_KEY}`
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: options?.max_tokens || 2000,
                temperature: options?.temperature || 0.7
            })
        });

        if (!response.ok) throw new Error(`${model} API Error: ${await response.text()}`);
        const data = await response.json();
        return data.choices?.[0]?.message?.content || 'No response';
    }

    private static async chatAnthropic(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        const url = 'https://api.anthropic.com/v1/messages';
        // Anthropic requires 'x-api-key' and 'anthropic-version'
        // System prompt is top-level parameter
        const systemMessage = messages.find(m => m.role === 'system');
        const apiMessages = messages.filter(m => m.role !== 'system');

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
                // Browser might block this due to CORS if not proxied or allowed.
                // Anthropic usually requires backend proxy or specific CORS headers.
                // Assuming standard fetch for now, user might face CORS if calling directly from browser.
                // NOTE: Anthropic dangerous-allow-browser header might be needed.
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
                model: model,
                messages: apiMessages,
                system: systemMessage?.content,
                max_tokens: options?.max_tokens || 1024,
                temperature: options?.temperature || 0.7
            })
        });

        if (!response.ok) throw new Error(`Anthropic API Error: ${await response.text()}`);
        const data = await response.json();
        return (data.content?.[0] as any)?.text || 'No response';
    }

    private static async chatCohere(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        const url = 'https://api.cohere.com/v1/chat';
        // Cohere Chat API is different.
        // It takes 'message' (last user message) and 'chat_history' (previous messages).
        const history = [...messages];
        const lastMsg = history.pop();
        if (!lastMsg || lastMsg.role !== 'user') throw new Error("Cohere expects last message to be from user");

        const chatHistory = history.map(m => ({
            role: m.role === 'assistant' ? 'CHATBOT' : (m.role === 'system' ? 'SYSTEM' : 'USER'),
            message: m.content
        }));

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${COHERE_API_KEY}`
            },
            body: JSON.stringify({
                model: model,
                message: lastMsg.content,
                chat_history: chatHistory,
                max_tokens: options?.max_tokens,
                temperature: options?.temperature || 0.7
                // connectors: [{ id: 'web-search' }] // Optional web search
            })
        });

        if (!response.ok) throw new Error(`Cohere API Error: ${await response.text()}`);
        const data = await response.json();
        return data.text || 'No response';
    }
}
