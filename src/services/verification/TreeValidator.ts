/**
 * TreeValidator - Logic Tree Structure Validation
 * 
 * Validates hierarchical reasoning structures for:
 * - MECE compliance (Mutually Exclusive, Collectively Exhaustive)
 * - Logical chain integrity (So What? / Why So?)
 * - Contradiction detection
 * - Orphaned nodes
 */

import type { IssueNode, LogicTree, TreeValidationResult, NodeRelationship } from '../../types/tree';

export class TreeValidator {
    /**
     * Validate MECE compliance for children of a parent node
     * 
     * MECE = Mutually Exclusive, Collectively Exhaustive
     * - No overlap between sibling nodes
     * - Complete coverage of parent topic
     */
    validateMECE(nodes: IssueNode[], parentId: string): {
        isMECE: boolean;
        gaps: string[];
        overlaps: string[];
    } {
        const result = {
            isMECE: true,
            gaps: [] as string[],
            overlaps: [] as string[]
        };

        // Get all children of the parent
        const children = nodes.filter(n => n.parentId === parentId);

        if (children.length === 0) {
            return result; // No children to validate
        }

        // Check for overlaps (simple keyword-based detection)
        for (let i = 0; i < children.length; i++) {
            for (let j = i + 1; j < children.length; j++) {
                const overlapScore = this.calculateContentOverlap(
                    children[i].content,
                    children[j].content
                );

                if (overlapScore > 0.3) { // 30% overlap threshold
                    result.isMECE = false;
                    result.overlaps.push(
                        `Node ${children[i].id} and ${children[j].id} have ${Math.round(overlapScore * 100)}% content overlap`
                    );
                }
            }
        }

        // Gap detection (heuristic: if total confidence is low, likely incomplete)
        const avgConfidence = children.reduce((sum, n) => sum + n.confidence, 0) / children.length;
        if (avgConfidence < 0.5 && children.length < 3) {
            result.isMECE = false;
            result.gaps.push(
                `Low confidence (${Math.round(avgConfidence * 100)}%) and few children suggest incomplete coverage`
            );
        }

        return result;
    }

    /**
     * Validate logical chain for a specific node
     * 
     * So What? - Can we abstract up to parent?
     * Why So? - Can we drill down to children/evidence?
     */
    validateLogicalChain(nodeId: string, tree: LogicTree): {
        soWhat: boolean;    // Can abstract up
        whySo: boolean;     // Can drill down
        deadlock: boolean;  // Contradictions detected
    } {
        const node = tree.nodes.get(nodeId);
        if (!node) {
            return { soWhat: false, whySo: false, deadlock: true };
        }

        // So What? - Does this node logically support its parent?
        let soWhat = true;
        if (node.parentId) {
            const parent = tree.nodes.get(node.parentId);
            if (!parent) {
                soWhat = false; // Parent doesn't exist (orphan)
            }
            // In a real implementation, we'd use NLP to check logical connection
            // For now, we accept if parent exists and confidence is reasonable
            soWhat = node.confidence > 0.3;
        }

        // Why So? - Does this node have evidence or children?
        const hasEvidence = node.evidence && node.evidence.length > 0;
        const hasChildren = Array.from(tree.nodes.values()).some(n => n.parentId === nodeId);
        const whySo = hasEvidence || hasChildren;

        // Deadlock - Check for contradictions with sibling nodes
        const deadlock = this.detectContradictions(nodeId, tree);

        return { soWhat, whySo, deadlock };
    }

    /**
     * Detect contradictions between a node and its siblings or tree structure
     */
    private detectContradictions(nodeId: string, tree: LogicTree): boolean {
        const node = tree.nodes.get(nodeId);
        if (!node || !node.parentId) {
            return false; // Root node or orphan, no siblings to conflict with
        }

        // Get siblings (nodes with same parent)
        const siblings = Array.from(tree.nodes.values()).filter(
            n => n.parentId === node.parentId && n.id !== nodeId
        );

        // Simple contradiction detection: if sibling has opposite conclusion keywords
        const negativeKeywords = ['not', 'no', 'cannot', 'impossible', 'fails', 'ineffective'];
        const nodeHasNegative = negativeKeywords.some(kw => node.content.toLowerCase().includes(kw));

        for (const sibling of siblings) {
            const siblingHasNegative = negativeKeywords.some(kw =>
                sibling.content.toLowerCase().includes(kw)
            );

            // If one is negative and one is positive on similar topic, potential conflict
            if (nodeHasNegative !== siblingHasNegative) {
                const contentSimilarity = this.calculateContentOverlap(node.content, sibling.content);
                if (contentSimilarity > 0.4) {
                    return true; // High similarity + opposite polarity = contradiction
                }
            }
        }

        return false;
    }

