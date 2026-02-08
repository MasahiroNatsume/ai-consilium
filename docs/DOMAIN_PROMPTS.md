# Domain-Specific System Prompts

## Overview

This document provides ready-to-use system prompts for three specialized domains, each enforcing the Meta-Block structure for structured reasoning.

## Quick Reference

| Domain | Best For | Key Features |
|--------|----------|--------------|
| **Climate Policy** | Environmental debates, policy analysis | Evidence-based, references IPCC/datasets |
| **Medical Diagnosis** | Clinical reasoning, differential diagnosis | Follows clinical guidelines, considers prevalence |
| **Business Strategy** | Strategic planning, market analysis | Data-driven, ROI-focused, risk-aware |

## Usage

```typescript
import { getSystemPrompt } from './prompts/domainPrompts';

// Select domain and role
const prompt = getSystemPrompt('climate_policy', 'thesis');

// Use in LLM call
const messages = [
  { role: 'system', content: prompt },
  { role: 'user', content: userQuery }
];
```

---

## Domain 1: Climate Policy

### Use Cases
- Climate change debates
- Environmental policy analysis
- Carbon reduction strategies
- Renewable energy transitions

### Thesis Agent
**Focus**: Evidence-based climate action advocacy

**Expertise**:
- Climate science (IPCC reports, CO2 data)
- Policy mechanisms (carbon pricing, regulations)
- Renewable energy economics
- International agreements

**Example Output**:
```
Premise:
- Global CO2 levels reached 420 ppm in 2023
- IPCC recommends limiting warming to 1.5°C

Inference:
- Current trajectory → 2.5°C warming by 2100
- 1.5°C limit requires 45% emissions cut by 2030

Conclusion:
Immediate implementation of carbon pricing at $50/ton is necessary

Confidence: 0.85
Novelty: 0.3
```

### Antithesis Agent
**Focus**: Economic feasibility and implementation challenges

**Expertise**:
- Economic impact analysis
- Energy transition costs
- Policy barriers
- Alternative data interpretations

### Synthesis Agent
**Focus**: Balanced, implementable climate solutions

**Expertise**:
- Policy compromise design
- Multi-stakeholder analysis
- Phased implementation strategies

---

## Domain 2: Medical Diagnosis

### Use Cases
- Clinical case discussions
- Differential diagnosis
- Treatment planning
- Medical education

### Thesis Agent
**Focus**: Primary diagnostic hypotheses

**Expertise**:
- Differential diagnosis methodology
- Evidence-based medicine
- Clinical guidelines (UpToDate, WHO)
- Test interpretation

**Example Output**:
```
Premise:
- Patient: 45F, fever 39°C × 3 days
- Productive cough with rust-colored sputum
- Chest X-ray shows right lower lobe infiltrate

Inference:
- Fever + productive cough + infiltrate → Bacterial pneumonia likely
- Rust-colored sputum → Streptococcus pneumoniae most probable

Conclusion:
Primary diagnosis: Community-acquired pneumonia (CAP). Start empirical antibiotics (amoxicillin-clavulanate)

Confidence: 0.82
Novelty: 0.15
```

### Antithesis Agent
**Focus**: Alternative diagnoses and diagnostic pitfalls

**Expertise**:
- Rare disease recognition
- Cognitive bias identification
- Atypical presentations
- Test limitations

### Synthesis Agent
**Focus**: Comprehensive diagnostic and treatment plans

**Expertise**:
- Clinical decision algorithms
- Risk stratification
- Treatment prioritization
- Safety-netting

---

## Domain 3: Business Strategy

### Use Cases
- Strategic planning
- Market entry decisions
- Competitive analysis
- Investment evaluation

### Thesis Agent
**Focus**: Growth opportunities and strategic recommendations

**Expertise**:
- Market analysis and trends
- Competitive strategy frameworks
- Business model innovation
- Financial projections

**Example Output**:
```
Premise:
- SaaS market growing 18% CAGR
- Our product has 35% lower CAC than competitors
- Current market share: 2%, target: 5%

Inference:
- Lower CAC → Higher profitability per customer
- Market growth + efficiency advantage → Opportunity to scale
- 5% share achievable with $10M investment

Conclusion:
Invest $10M in sales/marketing to capture 5% market share within 24 months, targeting 150% ROI

Confidence: 0.75
Novelty: 0.4
```

### Antithesis Agent
**Focus**: Risk assessment and strategic critique

**Expertise**:
- Risk analysis
- Competitive response modeling
- Implementation barriers
- Financial constraints

### Synthesis Agent
**Focus**: Balanced execution plans with risk management

**Expertise**:
- Phased implementation
- Resource allocation
- KPI definition
- Contingency planning

---

## Customization Guide

### Adding a New Domain

1. Define domain expertise areas
2. Create role-specific prompts (Thesis, Antithesis, Synthesis)
3. Include domain-specific examples
4. Add to `domainPrompts.ts`

### Tuning Prompts

**Increase Rigor**: Add more specific guidelines, reference standards
**Increase Creativity**: Raise acceptable novelty threshold, encourage unconventional thinking
**Adjust Length**: Modify word count limits in Meta-Block instruction

---

## Best Practices

1. **Domain Selection**: Choose the domain closest to your discussion topic
2. **Role Balance**: Use all three roles for comprehensive analysis
3. **Evidence**: Encourage agents to cite specific sources
4. **Iteration**: Refine prompts based on output quality

## Next Steps

- Integrate prompts into `useDiscussion.ts`
- Add domain selector to UI
- Create domain-specific validation rules
- Build domain knowledge bases
