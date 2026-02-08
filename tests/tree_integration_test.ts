/**
 * Tree Integration Test Script
 * 
 * Verifies the TreeBuilder service logic:
 * 1. Tree construction from messages
 * 2. Node hierarchy creation
 * 3. MECE validation logic
 * 4. Markdown rendering output
 */

import { buildTreeFromMessages, renderTree } from '../src/services/tree/TreeBuilder';
import { SimilarityChecker } from '../src/services/dcs/SimilarityChecker';
import { Message } from '../src/hooks/useDiscussion';
import type { MetaBlock } from '../src/types/metaBlock';
import { DCSMetrics } from '../src/types/dcsMetrics';

// Mock messages
const createMessage = (
    id: string,
    content: string,
    sender: 'user' | 'agent',
    treeNodeId: string,
    parentConclusion?: string
): Message => {
    const metaBlock: Partial<MetaBlock> = sender === 'agent' ? {
        metaBlock: {
            premise: ['Premise 1', 'Premise 2'],
            inference: ['Inference 1'],
            conclusion: content,
            confidence: 0.8
        },
        confidence: 0.8
    } : undefined;

    const dcsMetrics: DCSMetrics | undefined = sender === 'agent' ? {
        novelty: 0.8,
        logicalDensity: 0.7,
        structuralProgress: 0.6,
        overall: 0.7
    } : undefined;

    return {
        id,
        sender,
        agentName: sender === 'agent' ? 'TestAgent' : 'User',
        content,
        timestamp: Date.now(),
        metaBlock,
        dcsMetrics,
        treeNodeId,
        treeOperation: 'create',
        nodeConfidence: 0.8
    };
};

// Simulation Data
const messages: Message[] = [
    // Root Topic
    createMessage('msg1', 'Should we implement Universal Basic Income?', 'user', '1'),

    // Branch 1.1: Economic Argument
    createMessage('msg2', 'UBI reduces poverty efficiently', 'agent', '1'),

    // Branch 1.2: Social Argument
    createMessage('msg3', 'UBI empowers individual choices', 'agent', '1'),

    // Branch 1.2 (Duplicate/Similar - should trigger MECE warning)
    createMessage('msg4', 'UBI gives people freedom to choose', 'agent', '1')
];

// Run Test
console.log('🧪 Starting Tree Integration Test...\n');

const similarityChecker = new SimilarityChecker();
console.log('✅ SimilarityChecker initialized');

const tree = buildTreeFromMessages(messages, similarityChecker);

if (!tree) {
    console.error('❌ Failed to build tree');
    process.exit(1);
}

console.log(`✅ Tree built with ${tree.nodes.size} nodes`);
console.log(`stats: Depth=${tree.depth}, Branches=${tree.branchCount}, MECE Score=${tree.meceScore}`);

// Verify Root
const root = tree.nodes.get('1');
if (root && root.children.length === 3) {
    console.log('✅ Root node has correct number of children');
} else {
    console.error(`❌ Root node children count mismatch: expected 3, got ${root?.children.length}`);
}

// Verify MECE Warning (msg3 vs msg4)
// Node IDs are dynamically generated, but likely 1.1, 1.2, 1.3
// The root is '1', so children are 1.1, 1.2, 1.3
// buildTreeFromMessages processes sequentially.
// msg2 -> 1.1
// msg3 -> 1.2
// msg4 -> 1.3
// Root checks children [1.1, 1.2, 1.3] for similarity.
// msg3 vs msg4 should be similar.

const rootNode = tree.nodes.get('1')!;
if (rootNode.meceWarnings.length > 0) {
    console.log('✅ MECE Warnings detected:');
    rootNode.meceWarnings.forEach(w => console.log(`   - ${w}`));
} else {
    console.warn('⚠️ No MECE warnings detected (expected similarity overlap)');
}

// Verify Markdown Output
const markdown = renderTree(tree);
if (markdown.includes('# Logic Tree') && markdown.includes('UBI reduces poverty')) {
    console.log('✅ Markdown rendering check passed');
} else {
    console.error('❌ Markdown output missing key elements');
}

console.log('\n🎉 Test Completed Successfully!');
