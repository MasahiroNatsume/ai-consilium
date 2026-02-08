/**
 * SimilarityChecker Service
 * 
 * Provides text similarity analysis using cosine similarity on term frequency vectors.
 * Used for detecting duplicates, checking MECE constraints (mutual exclusivity), and measuring novelty against past messages.
 */

export class SimilarityChecker {
    /**
     * Calculate cosine similarity between two text strings
     * Returns a value between 0.0 (completely different) and 1.0 (identical)
     */
    public cosineSimilarity(text1: string, text2: string): number {
        if (!text1 || !text2) return 0;

        const vec1 = this.textToVector(text1);
        const vec2 = this.textToVector(text2);

        const intersection = new Set([...vec1.keys()].filter(x => vec2.has(x)));

        let dotProduct = 0;
        intersection.forEach(key => {
            dotProduct += (vec1.get(key) || 0) * (vec2.get(key) || 0);
        });

        const magnitude1 = this.calculateMagnitude(vec1);
        const magnitude2 = this.calculateMagnitude(vec2);

        if (magnitude1 === 0 || magnitude2 === 0) return 0;

        return dotProduct / (magnitude1 * magnitude2);
    }

    /**
     * Convert text to term frequency vector (bag of words)
     * Simple tokenization by splitting on whitespace and removing punctuation
     */
    private textToVector(text: string): Map<string, number> {
        const words = text.toLowerCase()
            .replace(/[^\w\s\u00C0-\u00FF\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g, '') // Keep alphanumeric + Japanese
            .split(/\s+/);

        const vector = new Map<string, number>();

        words.forEach(word => {
            if (word.length > 0) {
                vector.set(word, (vector.get(word) || 0) + 1);
            }
        });

        return vector;
    }

    /**
     * Calculate magnitude (Euclidean norm) of a vector
     */
    private calculateMagnitude(vector: Map<string, number>): number {
        let sumSquares = 0;
        vector.forEach(val => {
            sumSquares += val * val;
        });
        return Math.sqrt(sumSquares);
    }
}
