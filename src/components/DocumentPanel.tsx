import { FileText, Copy, Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useState, useMemo } from 'react';
import type { Message } from '../hooks/useDiscussion';
import type { DiscussionTree } from '../types/treeNode';
import { TreeVisualizer } from './TreeVisualizer';

interface DocumentPanelProps {
    document: string; // Markdown形式のドキュメント
    isUpdating: boolean; // 更新中インジケーター
    messages: Message[]; // Week 5: DCS statistics calculation
    discussionTree: DiscussionTree | null; // Phase 4: Logic Tree
    treeMode: boolean; // Phase 4: Summary/Tree toggle
    onTreeModeChange: (mode: boolean) => void; // Phase 4: Mode change handler
}

export function DocumentPanel({ document, isUpdating, messages, discussionTree, treeMode, onTreeModeChange }: DocumentPanelProps) {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(document);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    // Week 5: Calculate DCS Statistics
    const dcsStats = useMemo(() => {
        const withDCS = messages.filter(m => m.dcsMetrics && m.sender === 'agent');

        if (withDCS.length === 0) {
            return null;
        }

        const avgNovelty = withDCS.reduce((sum, m) => sum + m.dcsMetrics!.novelty, 0) / withDCS.length;
        const avgOverall = withDCS.reduce((sum, m) => sum + m.dcsMetrics!.overall, 0) / withDCS.length;

        // Trend: compare last 3 with previous 3
        const recent = withDCS.slice(-3);
        const previous = withDCS.slice(-6, -3);

        let trend: 'rising' | 'stable' | 'falling' = 'stable';
        if (recent.length >= 2 && previous.length >= 2) {
            const recentAvg = recent.reduce((sum, m) => sum + m.dcsMetrics!.overall, 0) / recent.length;
            const prevAvg = previous.reduce((sum, m) => sum + m.dcsMetrics!.overall, 0) / previous.length;

            if (recentAvg > prevAvg + 0.1) trend = 'rising';
            if (recentAvg < prevAvg - 0.1) trend = 'falling';
        }

        // Convergence: check if last 3 are all below 0.5
        const isConverged = recent.length >= 3 && recent.every(m => m.dcsMetrics!.overall < 0.5);

        return { avgNovelty, avgOverall, trend, isConverged, totalMessages: withDCS.length };
    }, [messages]);

    return (
        <div className="w-[500px] bg-[#1E1F20] border-l border-[#3c4043] flex flex-col h-full transition-all duration-300">
            {/* Header */}
            <div className="p-4 border-b border-[#3c4043]">
                {/* Tab Switch */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-1 bg-[#131314] rounded-lg p-1">
                        <button
                            onClick={() => onTreeModeChange(false)}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${!treeMode
                                ? 'bg-[#8AB4F8] text-[#131314]'
                                : 'text-[#9AA0A6] hover:text-[#E8EAED]'
                                }`}
                        >
                            📝 サマリー
                        </button>
                        <button
                            onClick={() => onTreeModeChange(true)}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${treeMode
                                ? 'bg-[#8AB4F8] text-[#131314]'
                                : 'text-[#9AA0A6] hover:text-[#E8EAED]'
                                }`}
                        >
                            🌲 ツリー
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        {isUpdating && (
                            <Loader2 size={14} className="text-[#8AB4F8] animate-spin" />
                        )}
                    </div>
                </div>

                {/* Title */}
                <div className="flex items-center gap-2">
                    <FileText size={18} className="text-[#8AB4F8]" />
                    <h3 className="text-sm font-semibold text-[#E8EAED]">
                        {treeMode ? 'Logic Tree' : '議論サマリー'}
                    </h3>
                </div>
            </div>

            {/* Week 5: DCS Statistics Section */}
            {
                dcsStats && (
                    <div className="px-4 py-3 border-b border-[#3c4043] bg-[#131314]">
                        <h4 className="text-xs font-semibold text-[#8AB4F8] mb-2 flex items-center gap-1">
                            📊 議論品質メトリクス
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-[#1E1F20] rounded-lg p-2 border border-[#3c4043]">
                                <div className="text-[#9AA0A6] text-[10px] mb-0.5">平均新規性</div>
                                <div className="text-[#E8EAED] font-semibold">{dcsStats.avgNovelty.toFixed(2)}</div>
                            </div>
                            <div className="bg-[#1E1F20] rounded-lg p-2 border border-[#3c4043]">
                                <div className="text-[#9AA0A6] text-[10px] mb-0.5">平均DCS</div>
                                <div className="text-[#E8EAED] font-semibold">{dcsStats.avgOverall.toFixed(2)}</div>
                            </div>
                            <div className="bg-[#1E1F20] rounded-lg p-2 border border-[#3c4043]">
                                <div className="text-[#9AA0A6] text-[10px] mb-0.5">トレンド</div>
                                <div className="text-[#E8EAED] font-semibold flex items-center gap-1">
                                    {dcsStats.trend === 'rising' && <><TrendingUp size={12} className="text-green-400" /> 上昇</>}
                                    {dcsStats.trend === 'falling' && <><TrendingDown size={12} className="text-red-400" /> 下降</>}
                                    {dcsStats.trend === 'stable' && <><Minus size={12} className="text-yellow-400" /> 横ばい</>}
                                </div>
                            </div>
                            <div className="bg-[#1E1F20] rounded-lg p-2 border border-[#3c4043]">
                                <div className="text-[#9AA0A6] text-[10px] mb-0.5">収束状態</div>
                                <div className={`text-xs font-semibold ${dcsStats.isConverged ? 'text-green-400' : 'text-[#8AB4F8]'}`}>
                                    {dcsStats.isConverged ? '✅ 収束済み' : '🔄 継続中'}
                                </div>
                            </div>
                        </div>
                        <div className="text-[10px] text-[#9AA0A6] mt-2 text-center">
                            {dcsStats.totalMessages}件のメッセージを分析
                        </div>
                    </div>
                )
            }

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 text-[#E8EAED] scrollbar-thin scrollbar-thumb-[#3c4043] scrollbar-track-transparent">
                {treeMode ? (
                    // Tree View
                    discussionTree ? (
                        <TreeVisualizer tree={discussionTree} />
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center text-[#9AA0A6]">
                            <FileText size={48} strokeWidth={1} className="mb-4 opacity-50" />
                            <p className="text-xs">議論が開始されると、<br />ツリー構造が表示されます</p>
                        </div>
                    )
                ) : (
                    // Summary View
                    document ? (
                        <div className="prose prose-invert prose-sm max-w-none">
                            {/* Simple markdown rendering - enhanced for readability */}
                            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{document}</pre>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center text-[#9AA0A6]">
                            <FileText size={48} strokeWidth={1} className="mb-4 opacity-50" />
                            <p className="text-xs">議論が開始されると、<br />ここにサマリーが表示されます</p>
                        </div>
                    )
                )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-[#3c4043]">
                <button
                    onClick={handleCopy}
                    disabled={!document || isUpdating}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${isCopied
                        ? 'bg-green-600 text-white'
                        : 'bg-[#8AB4F8] text-[#131314] hover:bg-[#A8C7FA] disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                >
                    <Copy size={14} />
                    {isCopied ? 'コピーしました！' : 'サマリーをコピー'}
                </button>
            </div>
        </div >
    );
}
