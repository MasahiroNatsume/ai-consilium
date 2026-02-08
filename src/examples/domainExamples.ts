/**
 * Example discussions for each domain
 * Demonstrates expected Meta-Block outputs
 */

// ============================================================================
// Climate Policy Example Discussion
// ============================================================================

export const CLIMATE_POLICY_EXAMPLE = {
    topic: "Should we implement a carbon tax of $100/ton immediately?",

    thesis_response: `**Premise:**
- Current carbon price ($20-30/ton) is insufficient to meet Paris Agreement targets
- IMF estimates $75/ton needed by 2030 to limit warming to 2°C
- Revenue can fund green infrastructure and offset regressive impacts

**Inference:**
- Higher carbon price → Stronger emissions reduction signal
- Revenue recycling → Political feasibility increases
- Immediate action → Avoids costly climate damages later

**Conclusion:**
A $100/ton carbon tax with progressive revenue recycling should be implemented immediately to accelerate decarbonization and fund just transition programs.

**Confidence:** 0.78
**Novelty:** 0.45`,

    antithesis_response: `**Premise:**
- $100/ton represents 4x jump from current levels, risking economic shock
- Energy-intensive industries may relocate (carbon leakage)
- Political resistance from affected workers and regions is high

**Inference:**
- Sudden price shock → Business failures + job losses
- Carbon leakage → No net emissions reduction globally
- Political backlash → Policy reversal risk

**Conclusion:**
A gradual carbon price escalator starting at $40/ton and increasing $10/year is more sustainable than immediate $100/ton implementation.

**Confidence:** 0.82
**Novelty:** 0.35`,

    synthesis_response: `**Premise:**
- Both rapid action and economic stability are necessary
- Gradual approach allows adaptation but may be too slow
- Sector-specific treatment can balance goals

**Inference:**
- Phased approach with sector differentiation → Manages transition
- Border carbon adjustments → Prevents leakage
- Revenue recycling → Maintains political support

**Conclusion:**
Implement $60/ton immediately for power sector, $40/ton for industry with 3-year phase-in to $100/ton. Include border adjustments and 50% revenue recycling to affected communities.

**Confidence:** 0.75
**Novelty:** 0.55`
};

// ============================================================================
// Medical Diagnosis Example Discussion
// ============================================================================

export const MEDICAL_DIAGNOSIS_EXAMPLE = {
    topic: "65M presents with acute chest pain, diaphoresis, and shortness of breath. ECG shows ST elevation in leads II, III, aVF.",

    thesis_response: `**Premise:**
- ST elevation in inferior leads (II, III, aVF) is diagnostic of STEMI
- Patient has classic ACS symptoms: chest pain, diaphoresis, dyspnea
- Time to reperfusion is critical (door-to-balloon <90 min)

**Inference:**
- Inferior STEMI → Right coronary artery occlusion likely
- Immediate reperfusion needed → PCI or thrombolysis
- Delay increases mortality risk exponentially

**Conclusion:**
Diagnosis: Inferior STEMI. Activate cath lab immediately, load with aspirin 325mg + ticagrelor 180mg, target door-to-balloon <90 minutes.

**Confidence:** 0.95
**Novelty:** 0.10`,

    antithesis_response: `**Premise:**
- ST elevation can also occur in pericarditis, early repolarization, LVH
- Need to assess for RV involvement (V4R) and posterior extension (V7-V9)
- Patient's risk factors and troponin levels not yet mentioned

**Inference:**
- Incomplete assessment → Potential misdiagnosis
- RV involvement → Different fluid management needed
- Posterior extension → Larger infarct, worse prognosis

**Conclusion:**
Before cath lab activation, obtain right-sided ECG (V4R) and posterior leads (V7-V9) to assess full extent. Check troponin and consider echo if hemodynamically stable.

**Confidence:** 0.70
**Novelty:** 0.40`,

    synthesis_response: `**Premise:**
- Inferior STEMI diagnosis is highly likely but extent unclear
- Time is critical but complete assessment improves outcomes
- Can perform additional tests en route to cath lab

**Inference:**
- Parallel processing → Assessment + treatment simultaneously
- Right-sided ECG takes 2 minutes → Minimal delay
- Better risk stratification → Optimal cath lab preparation

**Conclusion:**
Activate cath lab AND obtain V4R + posterior leads immediately. Start DAPT + heparin. If V4R shows RV involvement, avoid nitrates and prepare for fluid resuscitation. Proceed to PCI within 90 minutes.

**Confidence:** 0.88
**Novelty:** 0.30`
};

// ============================================================================
// Business Strategy Example Discussion
// ============================================================================

export const BUSINESS_STRATEGY_EXAMPLE = {
    topic: "Should our B2B SaaS company pivot to B2C market?",

    thesis_response: `**Premise:**
- B2C market is 10x larger than our current B2B segment
- Our product has strong consumer appeal (4.8★ rating in beta)
- B2C CAC ($50) is lower than B2B ($2000) due to self-service model

**Inference:**
- Larger market + lower CAC → Higher growth potential
- Self-service model → Better scalability
- Consumer traction → Validates product-market fit

**Conclusion:**
Pivot to B2C with $5M investment in consumer marketing, targeting 100K users in Year 1 with $30/month subscription, projecting $36M ARR.

**Confidence:** 0.72
**Novelty:** 0.65`,

    antithesis_response: `**Premise:**
- B2B customers have 95% retention vs 60% typical B2C retention
- B2B LTV ($50K) is 20x higher than projected B2C LTV ($2.5K)
- Pivot requires complete sales/marketing rebuild ($8M+ cost)

**Inference:**
- Lower retention → Constant acquisition treadmill
- Lower LTV → Harder to achieve profitability
- High pivot cost + execution risk → Potential company failure

**Conclusion:**
Maintain B2B focus while testing B2C as separate product line with $1M budget. Avoid full pivot until B2C retention reaches 80%+.

**Confidence:** 0.80
**Novelty:** 0.25`,

    synthesis_response: `**Premise:**
- B2C opportunity is real but retention risk is significant
- B2B business is stable and profitable
- Dual-track approach possible with proper resource allocation

**Inference:**
- Separate teams → Prevents B2B disruption
- B2C freemium → Tests retention before full commitment
- B2B subsidizes B2C experimentation → Reduces risk

**Conclusion:**
Launch B2C freemium tier with dedicated 5-person team ($1.5M budget). Maintain B2B as core business. Evaluate B2C metrics after 6 months: if retention >75% and CAC payback <12 months, increase investment to $5M.

**Confidence:** 0.77
**Novelty:** 0.50`
};

// ============================================================================
// Export all examples
// ============================================================================

export const DOMAIN_EXAMPLES = {
    climate_policy: CLIMATE_POLICY_EXAMPLE,
    medical_diagnosis: MEDICAL_DIAGNOSIS_EXAMPLE,
    business_strategy: BUSINESS_STRATEGY_EXAMPLE
};
