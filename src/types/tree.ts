/**
 * Logic Tree / Issue Tree Data Structure
 * 
 * Represents hierarchical reasoning structure with MECE compliance.
 * Each node is a logical claim/issue with evidence and relationships.
 */

export type LogicalOperator = 'AND' | 'OR' | 'MECE';
export type NodeStatus = 'verified' | 'discussing' | 'needs_review';
export type TreeOperation = 'create' | 'expand' | 'prune' | 'validate';

/**
 * Individual node in the logic tree
 * 
 * @example
 * {
 *   id: "1.2.3",
 *   parentId: "1.2",
 *   content: "AI diagnostics improve accuracy by 15%",
 *   logicalOperator: "AND",
 *   status: "verified",
 *   confidence: 0.85,
 *   evidence: ["Study: Stanford Medicine 2024"],
 *   createdBy: "THESIS (gemini-1.5-flash)",
 *   timestamp: 1707363607000
 * }
 */
export interface IssueNode {
    /** Unique identifier (e.g., "1.2.3" for hierarchical path) */
    id: string;

    /** Parent node ID (null for root node) */
    parentId: string | null;

    /** The claim, premise, or issue statement */
    content: string;

    /** How this node's children relate to each other */
    logicalOperator: LogicalOperator;

    /** Current validation status */
    status: NodeStatus;

    /** Confidence score (0.0-1.0) */
    confidence: number;

    /** Novelty score (0.0-1.0) - how creative/unconventional */
    novelty?: number;

    /** Supporting evidence, data, or citations */
    evidence: string[];

    /** Agent that created this node */
    createdBy: string;

    /** Creation timestamp */
    timestamp: number;
}

/**
 * Relationship between parent and children nodes
 */
export interface NodeRelationship {
    /** Parent node ID */
    parent: string;

    /** Child node IDs */
    children: string[];

    /** How children relate to parent (AND: all needed, OR: any, MECE: mutually exclusive) */
    operator: LogicalOperator;
}

/**
 * Complete logic tree structure
 */
export interface LogicTree {
    /** The root question or issue */
    rootIssue: string;

    /** All nodes indexed by ID */
    nodes: Map<string, IssueNode>;

    /** Parent-child relationships */
    relationships: NodeRelationship[];

    /** Creation timestamp */
    createdAt: number;

    /** Last updated timestamp */
    updatedAt: number;
}

/**
 * Validation result for tree structure
 */
export interface TreeValidationResult {
    /** Is the tree structurally valid? */
    isValid: boolean;

    /** MECE compliance check results */
    meceCheck: {
        isMECE: boolean;
        gaps: string[];      // Missing coverage areas
        overlaps: string[];  // Redundant nodes
    };

    /** Logical chain validation */
    logicalChains: {
        nodeId: string;
        soWhat: boolean;     // Can abstract up (conclusion)
        whySo: boolean;      // Can drill down (evidence)
        deadlock: boolean;   // Contradictions detected
    }[];

    /** Orphaned nodes (no parent relationship) */
    orphans: string[];

    /** Overall errors */
    errors: string[];

    /** Warnings (non-blocking) */
    warnings: string[];
}
