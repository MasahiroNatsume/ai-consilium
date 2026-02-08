/**
 * DCS Calculator Service
 * Calculates Discussion Contribution Score for agent messages
 */

import type { Message } from '../hooks/useDiscussion';
import type { MetaBlock } from '../types/metaBlock';
import type { TreeNode } from '../types/treeNode';
import type { DCSMetrics } from '../types/dcsMetrics';
import { SimilarityChecker } from './similarityChecker';

export class DCSCalculator {
    /**
     * Calculate novelty score (0.0-1.0)
     * Based on similarity with recent messages
     */
    static calculateNovelty(
        newMessage: Message,
        recentMessages: Message[]
    ): number {
        if (recentMessages.length === 0) return 1.0;

        const recentContents = recentMessages.map(m => m.content);
        const { maxSimilarity } = SimilarityChecker.checkDuplication(
            newMessage.content,
            recentContents,
            1.0 // No threshold, just get max similarity
        );

        // Novelty is inverse of similarity
        return 1 - maxSimilarity;
    }

    /**
     * Calculate logical density score (0.0-1.0)
     * Based on evidence quality and inference clarity
     */
    static calculateLogicalDensity(metaBlock: Partial<MetaBlock>): number {
        let score = 0;

        // Check for evidence in premises (30%)
        const hasEvidence = metaBlock.metaBlock?.premise?.some(p => {
            // Look for research, data, studies, or numbers
            return /研究|study|データ|data|論文|paper|\d{4}年|\d+%/.test(p);
        });
        if (hasEvidence) score += 0.3;

        // Check for clear inference chain (40%)
        const hasInference = metaBlock.metaBlock?.inference &&
            metaBlock.metaBlock.inference.length >= 2;
        if (hasInference) score += 0.4;

        // Check for concise conclusion (30%)
        const hasConclusion = metaBlock.metaBlock?.conclusion &&
            metaBlock.metaBlock.conclusion.length < 200;
        if (hasConclusion) score += 0.3;

        return score;
    }

    /**
     * Calculate structural progress score (0.0-1.0)
     * Based on contribution to tree structure
     */
    static calculateStructuralProgress(
        message: Message,
        tree: TreeNode[]
    ): number {
        // High score for creating/expanding tree
        if (message.treeOperation === 'create') return 0.8;
        if (message.treeOperation === 'expand') return 0.8;

        // Very high score for successful validation
        if (message.treeOperation === 'validate' &&
            (!message.validationErrors || message.validationErrors.length === 0)) {
            return 0.9;
        }

        // Medium score for pruning
        if (message.treeOperation === 'prune') return 0.7;

        // Low score for comments without tree contribution
        return 0.3;
    }

    /**
     * Calculate overall DCS
     */
    static calculate(
        message: Message,
        recentMessages: Message[],
        tree: TreeNode[]
    ): DCSMetrics {
        const novelty = this.calculateNovelty(message, recentMessages.slice(-5));
        const logicalDensity = this.calculateLogicalDensity(message.metaBlock || {});
        const structuralProgress = this.calculateStructuralProgress(message, tree);

        return {
            novelty,
            logicalDensity,
            structuralProgress,
            overall: (novelty + logicalDensity + structuralProgress) / 3
        };
    }

    /**
     * Validate if message meets DCS thresholds
     */
    static validate(
        dcs: DCSMetrics,
        thresholds = {
            novelty: 0.7,
            logicalDensity: 0.6,
            structuralProgress: 0.5,
            overall: 0.6
        }
    ): { valid: boolean; failures: string[] } {
        const failures: string[] = [];

        if (dcs.novelty < thresholds.novelty) {
            failures.push(`新規性不足（${dcs.novelty.toFixed(2)} < ${thresholds.novelty}）`);
        }

        if (dcs.logicalDensity < thresholds.logicalDensity) {
            failures.push(`論理密度不足（${dcs.logicalDensity.toFixed(2)} < ${thresholds.logicalDensity}）`);
        }

        if (dcs.structuralProgress < thresholds.structuralProgress) {
            failures.push(`構造的貢献不足（${dcs.structuralProgress.toFixed(2)} < ${thresholds.structuralProgress}）`);
        }

        if (dcs.overall < thresholds.overall) {
            failures.push(`DCS総合不足（${dcs.overall.toFixed(2)} < ${thresholds.overall}）`);
        }

        return {
            valid: failures.length === 0,
            failures
        };
    }
}
