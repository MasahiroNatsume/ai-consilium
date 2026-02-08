const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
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

    static async chatCompletion(model: string, messages: ChatMessage[], retries = 5, delay = 2000): Promise<string> {
        try {
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_KEY}`,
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
                if (response.status === 429 && retries > 0) {
                    console.warn(`Rate limited (429). Retrying in ${delay}ms... (${retries} retries left)`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    // Exponential backoff: multiply delay by 2
                    return this.chatCompletion(model, messages, retries - 1, delay * 2);
                }

                const errorData = await response.json().catch(() => ({}));
                console.error('OpenRouter API Error:', response.status, errorData);
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            return data.choices[0]?.message?.content || '';
        } catch (error) {
            console.error('Chat Completion Failed:', error);
            throw error;
        }
    }
}
