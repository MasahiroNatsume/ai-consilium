/**
 * Logic Tree Type Definitions
 * 
 * Hierarchical tree structure for organizing discussion arguments
 * with MECE (Mutually Exclusive, Collectively Exhaustive) validation
 */

export interface TreeNode {
    // Node Identity
    id: string;                    // "1.2.3" format node ID
    level: number;                 // Hierarchy depth (1-3)
    parent: string | null;         // Parent node ID
    children: string[];            // Child node IDs

    // Meta-Block Content
    premise: string[];             // Foundational facts/assumptions
    inference: string[];           // Logical steps
    conclusion: string;            // Final position
    confidence: number;            // Certainty (0-1)

    // DCS Metrics
    novelty: number;
    logicalDensity: number;
    structuralProgress: number;

    // Metadata
    agentName: string;             // Creating agent
    messageId: string;             // Source message ID
    timestamp: number;

    // MECE Validation
    isMECE: boolean;               // MECE validated
    meceWarnings: string[];        // MECE violations
}

export interface DiscussionTree {
    root: TreeNode;                // Root node (topic)
    nodes: Map<string, TreeNode>;  // All nodes by ID
    depth: number;                 // Maximum depth
    branchCount: number;           // Number of branches
    meceScore: number;             // MECE compliance score (0-1)
}

export type TreeOperation = 'create' | 'expand' | 'prune' | 'validate';

/**
 * Helper function to generate next node ID
 */
export function generateNodeId(parentId: string | null, existingTree: DiscussionTree | null): string {
    if (!parentId) {
        return '1'; // Root node
    }

    if (!existingTree) {
        return `${parentId}.1`;
    }

    const parent = existingTree.nodes.get(parentId);
    if (!parent) {
        return `${parentId}.1`;
    }

    // Find next available child index
    const childCount = parent.children.length;
    return `${parentId}.${childCount + 1}`;
}

/**
 * Helper function to parse node level from ID
 */
export function getNodeLevel(nodeId: string): number {
    return nodeId.split('.').length;
}

/**
 * Helper function to get parent ID from node ID
 */
export function getParentId(nodeId: string): string | null {
    const parts = nodeId.split('.');
    if (parts.length === 1) {
        return null; // Root node has no parent
    }
    return parts.slice(0, -1).join('.');
}

// Legacy interface for backward compatibility
export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    meceCompliant?: {
        mutuallyExclusive: boolean;
        collectivelyExhaustive: boolean;
        gaps?: string[];
        overlaps?: string[];
    };
}
