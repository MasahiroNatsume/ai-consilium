/**
 * Example usage of Meta-Block schema and validation
 */

import { MetaBlock } from '../types/metaBlock';
import { L1Validator } from '../services/verification/L1Validator';
import { MetaBlockParser } from '../services/verification/MetaBlockParser';

// ============================================================================
// Example 1: Valid Meta-Block
// ============================================================================

const validMetaBlock: MetaBlock = {
    speaker: 'Agent-Climate',
    timestamp: '2026-02-08T05:30:00Z',
    messageId: 'msg-001',
    role: 'thesis',
    metaBlock: {
        premise: [
            'CO2 levels have increased 30% since 1990',
            'CO2 is a greenhouse gas'
        ],
        inference: [
            'More CO2 → Enhanced greenhouse effect',
            'Enhanced greenhouse effect → Temperature rise'
        ],
        conclusion: 'Global temperatures have risen ~1.1°C'
    },
    confidence: 0.92,
    novelty: 0.15,
    evidence: [
        {
            type: 'dataset',
            source: 'https://climate.nasa.gov',
            description: 'NASA CO2 measurements'
        }
    ]
};

// ============================================================================
// Example 2: Invalid Meta-Block (Missing required fields)
// ============================================================================

const invalidMetaBlock = {
    speaker: 'Agent-B',
    // Missing timestamp, messageId, role
    metaBlock: {
        premise: [], // Empty premise (invalid)
        inference: ['Some inference'],
        conclusion: 'Too short' // Too short (< 10 chars)
    },
    confidence: 1.5, // Out of range
    novelty: -0.1    // Out of range
} as any;

// ============================================================================
// Example 3: Parsing LLM Response
// ============================================================================

const llmMarkdownResponse = `
**Premise:**
- Renewable energy costs have decreased 80% in the last decade
- Solar and wind are now cheaper than fossil fuels in most regions

**Inference:**
- Lower costs → Increased adoption
- Increased adoption → Reduced carbon emissions

**Conclusion:**
Transitioning to renewable energy is economically viable and environmentally necessary

**Confidence:** 0.85
**Novelty:** 0.4
`;

const llmJsonResponse = `
\`\`\`json
{
  "premise": ["AI can process vast amounts of data", "Pattern recognition improves with data"],
  "inference": ["More data → Better patterns", "Better patterns → More accurate predictions"],
  "conclusion": "AI systems improve with scale",
  "confidence": 0.78,
  "novelty": 0.25
}
\`\`\`
`;

// ============================================================================
// Example 4: Validation Workflow
// ============================================================================

function validateAndLog(metaBlock: any, label: string) {
    console.log(`\n=== ${label} ===`);

    const validator = new L1Validator();
    const result = validator.validate(metaBlock);

    if (result.valid) {
        console.log('✓ VALID');
        if (result.warnings.length > 0) {
            console.log('⚠ Warnings:', result.warnings);
        }
    } else {
        console.log('✗ INVALID');
        console.log('Errors:', result.errors);
    }
}

// ============================================================================
// Example 5: Complete Workflow
// ============================================================================

async function completeWorkflow() {
    const parser = new MetaBlockParser();
    const validator = new L1Validator();

    // Parse markdown response
    const parsedMarkdown = parser.parse(llmMarkdownResponse, 'Agent-Energy', 'thesis');
    console.log('\n=== Parsed Markdown ===');
    console.log(JSON.stringify(parsedMarkdown, null, 2));

    // Validate
    const markdownValidation = validator.validate(parsedMarkdown as MetaBlock);
    console.log('\nValidation:', markdownValidation.valid ? '✓ PASS' : '✗ FAIL');

    // Parse JSON response
    const parsedJson = parser.parse(llmJsonResponse, 'Agent-AI', 'antithesis');
    console.log('\n=== Parsed JSON ===');
    console.log(JSON.stringify(parsedJson, null, 2));

    // Validate
    const jsonValidation = validator.validate(parsedJson as MetaBlock);
    console.log('\nValidation:', jsonValidation.valid ? '✓ PASS' : '✗ FAIL');
}

// ============================================================================
// Run Examples
// ============================================================================

if (require.main === module) {
    validateAndLog(validMetaBlock, 'Valid Meta-Block');
    validateAndLog(invalidMetaBlock, 'Invalid Meta-Block');
    completeWorkflow();
}

export {
    validMetaBlock,
    invalidMetaBlock,
    llmMarkdownResponse,
    llmJsonResponse,
    validateAndLog,
    completeWorkflow
};
