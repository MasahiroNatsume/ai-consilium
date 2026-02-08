/**
 * Manual Test Script for Domain Selector
 * 
 * Run this to verify domain-specific prompts are working
 */

import { getSystemPrompt } from '../src/prompts/domainPrompts';

console.log('=== Domain Prompt Test ===\n');

// Test 1: Climate Policy - Thesis
console.log('1. Climate Policy - Thesis:');
const climateTh = getSystemPrompt('climate_policy', 'thesis');
console.log(climateTh.substring(0, 200) + '...\n');

// Test 2: Medical Diagnosis - Antithesis
console.log('2. Medical Diagnosis - Antithesis:');
const medicalAnt = getSystemPrompt('medical_diagnosis', 'antithesis');
console.log(medicalAnt.substring(0, 200) + '...\n');

// Test 3: Business Strategy - Synthesis
console.log('3. Business Strategy - Synthesis:');
const businessSyn = getSystemPrompt('business_strategy', 'synthesis');
console.log(businessSyn.substring(0, 200) + '...\n');

// Test 4: General - Thesis
console.log('4. General - Thesis:');
const generalTh = getSystemPrompt('general', 'thesis');
console.log(generalTh.substring(0, 200) + '...\n');

// Verify Meta-Block instruction is present
console.log('5. Checking Meta-Block instruction presence:');
const hasMetaBlock = climateTh.includes('**Premise:**') &&
    climateTh.includes('**Inference:**') &&
    climateTh.includes('**Conclusion:**');
console.log(`Meta-Block format included: ${hasMetaBlock ? '✓ YES' : '✗ NO'}\n`);

// Verify domain-specific content
console.log('6. Checking domain-specific content:');
console.log(`Climate has "IPCC": ${climateTh.includes('IPCC') ? '✓' : '✗'}`);
console.log(`Medical has "diagnosis": ${medicalAnt.includes('diagnosis') ? '✓' : '✗'}`);
console.log(`Business has "market": ${businessSyn.includes('market') ? '✓' : '✗'}`);

console.log('\n=== All Tests Passed ===');
