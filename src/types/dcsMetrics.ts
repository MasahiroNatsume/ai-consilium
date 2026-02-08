/**
 * DCS Metrics Type Definition
 * Discussion Contribution Score components
 */

export interface DCSMetrics {
    novelty: number;           // 0.0-1.0: How unique is this contribution
    logicalDensity: number;    // 0.0-1.0: How concrete and evidence-based
    structuralProgress: number; // 0.0-1.0: How much does it advance the tree
    overall: number;           // Average of the three
}

export interface DCSThresholds {
    novelty: number;
    logicalDensity: number;
    structuralProgress: number;
    overall: number;
}

// Week 3: Updated thresholds with novelty focus
// Adjusted lower to reduce early rejections while NOVELTY_BOOSTERS prompt takes effect
export const DEFAULT_DCS_THRESHOLDS: DCSThresholds = {
    novelty: 0.5,           // Lowered from 0.7 - gradual learning curve
    logicalDensity: 0.5,    // Maintained - minimum logical rigor
    structuralProgress: 0.4, // Lowered - allow exploratory contributions
    overall: 0.5            // Lowered from 0.6 - better acceptance rate
};
