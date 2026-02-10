import { FileText, Copy, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { Message } from '../hooks/useDiscussion';
import type { LogicTreeNode } from '../hooks/useDiscussion';

interface DocumentPanelProps {
    decidedContext: string;
    scratchpad: string;
    targetQuestion: string;
    dynamicHypothesis: string;
    currentTreeLayer: number;
    isUpdating: boolean;
    messages: Message[];
    logicTreeNodes: LogicTreeNode[];
}

export function DocumentPanel({
    decidedContext,
    scratchpad,
    targetQuestion,
    dynamicHypothesis,
    currentTreeLayer,
    isUpdating,
    messages,
    logicTreeNodes
}: DocumentPanelProps) {
    const [isCopied, setIsCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<'context' | 'tree'>('context');

    const handleCopy = async () => {
        try {
            const copyText = `${decidedContext}\n\n---\n\n${scratchpad}`;
            await navigator.clipboard.writeText(copyText);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const agentMessages = messages.filter(m => m.sender === 'agent' && m.agentName !== 'System' && m.agentName !== '🏛️ Orchestrator');

    return (
        <div className="w-[500px] bg-[#1E1F20] border-l border-[#3c4043] flex flex-col h-full transition-all duration-300">
            {/* Header */}
            <div className="p-4 border-b border-[#3c4043]">
                {/* Tab Switch */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-1 bg-[#131314] rounded-lg p-1">
                        <button
                            onClick={() => setActiveTab('context')}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${activeTab === 'context'
                                ? 'bg-[#8AB4F8] text-[#131314]'
                                : 'text-[#9AA0A6] hover:text-[#E8EAED]'
                                }`}
                        >
                            📋 Context
                        </button>
                        <button
                            onClick={() => setActiveTab('tree')}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${activeTab === 'tree'
                                ? 'bg-[#8AB4F8] text-[#131314]'
                                : 'text-[#9AA0A6] hover:text-[#E8EAED]'
                                }`}
                        >
                            🌲 Logic Tree
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        {isUpdating && (
                            <Loader2 size={14} className="text-[#8AB4F8] animate-spin" />
                        )}
                        <span className="text-[10px] text-[#9AA0A6]">
                            Layer {currentTreeLayer} | {agentMessages.length} msgs
                        </span>
                    </div>
                </div>

                {/* Title */}
                <div className="flex items-center gap-2">
                    <FileText size={18} className="text-[#8AB4F8]" />
                    <h3 className="text-sm font-semibold text-[#E8EAED]">
                        {activeTab === 'context' ? 'Discussion Context' : 'Logic Tree'}
                    </h3>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto text-[#E8EAED] scrollbar-thin scrollbar-thumb-[#3c4043] scrollbar-track-transparent">
                {activeTab === 'tree' ? (
                    // Logic Tree View
                    logicTreeNodes.length > 0 ? (
                        <div className="p-4 space-y-2">
                            {(() => {
                                // Build Tree Hierarchy Map
                                const nodeMap = new Map<string, LogicTreeNode & { children: LogicTreeNode[] }>();
                                logicTreeNodes.forEach(node => {
                                    nodeMap.set(node.id, { ...node, children: [] });
                                });

                                // Link parents
                                const roots: (LogicTreeNode & { children: LogicTreeNode[] })[] = [];
                                Array.from(nodeMap.values()).forEach(node => {
                                    if (node.parentId && nodeMap.has(node.parentId)) {
                                        nodeMap.get(node.parentId)!.children.push(node);
                                    } else {
                                        roots.push(node);
                                    }
                                });

                                // Build Linear Decision Layers
                                const decisionLayers: { parent: LogicTreeNode, children: LogicTreeNode[] }[] = [];

                                // Start with Root (Layer 0)
                                let currentParent = roots[0];

                                while (currentParent) {
                                    const children = nodeMap.get(currentParent.id)?.children || [];

                                    // Make sure we have children to show a decision layer (or at least the root topic)
                                    // If it's a leaf node that is selected, we might still want to show it as the final outcome?
                                    // User example shows: "1 Problem" -> Options. "2 Selected Option" -> Options.

                                    if (children.length > 0) {
                                        decisionLayers.push({
                                            parent: currentParent,
                                            children: children
                                        });
                                    } else if (decisionLayers.length === 0) {
                                        // Show root even if no children yet
                                        decisionLayers.push({
                                            parent: currentParent,
                                            children: []
                                        });
                                    }

                                    // Find next parent (the selected child)
                                    const selectedChild = children.find(c => c.status === 'selected');
                                    if (selectedChild) {
                                        currentParent = nodeMap.get(selectedChild.id)!;
                                    } else {
                                        break; // End of selected path
                                    }
                                }

                                // Render Layers
                                return decisionLayers.map((layer, index) => (
                                    <div key={layer.parent.id} className="mb-6 relative">
                                        {/* Connecting Line between layers */}
                                        {index < decisionLayers.length - 1 && (
                                            <div className="absolute left-6 top-full h-6 w-0.5 bg-[#3c4043] z-0"></div>
                                        )}

                                        {/* Layer Header (Topic) */}
                                        <div className="flex items-start gap-3 mb-3 z-10 relative">
                                            <div className="flex items-center justify-center min-w-[24px] h-[24px] rounded-full bg-[#8AB4F8] text-[#131314] text-xs font-bold font-mono">
                                                {index + 1}
                                            </div>
                                            <h4 className="text-sm font-bold text-[#E8EAED] leading-tight pt-1">
                                                {layer.parent.label}
                                            </h4>
                                        </div>

                                        {/* Options List */}
                                        <div className="ml-3 pl-4 border-l-2 border-[#3c4043] space-y-3">
                                            {layer.children.length > 0 ? (
                                                layer.children.map(child => (
                                                    <div
                                                        key={child.id}
                                                        className={`rounded-lg p-3 border transition-all ${child.status === 'selected'
                                                                ? 'bg-[#1E1F20] border-[#8AB4F8] shadow-md ring-1 ring-[#8AB4F8]/20'
                                                                : 'bg-[#131314] border-[#3c4043] opacity-60 hover:opacity-100'
                                                            }`}
                                                    >
                                                        <div className="flex items-start gap-2">
                                                            <div className={`text-[10px] font-mono mt-0.5 ${child.status === 'selected' ? 'text-[#8AB4F8]' : 'text-[#5F6368]'}`}>
                                                                {child.id}
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className={`text-xs ${child.status === 'selected' ? 'font-medium text-[#E8EAED]' : 'text-[#9AA0A6]'}`}>
                                                                    {child.label}
                                                                </div>

                                                                {/* Metrics - Show primarily for selected, or all if desired? User showed scores for selected. */}
                                                                {child.score && (
                                                                    <div className={`flex gap-3 mt-1.5 pt-1.5 border-t ${child.status === 'selected' ? 'border-white/10' : 'border-transparent hidden'}`}>
                                                                        <div className="flex flex-col">
                                                                            <span className="text-[9px] text-gray-500 uppercase tracking-wider">Impact</span>
                                                                            <span className="text-xs font-mono text-green-400 font-bold">{child.score.impact}</span>
                                                                        </div>
                                                                        <div className="flex flex-col">
                                                                            <span className="text-[9px] text-gray-500 uppercase tracking-wider">Feasibility</span>
                                                                            <span className="text-xs font-mono text-blue-400 font-bold">{child.score.feasibility}</span>
                                                                        </div>
                                                                        {child.score.reason && (
                                                                            <div className="flex-1 pl-2 border-l border-white/10">
                                                                                <span className="text-[9px] text-gray-400 line-clamp-2">{child.score.reason}</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-xs text-[#5F6368] italic pl-2">
                                                    Generating options...
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center text-[#9AA0A6]">
                            <FileText size={48} strokeWidth={1} className="mb-4 opacity-50" />
                            <p className="text-xs">議論が開始されると、<br />ロジックツリーが表示されます</p>
                        </div>
                    )
                ) : (
                    // Context View: Section A + Section B
                    <div className="flex flex-col h-full">
                        {/* Section A: Decided Context */}
                        <div className="p-4 border-b border-[#3c4043]">
                            <h4 className="text-xs font-bold text-[#8AB4F8] mb-3 flex items-center gap-1">
                                🟦 DECIDED CONTEXT
                            </h4>
                            {targetQuestion ? (
                                <div className="space-y-2">
                                    <div className="bg-[#131314] rounded-lg p-3 border border-[#3c4043]">
                                        <div className="text-[10px] text-[#9AA0A6] mb-1">📍 Layer {currentTreeLayer}</div>
                                        <div className="text-[11px] text-[#FFC107] font-semibold mb-2">
                                            ❓ {targetQuestion}
                                        </div>
                                        <div className="text-[11px] text-[#81C784]">
                                            🧪 {dynamicHypothesis}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-xs text-[#9AA0A6] italic">
                                    Orchestratorが問いを設定中...
                                </div>
                            )}
                        </div>

                        {/* Section B: Temporary Scratchpad */}
                        <div className="flex-1 p-4 overflow-y-auto">
                            <h4 className="text-xs font-bold text-[#FF9800] mb-3 flex items-center gap-1">
                                🟧 TEMPORARY SCRATCHPAD
                            </h4>
                            {scratchpad ? (
                                <div className="space-y-1">
                                    <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[#E8EAED]">
                                        {scratchpad}
                                    </pre>
                                </div>
                            ) : (
                                <div className="text-xs text-[#9AA0A6] italic">
                                    Agentのアイデアがここに表示されます
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-[#3c4043]">
                <button
                    onClick={handleCopy}
                    disabled={(!decidedContext && !scratchpad) || isUpdating}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${isCopied
                        ? 'bg-green-600 text-white'
                        : 'bg-[#8AB4F8] text-[#131314] hover:bg-[#A8C7FA] disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                >
                    <Copy size={14} />
                    {isCopied ? 'コピーしました！' : 'コンテキストをコピー'}
                </button>
            </div>
        </div>
    );
}
