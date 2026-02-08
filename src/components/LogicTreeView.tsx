/**
 * LogicTreeView Component
 * 
 * Interactive visual representation of logic tree using React Flow
 * - Color-coded nodes by status (verified/discussing/needs_review)
 * - Line thickness based on confidence
 * - Click to focus on specific nodes
 */

import React, { useMemo, useCallback } from 'react';
import ReactFlow, {
    Node,
    Edge,
    Background,
    Controls,
    MiniMap,
    useNodesState,
    useEdgesState,
    MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { IssueNode, LogicTree } from '../types/tree';

interface LogicTreeViewProps {
    tree: LogicTree | null;
    onNodeClick?: (nodeId: string) => void;
}

export const LogicTreeView: React.FC<LogicTreeViewProps> = ({ tree, onNodeClick }) => {
    // Convert LogicTree to React Flow nodes and edges
    const { nodes, edges } = useMemo(() => {
        if (!tree || tree.nodes.size === 0) {
            return { nodes: [], edges: [] };
        }

        const flowNodes: Node[] = [];
        const flowEdges: Edge[] = [];
        const nodeArray = Array.from(tree.nodes.values());

        // Calculate positions (simple tree layout)
        const levelGroups = new Map<number, IssueNode[]>();

        nodeArray.forEach(node => {
            const level = node.id === 'ROOT' ? 0 : node.id.split('.').length;
            if (!levelGroups.has(level)) {
                levelGroups.set(level, []);
            }
            levelGroups.get(level)!.push(node);
        });

        // Position nodes
        nodeArray.forEach(node => {
            const level = node.id === 'ROOT' ? 0 : node.id.split('.').length;
            const nodesAtLevel = levelGroups.get(level) || [];
            const indexAtLevel = nodesAtLevel.indexOf(node);
            const totalAtLevel = nodesAtLevel.length;

            // Spread nodes horizontally based on level
            const xSpacing = 300;
            const ySpacing = 150;
            const xOffset = (indexAtLevel - (totalAtLevel - 1) / 2) * xSpacing;

            // Status-based styling
            const getNodeColor = (status: string) => {
                switch (status) {
                    case 'verified': return '#4ade80'; // Green
                    case 'discussing': return '#fbbf24'; // Yellow
                    case 'needs_review': return '#f87171'; // Red
                    default: return '#9ca3af'; // Gray
                }
            };

            const getNodeBorderWidth = (confidence: number) => {
                return Math.max(2, Math.min(6, confidence * 6)); // 2-6px based on confidence
            };

            flowNodes.push({
                id: node.id,
                type: 'default',
                position: { x: xOffset, y: level * ySpacing },
                data: {
                    label: (
                        <div style={{ textAlign: 'center', padding: '8px' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                                [{node.id}]
                            </div>
                            <div style={{ fontSize: '12px', maxWidth: '200px' }}>
                                {node.content.slice(0, 80)}{node.content.length > 80 ? '...' : ''}
                            </div>
                            <div style={{ fontSize: '10px', marginTop: '4px', color: '#666' }}>
                                Confidence: {Math.round(node.confidence * 100)}%
                                {node.novelty !== undefined && ` | Novelty: ${Math.round(node.novelty * 100)}%`}
                            </div>
                        </div>
                    )
                },
                style: {
                    background: '#fff',
                    border: `${getNodeBorderWidth(node.confidence)}px solid ${getNodeColor(node.status)}`,
                    borderRadius: '8px',
                    padding: '0',
                    width: 'auto',
                    minWidth: '220px',
                },
            });

            // Create edges to children
            if (node.parentId) {
                const parent = tree.nodes.get(node.parentId);
                if (parent) {
                    flowEdges.push({
                        id: `${node.parentId}-${node.id}`,
                        source: node.parentId,
                        target: node.id,
                        type: 'smoothstep',
                        animated: node.status === 'discussing',
                        style: {
                            stroke: getNodeColor(node.status),
                            strokeWidth: Math.max(1, node.confidence * 3),
                        },
                        markerEnd: {
                            type: MarkerType.ArrowClosed,
                            color: getNodeColor(node.status),
                        },
                    });
                }
            }
        });

        return { nodes: flowNodes, edges: flowEdges };
    }, [tree]);

    const [flowNodes, , onNodesChange] = useNodesState(nodes);
    const [flowEdges, , onEdgesChange] = useEdgesState(edges);

    const handleNodeClick = useCallback(
        (_event: React.MouseEvent, node: Node) => {
            if (onNodeClick) {
                onNodeClick(node.id);
            }
        },
        [onNodeClick]
    );

    if (!tree || tree.nodes.size === 0) {
        return (
            <div className="flex items-center justify-center h-full bg-[#131314] text-[#9aa0a6] text-sm">
                <div className="text-center">
                    <div className="text-lg mb-2">🌳 No logic tree yet</div>
                    <div>Start a discussion to build a tree structure</div>
                </div>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: '100%', background: '#131314' }}>
            <ReactFlow
                nodes={flowNodes}
                edges={flowEdges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={handleNodeClick}
                fitView
                fitViewOptions={{ padding: 0.2 }}
            >
                <Background color="#1e1f20" gap={16} />
                <Controls style={{ background: '#1e1f20', border: '1px solid #2a2b2c' }} />
                <MiniMap
                    style={{ background: '#1e1f20', border: '1px solid #2a2b2c' }}
                    nodeColor={(node) => {
                        const borderColor = node.style?.border?.toString() || '';
                        const match = borderColor.match(/#[0-9a-f]{6}/i);
                        return match ? match[0] : '#9ca3af';
                    }}
                />
            </ReactFlow>
        </div>
    );
};