    /**
     * Calculate content overlap between two text strings (simple word-based)
     */
    private calculateContentOverlap(text1: string, text2: string): number {
        const words1 = new Set(
            text1.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(w => w.length > 3) // Ignore short words
        );

        const words2 = new Set(
            text2.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(w => w.length > 3)
        );

        const intersection = new Set([...words1].filter(w => words2.has(w)));
        const union = new Set([...words1, ...words2]);

        return union.size > 0 ? intersection.size / union.size : 0;
    }

    /**
     * Comprehensive tree validation
     */
    validate(tree: LogicTree): TreeValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];
        const orphans: string[] = [];
        const logicalChains: TreeValidationResult['logicalChains'] = [];

        // Check each node
        const nodes = Array.from(tree.nodes.values());

        for (const node of nodes) {
            // Check for orphans (node has parentId but parent doesn't exist)
            if (node.parentId && !tree.nodes.has(node.parentId)) {
                orphans.push(node.id);
                errors.push(`Node ${node.id} references non-existent parent ${node.parentId}`);
            }

            // Validate logical chain for each node
            const chain = this.validateLogicalChain(node.id, tree);
            logicalChains.push({
                nodeId: node.id,
                ...chain
            });

            if (!chain.soWhat && node.parentId) {
                warnings.push(`Node ${node.id} has weak logical connection to parent (low confidence)`);
            }

            if (!chain.whySo && !orphans.includes(node.id)) {
                warnings.push(`Node ${node.id} lacks evidence or sub-branches (needs justification)`);
            }

            if (chain.deadlock) {
                errors.push(`Node ${node.id} contradicts sibling nodes`);
            }
        }

        // MECE check for each parent-child group
        const parentIds = new Set(nodes.map(n => n.parentId).filter(Boolean));
        parentIds.add(null); // Check root-level nodes

        let meceCheck = {
            isMECE: true,
            gaps: [] as string[],
            overlaps: [] as string[]
        };

        for (const parentId of parentIds) {
            const result = this.validateMECE(nodes, parentId!);
            if (!result.isMECE) {
                meceCheck.isMECE = false;
                meceCheck.gaps.push(...result.gaps);
                meceCheck.overlaps.push(...result.overlaps);
            }
        }

        // Add MECE issues to errors/warnings
        meceCheck.overlaps.forEach(o => errors.push(`MECE violation: ${o}`));
        meceCheck.gaps.forEach(g => warnings.push(`MECE gap: ${g}`));

        return {
            isValid: errors.length === 0,
            meceCheck,
            logicalChains,
            orphans,
            errors,
            warnings
        };
    }

    /**
     * Get a human-readable validation report
     */
    getReport(result: TreeValidationResult): string {
        const lines: string[] = [];

        lines.push('🔍 Tree Validation Report');
        lines.push('');

        if (result.isValid) {
            lines.push('✅ Tree structure is valid');
        } else {
            lines.push('❌ Tree has structural issues');
        }

        lines.push('');
        lines.push(`MECE Compliance: ${result.meceCheck.isMECE ? '✓' : '✗'}`);

        if (result.meceCheck.overlaps.length > 0) {
            lines.push('');
            lines.push('[OVERLAPS]');
            result.meceCheck.overlaps.forEach(o => lines.push(`  - ${o}`));
        }

        if (result.meceCheck.gaps.length > 0) {
            lines.push('');
            lines.push('[GAPS]');
            result.meceCheck.gaps.forEach(g => lines.push(`  - ${g}`));
        }

        if (result.orphans.length > 0) {
            lines.push('');
            lines.push('[ORPHANED NODES]');
            result.orphans.forEach(id => lines.push(`  - Node ${id}`));
        }

        if (result.errors.length > 0) {
            lines.push('');
            lines.push('[ERRORS]');
            result.errors.forEach(e => lines.push(`  - ${e}`));
        }

        if (result.warnings.length > 0) {
            lines.push('');
            lines.push('[WARNINGS]');
            result.warnings.forEach(w => lines.push(`  - ${w}`));
        }

        const healthyNodes = result.logicalChains.filter(c => c.soWhat && c.whySo && !c.deadlock).length;
        const totalNodes = result.logicalChains.length;

        lines.push('');
        lines.push(`Tree Health: ${healthyNodes}/${totalNodes} nodes are healthy`);

        return lines.join('\n');
    }
}
