const OPENROUTER_KEYS = [
    import.meta.env.VITE_OPENROUTER_API_KEY,
    import.meta.env.VITE_OPENROUTER_API_KEY_2,
    import.meta.env.VITE_OPENROUTER_API_KEY_3
].filter(Boolean);

let currentRouterKeyIndex = 0;

const SITE_URL = 'https://ai-consilium.local'; // Optional for OpenRouter
const SITE_NAME = 'AI-Consilium'; // Optional for OpenRouter

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    name?: string; // Optional name for the agent
}

export interface Model {
    id: string;
    name: string;
}

// Preferred free models
const FALLBACK_MODELS = [
    'meta-llama/llama-3.3-70b-instruct:free',
    'mistralai/mistral-small-3.1-24b-instruct:free',
    'nousresearch/hermes-3-llama-3.1-405b:free',
    'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
];

export class OpenRouterService {
    static async getFreeModels(): Promise<string[]> {
        // For MVP, returning a curated list of high-quality free models.
        // In future, we could fetch https://openrouter.ai/api/v1/models and filter by pricing.
        return FALLBACK_MODELS;
    }

    static async chatCompletion(model: string, messages: ChatMessage[]): Promise<string> {
        let lastError: any;

        // Try rotating keys if we hit rate limits (429) or payment issues (402)
        // We use a loop to allow switching keys.
        // The outer loop controls key rotation attempts.
        // The inner logic (recursive call in original code) was for 429 backoff.
        // Here we combine them: if 429, we can either backoff OR switch keys.
        // User requested switching keys on limit. So we prioritize switching.

        for (let attempt = 0; attempt < OPENROUTER_KEYS.length; attempt++) {
            const currentKey = OPENROUTER_KEYS[currentRouterKeyIndex];

            try {
                const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${currentKey}`,
                        'HTTP-Referer': SITE_URL,
                        'X-Title': SITE_NAME,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        model: model,
                        messages: messages,
                    }),
                });

                if (!response.ok) {
                    if ((response.status === 429 || response.status === 402)) {
                        console.warn(`OpenRouter Key ${currentRouterKeyIndex + 1} exhausted/rate-limited (${response.status}). Switching to next key...`);
                        currentRouterKeyIndex = (currentRouterKeyIndex + 1) % OPENROUTER_KEYS.length;
                        continue; // Switch key and retry immediately
                    }

                    // Specific handling for 429 with retries (if we want to keep the old backoff logic within a key?
                    // But usually 429 means "stop using this key". switching is better.)

                    const errorData = await response.json().catch(() => ({}));
                    console.error('OpenRouter API Error:', response.status, errorData);
                    throw new Error(`API Error: ${response.status}`);
                }

                const data = await response.json();
                return data.choices[0]?.message?.content || '';
            } catch (error: any) {
                console.error('Chat Completion Failed:', error);
                lastError = error;
                if (!error.message.includes("API Error") && !error.message.includes("exhausted")) {
                    throw error; // Network error or other fatal error
                }
                // If it was an API error (implied by execution flow if we are here and didn't continue),
                // we might want to throw or continue.
                // If we are here, it means we threw an error.
                // If the error confirms checking next key, we should continue.
                // But the 'continue' is inside the try block (which skips catch). 
                // So if we are in catch, it's a non-429/402 error OR a network error.
                throw error;
            }
        }
        throw lastError || new Error("All OpenRouter keys failed.");
    }
}
