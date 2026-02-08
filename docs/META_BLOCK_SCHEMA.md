# Meta-Block Schema Documentation

## Overview

The Meta-Block schema provides a structured format for AI agent communications in the MRDE framework. Every agent message follows the **Premise → Inference → Conclusion** pattern with self-assessment metrics.

## Quick Start

### 1. Basic Usage

```typescript
import { MetaBlock } from './types/metaBlock';
import { L1Validator } from './services/verification/L1Validator';
import { MetaBlockParser } from './services/verification/MetaBlockParser';

// Parse LLM response
const parser = new MetaBlockParser();
const metaBlock = parser.parse(llmResponse, 'Agent-A', 'thesis');

// Validate
const validator = new L1Validator();
const result = validator.validate(metaBlock as MetaBlock);

if (result.valid) {
  console.log('✓ Valid Meta-Block');
} else {
  console.error('✗ Validation errors:', result.errors);
}
```

### 2. Example Meta-Block (JSON)

```json
{
  "speaker": "Agent-Climate-Expert",
  "timestamp": "2026-02-08T05:30:00Z",
  "messageId": "msg-1707358200-abc123",
  "role": "thesis",
  "metaBlock": {
    "premise": [
      "Global CO2 levels increased 30% since 1990",
      "Radiative forcing correlates with CO2 concentration"
    ],
    "inference": [
      "Increased CO2 → Enhanced greenhouse effect",
      "Enhanced greenhouse effect → Higher global temperatures"
    ],
    "conclusion": "Average global temperature has risen approximately 1.1°C since pre-industrial times"
  },
  "evidence": [
    {
      "type": "dataset",
      "source": "https://climate.nasa.gov/vital-signs/carbon-dioxide/",
      "description": "NASA CO2 measurements from Mauna Loa Observatory"
    }
  ],
  "confidence": 0.92,
  "novelty": 0.15
}
```

### 3. Example Meta-Block (Markdown Format)

Agents can also output in markdown format, which will be parsed automatically:

```markdown
**Premise:**
- Global CO2 levels increased 30% since 1990
- Radiative forcing correlates with CO2 concentration

**Inference:**
- Increased CO2 → Enhanced greenhouse effect
- Enhanced greenhouse effect → Higher global temperatures

**Conclusion:**
Average global temperature has risen approximately 1.1°C since pre-industrial times

**Confidence:** 0.92
**Novelty:** 0.15
```

## Validation Rules

### L1 (Rule-Based) Validation

| Rule | Requirement |
|------|-------------|
| Required Fields | speaker, timestamp, metaBlock, confidence, novelty, role |
| Confidence Range | 0.0 - 1.0 |
| Novelty Range | 0.0 - 1.0 |
| Min Premises | 1 |
| Min Inferences | 1 |
| Min Conclusion Length | 10 characters |
| Suspicious Pattern | High confidence (≥0.9) + High novelty (≥0.7) triggers warning |

### L2 (LLM-Based) Validation

- Evaluates logical consistency
- Returns confidence estimate (0-1)
- Triggers L3 if confidence < 0.75

## Agent System Prompt Template

```
You are a discussion agent using the Meta-Block format. Structure ALL responses as:

**Premise:**
- [List foundational facts/assumptions]

**Inference:**
- [Show logical steps]

**Conclusion:**
[Your final position]

**Confidence:** [0-1, your certainty]
**Novelty:** [0-1, how creative/novel]

Rules:
1. At least 1 premise and 1 inference required
2. Confidence reflects your certainty in the conclusion
3. Novelty reflects how creative/unconventional your idea is
4. Novel ideas (>0.6) will be flagged for review
```

## JSON-LD Support

Meta-Blocks can be exported to JSON-LD for semantic web compatibility:

```typescript
import { toJsonLD } from './types/metaBlock';

const jsonLD = toJsonLD(metaBlock);
// Output includes @context, @type, @id for RDF compatibility
```

## Next Steps

- **L2 Validator**: Implement LLM-based consistency checking
- **Consensus Engine**: Weighted voting system
- **UI Components**: Visualize Meta-Block structure
- **Traceability**: Track argument lineage
