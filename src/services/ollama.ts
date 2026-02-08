import { Ollama } from 'ollama/browser';

const ollama = new Ollama({ host: 'http://127.0.0.1:11434' });

export interface OllamaMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
    images?: Uint8Array[] | string[];
}

export class OllamaService {
    static async getModels() {
        try {
            const response = await ollama.list();
            return response.models;
        } catch (error) {
            console.error('Error fetching models:', error);
            throw error;
        }
    }

    static async chat(model: string, messages: OllamaMessage[]) {
        try {
            const response = await ollama.chat({
                model: model,
                messages: messages,
                stream: false, // For now, we use non-streaming response as per requirement (sequential processing)
            });
            return response.message.content;
        } catch (error) {
            console.error('Error in chat completion:', error);
            throw error;
        }
    }
}
