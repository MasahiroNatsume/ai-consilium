/**
 * Similarity Checker Service
 * Provides text similarity calculation using cosine similarity
 */

export class SimilarityChecker {
    /**
     * Calculate cosine similarity between two text strings
     * Uses simple word frequency vectors
     */
    static cosineSimilarity(text1: string, text2: string): number {
        // Tokenize and normalize
        const tokens1 = this.tokenize(text1.toLowerCase());
        const tokens2 = this.tokenize(text2.toLowerCase());

        // Build vocabulary
        const vocab = new Set([...tokens1, ...tokens2]);

        // Create frequency vectors
        const vec1 = this.createVector(tokens1, vocab);
        const vec2 = this.createVector(tokens2, vocab);

        // Calculate cosine similarity
        const dotProduct = this.dotProduct(vec1, vec2);
        const magnitude1 = Math.sqrt(this.dotProduct(vec1, vec1));
        const magnitude2 = Math.sqrt(this.dotProduct(vec2, vec2));

        if (magnitude1 === 0 || magnitude2 === 0) return 0;

        return dotProduct / (magnitude1 * magnitude2);
    }

    /**
     * Check if new text is too similar to recent history
     * @param threshold - Maximum allowed similarity (default: 0.30)
     */
    static checkDuplication(
        newText: string,
        history: string[],
        threshold: number = 0.30
    ): { isDuplicate: boolean; maxSimilarity: number; duplicateIndex?: number } {
        if (history.length === 0) {
            return { isDuplicate: false, maxSimilarity: 0 };
        }

        const similarities = history.map(text => this.cosineSimilarity(newText, text));
        const maxSimilarity = Math.max(...similarities);
        const isDuplicate = maxSimilarity > threshold;

        return {
            isDuplicate,
            maxSimilarity,
            duplicateIndex: isDuplicate ? similarities.indexOf(maxSimilarity) : undefined
        };
    }

    // Helper methods

    private static tokenize(text: string): string[] {
        // Simple tokenization: split by whitespace and punctuation
        return text
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(token => token.length > 2); // Ignore very short tokens
    }

    private static createVector(tokens: string[], vocab: Set<string>): number[] {
        const vector: number[] = [];
        vocab.forEach(word => {
            const count = tokens.filter(t => t === word).length;
            vector.push(count);
        });
        return vector;
    }

    private static dotProduct(vec1: number[], vec2: number[]): number {
        return vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
    }
}
