/**
 * TreeVisualizer Component
 * 
 * Interactive tree visualization with expandable/collapsible nodes
 * Displays Logic Tree structure with MECE validation warnings
 */

import React, { useState } from 'react';
import { ChevronRight, AlertTriangle } from 'lucide-react';
import type { DiscussionTree, TreeNode } from '../types/treeNode';

interface TreeVisualizerProps {
    tree: DiscussionTree;
}

export const TreeVisualizer: React.FC<TreeVisualizerProps> = ({ tree }) => {
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['1']));

    const toggleNode = (nodeId: string) => {
        setExpandedNodes(prev => {
            const next = new Set(prev);
            if (next.has(nodeId)) {
                next.delete(nodeId);
            } else {
                next.add(nodeId);
            }
            return next;
        });
    };

    const renderNode = (node: TreeNode): JSX.Element => {
        const hasChildren = node.children.length > 0;
        const isExpanded = expandedNodes.has(node.id);

        return (
            <div key={node.id} className="mb-2">
                <div
                    className={`flex items-start gap-2 p-3 rounded-lg transition-colors ${hasChildren ? 'cursor-pointer hover:bg-[#3c4043]' : ''
                        } ${!node.isMECE ? 'bg-yellow-900/20' : 'bg-[#1E1F20]'}`}
                    onClick={() => hasChildren && toggleNode(node.id)}
                >
                    {hasChildren && (
                        <ChevronRight
                            size={16}
                            className={`mt-1 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-90' : ''
                                }`}
                        />
                    )}
                    {!hasChildren && <div className="w-4" />}

                    <div className="flex-1 min-w-0">
                        {/* Node Header */}
                        <div className="flex items-start gap-2 mb-1">
                            <span className="text-xs font-mono text-cyan-400 flex-shrink-0">
                                [{node.id}]
                            </span>
                            <span className="text-sm text-[#E8EAED] font-medium">
                                {node.conclusion}
                            </span>
                        </div>

                        {/* Metadata */}
                        <div className="flex flex-wrap gap-3 text-xs text-[#9AA0A6] mt-2">
                            <span>👤 {node.agentName}</span>
                            <span>
                                📊 信頼度:
                                <span className={`font-semibold ml-1 ${node.confidence >= 0.7 ? 'text-green-400' :
                                        node.confidence >= 0.5 ? 'text-yellow-400' :
                                            'text-red-400'
                                    }`}>
                                    {(node.confidence * 100).toFixed(0)}%
                                </span>
                            </span>
                            <span>
                                ✨ 新規性:
                                <span className="font-semibold ml-1 text-purple-400">
                                    {(node.novelty * 100).toFixed(0)}%
                                </span>
                            </span>
                        </div>

                        {/* MECE Warnings */}
                        {node.meceWarnings.length > 0 && (
                            <div className="mt-2 p-2 bg-yellow-900/30 border border-yellow-600/50 rounded text-xs">
                                <div className="flex items-center gap-1 text-yellow-300 font-semibold mb-1">
                                    <AlertTriangle size={12} />
                                    <span>MECE警告</span>
                                </div>
                                <ul className="list-disc list-inside text-yellow-200/80 space-y-0.5">
                                    {node.meceWarnings.map((warning, idx) => (
                                        <li key={idx}>{warning}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                {/* Children */}
                {isExpanded && hasChildren && (
                    <div className="ml-6 mt-1 border-l-2 border-[#3c4043] pl-3">
                        {node.children.map((childId: string) => {
                            const child = tree.nodes.get(childId);
                            return child ? renderNode(child) : null;
                        })}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="p-4 bg-[#131314] rounded-lg">
            {/* Tree Header */}
            <div className="mb-4 pb-3 border-b border-[#3c4043]">
                <h3 className="text-lg font-bold text-[#E8EAED] mb-2">🌲 Logic Tree</h3>
                <div className="flex gap-4 text-xs text-[#9AA0A6]">
                    <span>ノード数: <span className="text-cyan-400 font-semibold">{tree.nodes.size}</span></span>
                    <span>深度: <span className="text-cyan-400 font-semibold">{tree.depth}</span></span>
                    <span>
                        MECEスコア:
                        <span className={`font-semibold ml-1 ${tree.meceScore >= 0.8 ? 'text-green-400' :
                                tree.meceScore >= 0.6 ? 'text-yellow-400' :
                                    'text-red-400'
                            }`}>
                            {(tree.meceScore * 100).toFixed(0)}%
                        </span>
                    </span>
                </div>
            </div>

            {/* Tree Content */}
            <div className="space-y-1">
                {renderNode(tree.root)}
            </div>
        </div>
    );
};
