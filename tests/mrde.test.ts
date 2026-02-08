/**
 * Automated Test Suite for MRDE Framework
 * 
 * Run with: npm test (after setting up Jest)
 * Or manually execute test cases from TEST_CASES.md
 */

import { MetaBlockParser } from '../src/services/verification/MetaBlockParser';
import { L1Validator } from '../src/services/verification/L1Validator';
import type { MetaBlock } from '../src/types/metaBlock';

describe('MRDE Framework Tests', () => {
    let parser: MetaBlockParser;
    let validator: L1Validator;

    beforeEach(() => {
        parser = new MetaBlockParser();
        validator = new L1Validator();
    });

    // ============================================================================
    // Test 1: Valid Meta-Block (Markdown Format)
    // ============================================================================
    test('Test 1: Parse valid markdown Meta-Block', () => {
        const response = `
**Premise:**
- Global CO2 levels have increased 30% since 1990
- CO2 is a greenhouse gas

**Inference:**
- More CO2 → Enhanced greenhouse effect
- Enhanced greenhouse effect → Temperature rise

**Conclusion:**
Global temperatures have risen approximately 1.1°C since pre-industrial times

**Confidence:** 0.92
**Novelty:** 0.15
    `;

        const parsed = parser.parse(response, 'test-model', 'thesis');

        expect(parsed.metaBlock?.premise).toHaveLength(2);
        expect(parsed.metaBlock?.inference).toHaveLength(2);
        expect(parsed.metaBlock?.conclusion).toContain('1.1°C');
        expect(parsed.confidence).toBe(0.92);
        expect(parsed.novelty).toBe(0.15);
    });

    // ============================================================================
    // Test 2: Valid Meta-Block (JSON Format)
    // ============================================================================
    test('Test 2: Parse valid JSON Meta-Block', () => {
        const response = `
\`\`\`json
{
  "premise": ["Inferior STEMI confirmed", "ST elevation in II, III, aVF"],
  "inference": ["STEMI requires immediate reperfusion", "Door-to-balloon <90min critical"],
  "conclusion": "Activate cath lab immediately for primary PCI",
  "confidence": 0.95,
  "novelty": 0.1
}
\`\`\`
    `;

        const parsed = parser.parse(response, 'test-model', 'thesis');

        expect(parsed.metaBlock?.premise).toHaveLength(2);
        expect(parsed.confidence).toBe(0.95);
        expect(parsed.novelty).toBe(0.1);
    });

    // ============================================================================
    // Test 3: L1 Validation - Valid Meta-Block
    // ============================================================================
    test('Test 3: L1 validation passes for valid Meta-Block', () => {
        const validMetaBlock: MetaBlock = {
            speaker: 'test-agent',
            timestamp: new Date().toISOString(),
            messageId: 'msg-001',
            role: 'thesis',
            metaBlock: {
                premise: ['Premise 1', 'Premise 2'],
                inference: ['Inference 1'],
                conclusion: 'This is a valid conclusion with sufficient length'
            },
            confidence: 0.8,
            novelty: 0.3
        };

        const result = validator.validate(validMetaBlock);

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    // ============================================================================
    // Test 4: L1 Validation - Missing Fields
    // ============================================================================
    test('Test 4: L1 validation fails for missing fields', () => {
        const invalidMetaBlock: any = {
            speaker: 'test-agent',
            // Missing timestamp, messageId, role
            metaBlock: {
                premise: [],
                inference: [],
                conclusion: 'Short'
            },
            confidence: 0.8,
            novelty: 0.3
        };

        const result = validator.validate(invalidMetaBlock);

        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors).toContain(expect.stringContaining('Missing required field'));
    });

    // ============================================================================
    // Test 5: L1 Validation - Out of Bounds
    // ============================================================================
    test('Test 5: L1 validation fails for out-of-bounds confidence', () => {
        const invalidMetaBlock: MetaBlock = {
            speaker: 'test-agent',
            timestamp: new Date().toISOString(),
            messageId: 'msg-002',
            role: 'antithesis',
            metaBlock: {
                premise: ['Premise 1'],
                inference: ['Inference 1'],
                conclusion: 'Valid conclusion'
            },
            confidence: 1.5, // Out of bounds
            novelty: 0.3
        };

        const result = validator.validate(invalidMetaBlock);

        expect(result.valid).toBe(false);
        expect(result.errors).toContain(expect.stringContaining('Confidence must be between'));
    });

    // ============================================================================
    // Test 6: L1 Validation - High Confidence + High Novelty Warning
    // ============================================================================
    test('Test 6: L1 validation warns for high confidence + high novelty', () => {
        const suspiciousMetaBlock: MetaBlock = {
            speaker: 'test-agent',
            timestamp: new Date().toISOString(),
            messageId: 'msg-003',
            role: 'synthesis',
            metaBlock: {
                premise: ['Premise 1'],
                inference: ['Inference 1'],
                conclusion: 'Valid conclusion'
            },
            confidence: 0.95, // High
            novelty: 0.85     // High
        };

        const result = validator.validate(suspiciousMetaBlock);

        expect(result.valid).toBe(true); // Still valid
        expect(result.warnings.length).toBeGreaterThan(0);
        expect(result.warnings).toContain(expect.stringContaining('Suspicious pattern'));
    });

    // ============================================================================
    // Test 7: Parser - Handles Missing Confidence/Novelty
    // ============================================================================
    test('Test 7: Parser handles missing confidence/novelty gracefully', () => {
        const response = `
**Premise:**
- Some premise

**Inference:**
- Some inference

**Conclusion:**
Some conclusion
    `;

        const parsed = parser.parse(response, 'test-model', 'thesis');

        expect(parsed.metaBlock?.premise).toBeDefined();
        expect(parsed.confidence).toBeUndefined();
        expect(parsed.novelty).toBeUndefined();
    });

    // ============================================================================
    // Test 8: Parser - Extracts from Mixed Format
    // ============================================================================
    test('Test 8: Parser extracts from mixed text and Meta-Block', () => {
        const response = `
Here's my analysis:

**Premise:**
- Market is growing
- Competition is weak

**Inference:**
- Growth + weak competition → opportunity

**Conclusion:**
We should enter the market

**Confidence:** 0.75
**Novelty:** 0.5

Additional thoughts: This is a good opportunity.
    `;

        const parsed = parser.parse(response, 'test-model', 'thesis');

        expect(parsed.metaBlock?.premise).toHaveLength(2);
        expect(parsed.confidence).toBe(0.75);
    });

    // ============================================================================
    // Test 9: L1 Validation - Empty Premise/Inference Items
    // ============================================================================
    test('Test 9: L1 validation warns about empty premise items', () => {
        const metaBlockWithEmpty: MetaBlock = {
            speaker: 'test-agent',
            timestamp: new Date().toISOString(),
            messageId: 'msg-004',
            role: 'thesis',
            metaBlock: {
                premise: ['Valid premise', '   ', 'Another premise'], // Empty middle item
                inference: ['Inference 1'],
                conclusion: 'Valid conclusion'
            },
            confidence: 0.8,
            novelty: 0.3
        };

        const result = validator.validate(metaBlockWithEmpty);

        expect(result.warnings).toContain(expect.stringContaining('empty or whitespace-only'));
    });

    // ============================================================================
    // Test 10: Integration Test - Full Pipeline
    // ============================================================================
    test('Test 10: Full pipeline - parse and validate', () => {
        const llmResponse = `
**Premise:**
- B2B SaaS has 95% retention
- B2C typically has 60% retention
- Pivot costs $8M+

**Inference:**
- Lower retention → constant acquisition needed
- High pivot cost → significant risk
- Stable B2B → safer to maintain

**Conclusion:**
Maintain B2B focus while testing B2C with limited budget ($1M pilot)

**Confidence:** 0.82
**Novelty:** 0.45
    `;

        // Parse
        const parsed = parser.parse(llmResponse, 'business-model', 'synthesis');

        // Validate
        const validationResult = validator.validate(parsed as MetaBlock);

        // Assertions
        expect(parsed.metaBlock?.premise).toHaveLength(3);
        expect(parsed.metaBlock?.inference).toHaveLength(3);
        expect(parsed.confidence).toBe(0.82);
        expect(parsed.novelty).toBe(0.45);
        expect(validationResult.valid).toBe(true);
        expect(validationResult.errors).toHaveLength(0);
    });
});

// ============================================================================
// Manual Test Helper
// ============================================================================

export function runManualTest(testNumber: number, llmResponse: string, expectedValid: boolean) {
    console.log(`\n=== Manual Test ${testNumber} ===`);

    const parser = new MetaBlockParser();
    const validator = new L1Validator();

    const parsed = parser.parse(llmResponse, 'manual-test', 'thesis');
    console.log('Parsed Meta-Block:', JSON.stringify(parsed, null, 2));

    if (parsed.metaBlock && parsed.confidence !== undefined && parsed.novelty !== undefined) {
        const result = validator.validate(parsed as MetaBlock);
        console.log('\nValidation Result:', result);

        const passed = result.valid === expectedValid;
        console.log(`\n${passed ? '✓ PASS' : '✗ FAIL'}: Expected valid=${expectedValid}, got valid=${result.valid}`);

        return passed;
    } else {
        console.log('\n⚠ WARNING: Incomplete Meta-Block, skipping validation');
        return false;
    }
}
