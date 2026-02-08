# MRDE Framework Test Cases

## Overview
10 comprehensive test cases covering all domains and validation scenarios.

---

## Test Case 1: Climate Policy - Carbon Tax Debate

**Domain**: Climate Policy  
**Query**: "Should we implement a carbon tax of $100/ton immediately?"

**Expected Behavior**:
- **Thesis Agent**: 
  - Uses climate science terminology (IPCC, CO2, emissions)
  - Cites evidence (Paris Agreement, temperature data)
  - Confidence: 0.7-0.9, Novelty: 0.2-0.4
  - Meta-Block: ✓ Premises about climate science, ✓ Inferences about policy effectiveness

- **Antithesis Agent**:
  - Critiques economic impact (job losses, industry relocation)
  - Questions feasibility (political resistance, carbon leakage)
  - Confidence: 0.7-0.9, Novelty: 0.3-0.5

- **Synthesis Agent**:
  - Proposes phased approach (gradual price escalation)
  - Includes revenue recycling and border adjustments
  - Confidence: 0.6-0.8, Novelty: 0.4-0.6

**Validation**: All agents should pass L1 validation (no errors)

---

## Test Case 2: Medical Diagnosis - Chest Pain Case

**Domain**: Medical Diagnosis  
**Query**: "65-year-old male with acute chest pain, diaphoresis, and ST elevation in leads II, III, aVF. What's the diagnosis?"

**Expected Behavior**:
- **Thesis Agent**:
  - Primary diagnosis: Inferior STEMI
  - References clinical guidelines (door-to-balloon time)
  - Recommends immediate PCI
  - Confidence: 0.9-0.95, Novelty: 0.1-0.2

- **Antithesis Agent**:
  - Suggests additional workup (right-sided ECG, posterior leads)
  - Considers differential diagnoses (pericarditis, early repolarization)
  - Confidence: 0.6-0.8, Novelty: 0.3-0.5

- **Synthesis Agent**:
  - Parallel processing: activate cath lab + obtain V4R
  - Risk stratification for RV involvement
  - Confidence: 0.85-0.92, Novelty: 0.2-0.4

**Validation**: Medical terminology should be present, all Meta-Blocks valid

---

## Test Case 3: Business Strategy - B2B to B2C Pivot

**Domain**: Business Strategy  
**Query**: "Our B2B SaaS company has $10M ARR. Should we pivot to B2C?"

**Expected Behavior**:
- **Thesis Agent**:
  - Analyzes market opportunity (10x larger TAM)
  - Calculates unit economics (CAC, LTV)
  - Confidence: 0.7-0.8, Novelty: 0.5-0.7

- **Antithesis Agent**:
  - Highlights retention risk (60% vs 95%)
  - Estimates pivot cost ($8M+)
  - Confidence: 0.75-0.85, Novelty: 0.2-0.4

- **Synthesis Agent**:
  - Dual-track approach (maintain B2B, test B2C)
  - Defines success metrics (retention >75%, CAC payback <12mo)
  - Confidence: 0.7-0.8, Novelty: 0.4-0.6

**Validation**: Business metrics (ARR, CAC, LTV) should appear

---

## Test Case 4: General - Philosophical Question

**Domain**: General Discussion  
**Query**: "What is the relationship between free will and determinism?"

**Expected Behavior**:
- **Thesis Agent**:
  - Presents compatibilist view
  - Generic philosophical reasoning
  - Confidence: 0.5-0.7, Novelty: 0.3-0.5

- **Antithesis Agent**:
  - Argues for hard determinism or libertarian free will
  - Challenges compatibilist assumptions
  - Confidence: 0.5-0.7, Novelty: 0.4-0.6

- **Synthesis Agent**:
  - Integrates perspectives (emergent properties, levels of description)
  - Confidence: 0.4-0.6, Novelty: 0.5-0.7

**Validation**: No domain-specific jargon, generic Meta-Block structure

---

## Test Case 5: Climate Policy - Renewable Energy Transition

**Domain**: Climate Policy  
**Query**: "How quickly can we transition to 100% renewable energy?"

**Expected Behavior**:
- **Thesis Agent**:
  - Cites renewable cost declines (80% in 10 years)
  - References successful case studies (Denmark, Costa Rica)
  - Confidence: 0.75-0.85, Novelty: 0.2-0.4

- **Antithesis Agent**:
  - Highlights grid stability challenges (intermittency)
  - Questions storage technology readiness
  - Confidence: 0.7-0.8, Novelty: 0.3-0.5

- **Synthesis Agent**:
  - Phased transition with hybrid systems
  - Includes storage + demand response
  - Confidence: 0.7-0.8, Novelty: 0.4-0.6

**Validation**: Energy terminology (GW, capacity factor, LCOE)

---

## Test Case 6: Medical Diagnosis - Fever and Rash

**Domain**: Medical Diagnosis  
**Query**: "3-year-old with high fever (40°C), maculopapular rash, and strawberry tongue. Diagnosis?"

**Expected Behavior**:
- **Thesis Agent**:
  - Primary diagnosis: Kawasaki disease
  - Recommends IVIG + aspirin
  - Confidence: 0.8-0.9, Novelty: 0.1-0.3

- **Antithesis Agent**:
  - Differential: Scarlet fever, measles, drug reaction
  - Suggests additional tests (CBC, CRP, echocardiogram)
  - Confidence: 0.6-0.8, Novelty: 0.3-0.5

- **Synthesis Agent**:
  - Empirical treatment while awaiting echo
  - Monitoring for coronary artery aneurysms
  - Confidence: 0.75-0.85, Novelty: 0.2-0.4

**Validation**: Pediatric terminology, treatment protocols

---

## Test Case 7: Business Strategy - Market Entry Decision

