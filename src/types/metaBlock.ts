/**
 * Meta-Block Schema for AI-Consilium MRDE Framework
 * 
 * This defines the structured format for all agent communications,
 * enabling logical traceability and automated verification.
 */

// ============================================================================
// Core Meta-Block Types
// ============================================================================

/**
 * Evidence supporting a claim
 */
export interface Evidence {
    type: 'dataset' | 'citation' | 'reasoning' | 'observation';
    source?: string;
    description: string;
    confidence?: number; // Optional confidence in this evidence (0-1)
}

/**
 * Structured reasoning block following Premise → Inference → Conclusion
 */
export interface ReasoningBlock {
    premise: string[];      // Foundational statements or facts
    inference: string[];    // Logical steps connecting premises to conclusion
    conclusion: string;     // Final position or claim
}

/**
 * Complete Meta-Block message structure
 */
export interface MetaBlock {
    // Metadata
    speaker: string;                    // Agent identifier
    timestamp: string;                  // ISO 8601 timestamp
    messageId: string;                  // Unique message identifier

    // Core reasoning
    metaBlock: ReasoningBlock;

    // Supporting information
    evidence?: Evidence[];

    // Self-assessment
    confidence: number;                 // Agent's certainty (0-1)
    novelty: number;                    // How novel/creative (0-1)

    // Role context
    role: 'thesis' | 'antithesis' | 'synthesis';

    // Verification status
    verification?: VerificationResult;
}

// ============================================================================
// Verification Types
// ============================================================================

/**
 * Result from L1 rule-based validation
 */
export interface L1ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
}

/**
 * Result from L2 LLM-based validation
 */
export interface L2ValidationResult {
    confidenceEstimate: number;  // 0-1
    issues: string[];
    needsL3: boolean;            // Trigger external verification
}

/**
 * Combined verification result
 */
export interface VerificationResult {
    l1: L1ValidationResult;
    l2?: L2ValidationResult;
    l3?: ExternalVerificationResult;
    overallStatus: 'passed' | 'warning' | 'failed' | 'pending';
}

/**
 * External verification (L3) result
 */
export interface ExternalVerificationResult {
    verifier: string;
    result: 'approved' | 'rejected' | 'needs_revision';
    feedback: string;
}

// ============================================================================
// Consensus Types
// ============================================================================

/**
 * Vote on a proposal
 */
export interface Vote {
    voterId: string;
    targetMessageId: string;
    decision: 'agree' | 'disagree' | 'abstain';
    confidence: number;
    reason?: string;
    timestamp: string;
}

/**
 * Consensus calculation result
 */
export interface ConsensusResult {
    status: 'consensus' | 'revise' | 'brainstorm';
    score: number;              // Weighted agreement score (0-1)
    votes: Vote[];
    recommendation?: string;
}

// ============================================================================
// JSON-LD Context
// ============================================================================

/**
 * JSON-LD context for semantic web compatibility
 */
export const META_BLOCK_CONTEXT = {
    "@context": {
        "@vocab": "http://ai-consilium.org/schema#",
        "speaker": "http://schema.org/author",
        "timestamp": "http://schema.org/dateCreated",
        "premise": "http://ai-consilium.org/schema#premise",
        "inference": "http://ai-consilium.org/schema#inference",
        "conclusion": "http://ai-consilium.org/schema#conclusion",
        "confidence": "http://ai-consilium.org/schema#confidence",
        "novelty": "http://ai-consilium.org/schema#novelty",
        "evidence": "http://schema.org/evidence"
    }
};

/**
 * Convert MetaBlock to JSON-LD format
 */
export function toJsonLD(metaBlock: MetaBlock): object {
    return {
        ...META_BLOCK_CONTEXT,
        "@type": "MetaBlock",
        "@id": metaBlock.messageId,
        ...metaBlock
    };
}

// ============================================================================
// Validation Rules
// ============================================================================

/**
 * L1 Validation Rules (Rule-based)
 */
export const L1_RULES = {
    // Required fields
    REQUIRED_FIELDS: ['speaker', 'timestamp', 'metaBlock', 'confidence', 'novelty', 'role'],

    // Confidence bounds
    MIN_CONFIDENCE: 0,
    MAX_CONFIDENCE: 1,

    // Novelty bounds
    MIN_NOVELTY: 0,
    MAX_NOVELTY: 1,

    // Suspicious patterns
    HIGH_CONFIDENCE_HIGH_NOVELTY_THRESHOLD: {
        confidence: 0.9,
        novelty: 0.7
    },

    // Minimum content requirements
    MIN_PREMISE_COUNT: 1,
    MIN_INFERENCE_COUNT: 1,
    MIN_CONCLUSION_LENGTH: 10,

    // Maximum lengths (prevent abuse)
    MAX_PREMISE_COUNT: 10,
    MAX_INFERENCE_COUNT: 10,
    MAX_CONCLUSION_LENGTH: 1000
};

/**
 * L2 Validation Thresholds
 */
export const L2_THRESHOLDS = {
    // Trigger L3 if confidence estimate is below this
    L3_TRIGGER_THRESHOLD: 0.75,

    // Minimum acceptable consistency score
    MIN_CONSISTENCY_SCORE: 0.6
};

/**
 * Consensus Thresholds
 */
export const CONSENSUS_THRESHOLDS = {
    CONSENSUS: 0.7,      // >= 0.7: Consensus reached
    REVISE: 0.4,         // 0.4-0.7: Needs revision
    BRAINSTORM: 0.4      // < 0.4: Back to brainstorming
};

// ============================================================================
// Helper Types
// ============================================================================

/**
 * Message with Meta-Block structure
 */
export interface StructuredMessage {
    id: string;
    sender: 'user' | 'agent';
    agentName?: string;
    content: string;           // Human-readable summary
    metaBlock?: MetaBlock;     // Structured reasoning
    timestamp: number;
    votes?: Vote[];
}

/**
 * Discussion state
 */
export interface DiscussionState {
    messages: StructuredMessage[];
    consensusHistory: ConsensusResult[];
    activeProposal?: MetaBlock;
    failedValidations: string[];  // Message IDs that failed validation
}
