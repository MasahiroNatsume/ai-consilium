/**
 * Meta-Block Parser
 * 
 * Extracts structured Meta-Block data from LLM text responses.
 * Supports both JSON and markdown-formatted outputs.
 */

import type { MetaBlock, ReasoningBlock } from '../types/metaBlock';

export class MetaBlockParser {
    /**
     * Parse LLM response into Meta-Block structure
     */
    parse(
        response: string,
        speaker: string,
        role: 'thesis' | 'antithesis' | 'synthesis'
    ): Partial<MetaBlock> {
        // Try JSON parsing first
        const jsonBlock = this.tryParseJSON(response);
        if (jsonBlock) {
            return this.buildMetaBlock(jsonBlock, speaker, role);
        }

        // Fall back to markdown parsing
        const markdownBlock = this.parseMarkdown(response);
        return this.buildMetaBlock(markdownBlock, speaker, role);
    }

    private tryParseJSON(response: string): any {
        try {
            // Look for JSON block in response
            const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/) ||
                response.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const jsonStr = jsonMatch[1] || jsonMatch[0];
                return JSON.parse(jsonStr);
            }
        } catch (e) {
            // Not valid JSON, continue to markdown parsing
        }
        return null;
    }

    private parseMarkdown(response: string): Partial<ReasoningBlock> {
        const result: Partial<ReasoningBlock> = {
            premise: [],
            inference: [],
            conclusion: ''
        };

        // Support simplified Reason/Conclusion format
        const reasonMatch = response.match(/\*\*Reason:?\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
        if (reasonMatch) {
            // Treat Reason as a combination of premise and inference
            result.premise = [reasonMatch[1].trim()];
        }

        const conclusionSimpleMatch = response.match(/\*\*Conclusion:?\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
        if (conclusionSimpleMatch) {
            result.conclusion = conclusionSimpleMatch[1].trim();
        }

        // Fallback to traditional MRDE format
        // Extract Premise section
        const premiseMatch = response.match(/\*\*Premise:?\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
        if (premiseMatch && !reasonMatch) {
            result.premise = this.extractListItems(premiseMatch[1]);
        }

        // Extract Inference section
        const inferenceMatch = response.match(/\*\*Inference:?\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
        if (inferenceMatch) {
            result.inference = this.extractListItems(inferenceMatch[1]);
        }

        // Extract Conclusion section (traditional format)
        if (!conclusionSimpleMatch) {
            const conclusionMatch = response.match(/\*\*Conclusion:?\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
            if (conclusionMatch) {
                result.conclusion = conclusionMatch[1].trim();
            }
        }

        return result;
    }

    private extractListItems(text: string): string[] {
        const items: string[] = [];

        // Match bullet points (-, *, •) or numbered lists
        const lines = text.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;

            // Remove list markers
            const cleaned = trimmed
                .replace(/^[-*•]\s*/, '')      // Bullet points
                .replace(/^\d+\.\s*/, '')       // Numbered lists
                .replace(/^\[\s*\]\s*/, '')     // Checkboxes
                .trim();

            if (cleaned) {
                items.push(cleaned);
            }
        }

        return items;
    }

    private buildMetaBlock(
        data: any,
        speaker: string,
        role: 'thesis' | 'antithesis' | 'synthesis'
    ): Partial<MetaBlock> {
        return {
            speaker,
            timestamp: new Date().toISOString(),
            messageId: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            role,
            metaBlock: {
                premise: Array.isArray(data.premise) ? data.premise : [data.premise || ''].filter(Boolean),
                inference: Array.isArray(data.inference) ? data.inference : [data.inference || ''].filter(Boolean),
                conclusion: data.conclusion || ''
            },
            confidence: this.parseNumber(data.confidence, 0.5),
            // Novelty is now optional - use default if not provided
            novelty: data.novelty !== undefined ? this.parseNumber(data.novelty, 0.5) : 0.5,
            evidence: data.evidence
        };
    }

    private parseNumber(value: any, defaultValue: number): number {
        const num = parseFloat(value);
        return isNaN(num) ? defaultValue : Math.max(0, Math.min(1, num));
    }

    /**
     * Extract confidence and novelty from text if not in structured format
     */
    extractMetrics(response: string): { confidence?: number; novelty?: number } {
        const result: { confidence?: number; novelty?: number } = {};

        // Look for confidence mentions
        const confidenceMatch = response.match(/\*\*Confidence:?\*\*\s*([\d.]+)/i) ||
            response.match(/confidence[:\s]+([\d.]+)/i);
        if (confidenceMatch) {
            result.confidence = this.parseNumber(confidenceMatch[1], 0.5);
        }

        // Look for novelty mentions
        const noveltyMatch = response.match(/\*\*Novelty:?\*\*\s*([\d.]+)/i) ||
            response.match(/novelty[:\s]+([\d.]+)/i);
        if (noveltyMatch) {
            result.novelty = this.parseNumber(noveltyMatch[1], 0.3);
        }

        return result;
    }
}