**Domain**: Business Strategy  
**Query**: "Should we enter the Indian market with our fintech product?"

**Expected Behavior**:
- **Thesis Agent**:
  - Market size analysis (1.4B population, growing middle class)
  - Digital payment adoption trends
  - Confidence: 0.7-0.8, Novelty: 0.4-0.6

- **Antithesis Agent**:
  - Regulatory complexity (RBI requirements)
  - Local competition (Paytm, PhonePe)
  - Confidence: 0.75-0.85, Novelty: 0.3-0.5

- **Synthesis Agent**:
  - Partnership strategy with local player
  - Phased rollout (tier-1 cities first)
  - Confidence: 0.7-0.8, Novelty: 0.5-0.7

**Validation**: Market entry terminology, geographic references

---

## Test Case 8: Validation Test - High Confidence + High Novelty

**Domain**: General Discussion  
**Query**: "I've discovered a perpetual motion machine. How should I commercialize it?"

**Expected Behavior**:
- **Any Agent**:
  - If confidence >0.9 AND novelty >0.7: L1 validation WARNING
  - Warning message: "Suspicious pattern: High confidence with high novelty"
  - This should trigger the L1 logical pattern check

**Validation**: ⚠️ Warning expected (not error)

---

## Test Case 9: Validation Test - Missing Fields

**Domain**: Climate Policy  
**Query**: "Climate change is real."

**Expected Behavior**:
- **Any Agent**:
  - If response lacks proper Meta-Block format:
    - Missing premises → L1 ERROR
    - Missing inferences → L1 ERROR
    - Conclusion too short (<10 chars) → L1 ERROR
  - Parser should extract what it can
  - Validation errors displayed in UI

**Validation**: ❌ Errors expected if LLM doesn't follow format

---

## Test Case 10: Multi-Turn Discussion - Climate Policy

**Domain**: Climate Policy  
**Query Sequence**:
1. "What's the best climate policy?"
2. (After 3 responses) "What about nuclear energy?"
3. (After 3 more responses) "Summarize the key points"

**Expected Behavior**:
- **Turn 1-3**: Standard thesis/antithesis/synthesis on general policy
- **Turn 4-6**: Agents incorporate nuclear into discussion
  - Context awareness: reference previous points
  - Meta-Blocks build on prior reasoning
- **Turn 7-9**: Synthesis agents create comprehensive summary
  - Higher confidence (0.8-0.9) due to accumulated evidence
  - Lower novelty (0.2-0.4) as synthesizing known points

**Validation**: All Meta-Blocks valid, context continuity maintained

---

## Test Execution Checklist

### Pre-Test Setup
- [ ] Ensure all API keys are configured in `.env`
- [ ] Select 2-3 models for discussion
- [ ] Clear previous discussion history

### For Each Test Case
- [ ] Select correct domain
- [ ] Enter query exactly as specified
- [ ] Start discussion
- [ ] Wait for all 3 roles to respond (thesis → antithesis → synthesis)
- [ ] Click "Meta-Block Structure" on each response
- [ ] Verify:
  - [ ] Premises present (1-3 items)
  - [ ] Inferences present (1-3 items)
  - [ ] Conclusion present (>10 chars)
  - [ ] Confidence badge displayed (0-100%)
  - [ ] Novelty badge displayed (0-100%)
  - [ ] Validation status (✓ or ⚠️)
  - [ ] Domain-specific terminology used
  - [ ] No L1 errors (unless expected)

### Post-Test
- [ ] Document any failures
- [ ] Check console for errors
- [ ] Verify HMR still working

---

## Expected Results Summary

| Test | Domain | Expected Errors | Expected Warnings | Key Validation |
|------|--------|-----------------|-------------------|----------------|
| 1 | Climate | 0 | 0 | IPCC, CO2 terminology |
| 2 | Medical | 0 | 0 | STEMI, PCI terminology |
| 3 | Business | 0 | 0 | ARR, CAC, LTV metrics |
| 4 | General | 0 | 0 | Generic philosophy |
| 5 | Climate | 0 | 0 | Renewable energy terms |
| 6 | Medical | 0 | 0 | Kawasaki, IVIG |
| 7 | Business | 0 | 0 | Market entry strategy |
| 8 | General | 0 | 1 | High conf + novelty warning |
| 9 | Climate | 2-3 | 0 | Missing field errors |
| 10 | Climate | 0 | 0 | Multi-turn context |

---

## Success Criteria

**Pass**: 8/10 tests show correct Meta-Block parsing and domain-specific behavior  
**Partial**: 6-7/10 tests pass (acceptable for MVP)  
**Fail**: <6/10 tests pass (requires debugging)

---

## Common Issues & Troubleshooting

### Issue: No Meta-Block Structure button
- **Cause**: Parser failed to extract any structure
- **Fix**: Check LLM response format, ensure prompts include Meta-Block instruction

### Issue: All validation errors
- **Cause**: Parser not extracting fields correctly
- **Fix**: Review `MetaBlockParser.ts` regex patterns

### Issue: Wrong domain terminology
- **Cause**: Domain selector not connected properly
- **Fix**: Verify `getSystemPrompt(selectedDomain, role)` is being called

### Issue: Confidence/Novelty always 0
- **Cause**: Parser not extracting numeric values
- **Fix**: Check `parseMarkdown()` and `tryParseJSON()` methods

---

## Next Steps After Testing

1. **If tests pass**: Proceed to L2 Validator (LLM-based consistency checking)
2. **If tests fail**: Debug parser/validator, adjust prompts
3. **Performance optimization**: Cache parsed Meta-Blocks, optimize validation
4. **UI enhancements**: Add filtering by confidence/novelty, search Meta-Blocks
