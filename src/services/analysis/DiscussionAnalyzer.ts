/**
 * Discussion Analyzer - Detects stagnation and triggers restructuring
 */

import type { Message } from '../hooks/useDiscussion';

export interface StagnationAnalysis {
    isStagnant: boolean;
    reason: string;
    repetitionScore: number; // 0.0-1.0
    loopCount: number;
}

export class DiscussionAnalyzer {
    private static readonly STAGNATION_THRESHOLD = 3; // Number of loops before triggering
    private static readonly SIMILARITY_THRESHOLD = 0.4; // 40% content overlap = repetition

    /**
     * Analyze discussion for signs of stagnation
     * 
     * Checks for:
     * - Repetitive premises/conclusions
     * - Circular arguments (Agent A → B → A)
     * - Low novelty scores consistently
     */
    static analyze(messages: Message[]): StagnationAnalysis {
        if (messages.length < 6) {
            // Need at least 6 messages (3 rounds) to detect patterns
            return {
                isStagnant: false,
                reason: 'Insufficient messages for analysis',
                repetitionScore: 0,
                loopCount: 0
            };
        }

        // Only analyze agent messages (skip user messages)
        const agentMessages = messages.filter(m => m.sender === 'agent');

        // Check for repetitive content
        const { repetitionScore, loops } = this.detectRepetition(agentMessages);

        // Check for low novelty (agents not bringing new ideas)
        const avgNovelty = this.calculateAverageNovelty(agentMessages.slice(-6)); // Last 6 messages

        const isStagnant = loops >= this.STAGNATION_THRESHOLD ||
            (repetitionScore > this.SIMILARITY_THRESHOLD && avgNovelty < 0.3);

        let reason = '';
        if (loops >= this.STAGNATION_THRESHOLD) {
            reason = `Detected ${loops} discussion loops (agents repeating arguments)`;
        } else if (repetitionScore > this.SIMILARITY_THRESHOLD) {
            reason = `High content repetition (${Math.round(repetitionScore * 100)}%)`;
        } else if (avgNovelty < 0.3) {
            reason = `Low novelty scores (avg ${Math.round(avgNovelty * 100)}%) - agents not introducing new ideas`;
        }

        return {
            isStagnant,
            reason,
            repetitionScore,
            loopCount: loops
        };
    }

    /**
     * Detect repetitive content in messages
     */
    private static detectRepetition(messages: Message[]): { repetitionScore: number; loops: number } {
        if (messages.length < 3) {
            return { repetitionScore: 0, loops: 0 };
        }

        let totalSimilarity = 0;
        let comparisons = 0;
        let loopCount = 0;

        // Compare each message with previous messages (sliding window)
        for (let i = 2; i < messages.length; i++) {
            const current = messages[i];

            // Check if current message is similar to any in the last 3 messages
            const recentMessages = messages.slice(Math.max(0, i - 3), i);

            for (const prev of recentMessages) {
                const similarity = this.calculateSimilarity(
                    current.content,
                    prev.content
                );

                totalSimilarity += similarity;
                comparisons++;

                // If very similar to a recent message, increment loop count
                if (similarity > 0.5) {
                    loopCount++;
                }
            }
        }

        const repetitionScore = comparisons > 0 ? totalSimilarity / comparisons : 0;

        return { repetitionScore, loops: Math.floor(loopCount / 2) }; // Divide by 2 to avoid double-counting
    }

    /**
     * Calculate average novelty from recent messages
     */
    private static calculateAverageNovelty(messages: Message[]): number {
        const noveltyScores = messages
            .filter(m => m.metaBlock?.novelty !== undefined)
            .map(m => m.metaBlock!.novelty!);

        if (noveltyScores.length === 0) return 0.5; // Default neutral score

        return noveltyScores.reduce((sum, n) => sum + n, 0) / noveltyScores.length;
    }

    /**
     * Calculate text similarity (simple word overlap)
     */
    private static calculateSimilarity(text1: string, text2: string): number {
        const words1 = new Set(
            text1.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(w => w.length > 3)
        );

        const words2 = new Set(
            text2.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(w => w.length > 3)
        );

        if (words1.size === 0 || words2.size === 0) return 0;

        const intersection = new Set([...words1].filter(w => words2.has(w)));
        const union = new Set([...words1, ...words2]);

        return intersection.size / union.size;
    }
}
