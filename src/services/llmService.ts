import { Ollama } from 'ollama/browser';

// Interfaces
export interface LLMMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface LLMModel {
    id: string;
    name: string;
    provider: 'ollama' | 'google' | 'groq' | 'mistral' | 'deepseek' | 'anthropic' | 'cohere';
}

// Environment Variables
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || '';
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const MISTRAL_API_KEY = import.meta.env.VITE_MISTRAL_API_KEY || '';
const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || '';
const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY || '';
const COHERE_API_KEY = import.meta.env.VITE_COHERE_API_KEY || '';

// Ollama Instance
const ollama = new Ollama({ host: 'http://127.0.0.1:11434' });


// Stable model whitelist (only reliable, production-ready models)
const STABLE_MODELS = {
    ollama: [], // User must manually add pulled models
    google: ['gemini-2.0-flash-001', 'gemini-2.0-pro-exp-02-05'], // Stable Gemini models
    groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'], // Stable Llama models
    deepseek: ['deepseek-chat'], // Stable DeepSeek model
    mistral: ['mistral-large-latest'], // Stable Mistral model
    anthropic: ['claude-3-5-sonnet-latest'], // Stable Claude model
    cohere: ['command-r-plus'] // Stable Cohere model
};

export class LLMService {
    static async getModels(): Promise<LLMModel[]> {
        const models: LLMModel[] = [];

        // 1. Ollama (Local)
        try {
            const ollamaList = await ollama.list();
            ollamaList.models.forEach(m => {
                models.push({ id: m.name, name: `[Local] ${m.name}`, provider: 'ollama' });
            });
        } catch (e) {
            console.warn('Ollama not reachable');
        }

        // 2. Google Gemini - Fetch available models dynamically
        if (GOOGLE_API_KEY) {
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

        return models;
    }

    static async chat(modelId: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        let provider = 'ollama';
        if (modelId.startsWith('gemini')) provider = 'google';
        else if (['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'].includes(modelId)) provider = 'groq';
        else if (modelId.startsWith('deepseek')) provider = 'deepseek';
        else if (modelId.startsWith('mistral')) provider = 'mistral';
        else if (modelId.startsWith('claude')) provider = 'anthropic';
        else if (modelId.startsWith('command')) provider = 'cohere';

        switch (provider) {
            case 'google': return this.chatGoogle(modelId, messages, options);
            case 'groq': return this.chatGroq(modelId, messages, options);
            case 'deepseek': return this.chatDeepSeek(modelId, messages, options);
            case 'mistral': return this.chatMistral(modelId, messages, options);
            case 'anthropic': return this.chatAnthropic(modelId, messages, options);
            case 'cohere': return this.chatCohere(modelId, messages, options);
            case 'ollama': default: return this.chatOllama(modelId, messages, options);
        }
    }

    // Helper to fetch available Gemini models from API
    private static async getGeminiModels(): Promise<LLMModel[]> {
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${GOOGLE_API_KEY}`;
        const response = await fetch(url);

        if (!response.ok) {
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
    }

    // --- Private Implementations ---

    private static async chatOllama(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        console.log(`[Ollama] Sending request to ${model}...`);

        // Reduce token limit for faster generation (1024 instead of 4096)
        const numPredict = options?.max_tokens ? Math.min(options.max_tokens * 2, 1024) : 1024;
        const TIMEOUT_MS = 30000; // 30 seconds timeout for reasoning models

        // Create the Ollama request promise
        const ollamaPromise = ollama.chat({
            model: model,
            messages: messages,
            stream: false,
            options: {
                num_predict: numPredict,
                temperature: options?.temperature ?? 0.7
            }
        }).then(res => {
            console.log(`[Ollama] Response received from ${model}`);
            return res.message.content;
        });

        // Create timeout promise
        const timeoutPromise = new Promise<string>((_, reject) => {
            setTimeout(() => {
                reject(new Error(`[Ollama] ${model} timed out after ${TIMEOUT_MS / 1000} seconds`));
            }, TIMEOUT_MS);
        });

        // Race between response and timeout
        return Promise.race([ollamaPromise, timeoutPromise]);
    }

    private static async chatGoogle(model: string, messages: LLMMessage[], options?: { max_tokens?: number; temperature?: number }): Promise<string> {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GOOGLE_API_KEY}`;

        const systemMessage = messages.find(m => m.role === 'system');
        const userMessages = messages.filter(m => m.role !== 'system');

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

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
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
