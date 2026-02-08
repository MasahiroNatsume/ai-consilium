/**
 * TreeBuilder Service
 * 
 * Constructs and validates MECE-compliant logic trees from discussion messages
 */

import type { TreeNode, DiscussionTree } from '../../types/treeNode';
import { generateNodeId, getNodeLevel } from '../../types/treeNode';
import type { Message } from '../../hooks/useDiscussion';
import { SimilarityChecker } from '../dcs/SimilarityChecker';

/**
 * Create TreeNode from Message with Meta-Block
 */
/**
 * Create TreeNode from Message (supports both Meta-Block and plain text)
 */
export function createNodeFromMessage(
    message: Message,
    parentId: string | null,
    existingTree: DiscussionTree | null
): TreeNode {
    const nodeId = generateNodeId(parentId, existingTree);

    // Default values for plain text messages
    const conclusion = message.metaBlock?.metaBlock?.conclusion || message.content;
    const confidence = message.metaBlock?.confidence || 0.8; // Default high confidence for plain text in parallel mode
    const premise = message.metaBlock?.metaBlock?.premise || [];
    const inference = message.metaBlock?.metaBlock?.inference || [];

    return {
        id: nodeId,
        level: getNodeLevel(nodeId),
        parent: parentId,
        children: [],

        // Content
        premise,
        inference,
        conclusion,
        confidence,

        // DCS metrics
        novelty: message.dcsMetrics?.novelty || 0,
        logicalDensity: message.dcsMetrics?.logicalDensity || 0,
        structuralProgress: message.dcsMetrics?.structuralProgress || 0,

        // Metadata
        agentName: message.agentName || 'Unknown',
        messageId: message.id,
        timestamp: message.timestamp,

        // MECE validation (will be filled later)
        isMECE: false,
        meceWarnings: []
    };
}

/**
 * Validate MECE principle for a set of child nodes under a parent
 */
export function validateMECE(
    parentNode: TreeNode,
    childNodes: TreeNode[],
    similarityChecker: SimilarityChecker
): { isMECE: boolean; warnings: string[] } {
    const warnings: string[] = [];

    // 1. Mutually Exclusive Check
    for (let i = 0; i < childNodes.length; i++) {
        for (let j = i + 1; j < childNodes.length; j++) {
            const similarity = similarityChecker.cosineSimilarity(
                childNodes[i].conclusion,
                childNodes[j].conclusion
            );

            if (similarity > 0.7) {
                warnings.push(
                    `重複: "${childNodes[i].conclusion.substring(0, 30)}..." と "${childNodes[j].conclusion.substring(0, 30)}..." が類似（${(similarity * 100).toFixed(0)}%）`
                );
            }
        }
    }

    // 2. Collectively Exhaustive Check
    if (childNodes.length < 2) {
        warnings.push('網羅性不足: 最低2つの子ノードが必要（MECE分解の原則）');
    }

    // 3. Confidence check - low confidence nodes might indicate gaps
    const lowConfidenceNodes = childNodes.filter(n => n.confidence < 0.5);
    if (lowConfidenceNodes.length > childNodes.length / 2) {
        warnings.push('信頼性不足: 子ノードの半数以上が低確信度（<0.5）');
    }

    return {
        isMECE: warnings.length === 0,
        warnings
    };
}

/**
 * Render DiscussionTree as Markdown
 */
export function renderTree(tree: DiscussionTree): string {
    let markdown = '# Logic Tree\n\n';
    markdown += `**統計**: ${tree.nodes.size}ノード | 深度${tree.depth} | MECEスコア: ${(tree.meceScore * 100).toFixed(0)}%\n\n`;
    markdown += '---\n\n';

    // BFS traversal
    const queue: TreeNode[] = [tree.root];

    while (queue.length > 0) {
        const node = queue.shift()!;
        const indent = '  '.repeat(node.level - 1);

        // Node header
        markdown += `${indent}## [${node.id}] ${node.conclusion}\n\n`;

        // Metadata
        markdown += `${indent}**エージェント**: ${node.agentName} | `;
        markdown += `**信頼度**: ${(node.confidence * 100).toFixed(0)}% | `;
        markdown += `**新規性**: ${(node.novelty * 100).toFixed(0)}%\n\n`;

        // Premises
        if (node.premise.length > 0) {
            markdown += `${indent}**前提**:\n`;
            node.premise.forEach((p: string) => {
                markdown += `${indent}- ${p}\n`;
            });
            markdown += '\n';
        }

        // Inferences
        if (node.inference.length > 0) {
            markdown += `${indent}**推論**:\n`;
            node.inference.forEach((inf: string) => {
                markdown += `${indent}- ${inf}\n`;
            });
            markdown += '\n';
        }

        // MECE warnings
        if (node.meceWarnings.length > 0) {
            markdown += `${indent}⚠️ **MECE警告**:\n`;
            node.meceWarnings.forEach((w: string) => {
                markdown += `${indent}- ${w}\n`;
            });
            markdown += '\n';
        }

        markdown += '---\n\n';

        // Add children to queue
        node.children.forEach((childId: string) => {
            const childNode = tree.nodes.get(childId);
            if (childNode) queue.push(childNode);
        });
    }

    return markdown;
}

/**
 * Build DiscussionTree from message history
 */
export function buildTreeFromMessages(
    messages: Message[],
    similarityChecker: SimilarityChecker
): DiscussionTree | null {
    if (messages.length === 0) return null;

    // Create root node from first user message
    const rootMessage = messages[0];
    const rootNode: TreeNode = {
        id: '1',
        level: 1,
        parent: null,
        children: [],
        premise: [],
        inference: [],
        conclusion: rootMessage.content,
        confidence: 1.0,
        novelty: 1.0,
        logicalDensity: 1.0,
        structuralProgress: 1.0,
        agentName: 'User',
        messageId: rootMessage.id,
        timestamp: rootMessage.timestamp,
        isMECE: true,
        meceWarnings: []
    };

    const tree: DiscussionTree = {
        root: rootNode,
        nodes: new Map([['1', rootNode]]),
        depth: 1,
        branchCount: 0,
        meceScore: 1.0
    };

    // Process agent messages
    messages.slice(1).forEach((msg: Message) => {
        // Allow all agent messages, even without metaBlock
        if (msg.sender === 'agent') {
            const parentId = msg.treeNodeId || '1';
            const node = createNodeFromMessage(msg, parentId, tree);

            tree.nodes.set(node.id, node);

            // Update parent's children
            const parent = tree.nodes.get(parentId);
            if (parent) {
                parent.children.push(node.id);

                // Validate MECE if parent now has multiple children
                if (parent.children.length >= 2) {
                    const siblings = parent.children
                        .map((id: string) => tree.nodes.get(id))
                        .filter((n): n is TreeNode => n !== undefined);

                    const meceResult = validateMECE(parent, siblings, similarityChecker);
                    parent.isMECE = meceResult.isMECE;
                    parent.meceWarnings = meceResult.warnings;
                }
            }

            // Update tree depth
            tree.depth = Math.max(tree.depth, node.level);
        }
    });

    // Calculate branch count and MECE score
    tree.branchCount = Array.from(tree.nodes.values()).filter((n: TreeNode) => n.children.length > 0).length;
    const meceNodes = Array.from(tree.nodes.values()).filter((n: TreeNode) => n.isMECE);
    tree.meceScore = tree.nodes.size > 1 ? meceNodes.length / tree.nodes.size : 1.0;

    return tree;
}
