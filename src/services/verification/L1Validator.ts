/**
 * L1 Rule-Based Validator
 * 
 * Fast, deterministic validation of Meta-Block structure and basic logic.
 * No LLM calls - pure rule-based checking.
 */

import type { MetaBlock, L1ValidationResult } from '../../types/metaBlock';
import { L1_RULES } from '../../types/metaBlock';

export class L1Validator {
    /**
     * Validate a Meta-Block against L1 rules
     */
    validate(metaBlock: MetaBlock): L1ValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        // 1. Required fields check
        this.validateRequiredFields(metaBlock, errors);

        // 2. Bounds checking
        this.validateBounds(metaBlock, errors);

        // 3. Content requirements
        this.validateContent(metaBlock, errors, warnings);

        // 4. Logical consistency patterns
        this.validateLogicalPatterns(metaBlock, warnings);

        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }

    private validateRequiredFields(metaBlock: MetaBlock, errors: string[]): void {
        if (!metaBlock.speaker) errors.push('Missing required field: speaker');
        if (!metaBlock.timestamp) errors.push('Missing required field: timestamp');
        if (!metaBlock.metaBlock) errors.push('Missing required field: metaBlock');
        if (metaBlock.confidence === undefined) errors.push('Missing required field: confidence');
        if (metaBlock.novelty === undefined) errors.push('Missing required field: novelty');
        if (!metaBlock.role) errors.push('Missing required field: role');

        // Check nested structure
        if (metaBlock.metaBlock) {
            if (!metaBlock.metaBlock.premise) errors.push('Missing metaBlock.premise');
            if (!metaBlock.metaBlock.inference) errors.push('Missing metaBlock.inference');
            if (!metaBlock.metaBlock.conclusion) errors.push('Missing metaBlock.conclusion');
        }
    }

    private validateBounds(metaBlock: MetaBlock, errors: string[]): void {
        // Confidence bounds
        if (metaBlock.confidence < L1_RULES.MIN_CONFIDENCE ||
            metaBlock.confidence > L1_RULES.MAX_CONFIDENCE) {
            errors.push(`Confidence must be between ${L1_RULES.MIN_CONFIDENCE} and ${L1_RULES.MAX_CONFIDENCE}`);
        }

        // Novelty bounds
        if (metaBlock.novelty < L1_RULES.MIN_NOVELTY ||
            metaBlock.novelty > L1_RULES.MAX_NOVELTY) {
            errors.push(`Novelty must be between ${L1_RULES.MIN_NOVELTY} and ${L1_RULES.MAX_NOVELTY}`);
        }
    }

    private validateContent(metaBlock: MetaBlock, errors: string[], warnings: string[]): void {
        const { premise, inference, conclusion } = metaBlock.metaBlock;

        // Minimum requirements
        if (premise.length < L1_RULES.MIN_PREMISE_COUNT) {
            errors.push(`At least ${L1_RULES.MIN_PREMISE_COUNT} premise required`);
        }

        if (inference.length < L1_RULES.MIN_INFERENCE_COUNT) {
            errors.push(`At least ${L1_RULES.MIN_INFERENCE_COUNT} inference step required`);
        }

        if (conclusion.length < L1_RULES.MIN_CONCLUSION_LENGTH) {
            errors.push(`Conclusion must be at least ${L1_RULES.MIN_CONCLUSION_LENGTH} characters`);
        }

        // Maximum limits (prevent abuse)
        if (premise.length > L1_RULES.MAX_PREMISE_COUNT) {
            warnings.push(`Too many premises (${premise.length}), consider consolidating`);
        }

        if (inference.length > L1_RULES.MAX_INFERENCE_COUNT) {
            warnings.push(`Too many inference steps (${inference.length}), consider simplifying`);
        }

        if (conclusion.length > L1_RULES.MAX_CONCLUSION_LENGTH) {
            warnings.push(`Conclusion is very long (${conclusion.length} chars), consider being more concise`);
        }
    }

    private validateLogicalPatterns(metaBlock: MetaBlock, warnings: string[]): void {
        const { confidence, novelty } = metaBlock;
        const threshold = L1_RULES.HIGH_CONFIDENCE_HIGH_NOVELTY_THRESHOLD;

        // Suspicious: High confidence + High novelty
        if (confidence >= threshold.confidence && novelty >= threshold.novelty) {
            warnings.push(
                `Suspicious pattern: High confidence (${confidence}) with high novelty (${novelty}). ` +
                `Novel ideas typically have lower confidence.`
            );
        }

        // Check for empty strings in arrays
        const { premise, inference } = metaBlock.metaBlock;
        if (premise.some((p: string) => !p.trim())) {
            warnings.push('Some premises are empty or whitespace-only');
        }
        if (inference.some((i: string) => !i.trim())) {
            warnings.push('Some inference steps are empty or whitespace-only');
        }
    }
}
