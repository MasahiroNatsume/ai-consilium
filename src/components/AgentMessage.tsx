import { Bot, AlertCircle, CheckCircle, ChevronDown, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { useState } from 'react';
import type { MetaBlock } from '../types/metaBlock';
import type { DCSMetrics } from '../types/dcsMetrics';
import { DCSBadge } from './DCSBadge';
import { RejectionNotice } from './RejectionNotice';

interface AgentMessageProps {
    agentName: string;
    message: string;
    color?: string; // Tailwind color class for the agent (e.g., 'text-cyan-400')
    metaBlock?: Partial<MetaBlock>;
    validationErrors?: string[];
    validationWarnings?: string[];
    dcsMetrics?: DCSMetrics; // Week 5: DCS score display
    isRejection?: boolean; // Week 5: Rejection notice flag
    rejectionReason?: string; // Week 5: Rejection reason text
}


export function AgentMessage({
    agentName,
    message,
    color = 'text-cyan-400',
    metaBlock,
    validationErrors,
    validationWarnings,
    dcsMetrics,
    isRejection = false,
    rejectionReason
}: AgentMessageProps) {
    const [showMetaBlock, setShowMetaBlock] = useState(false);

    // Week 5: Handle rejection notices
    if (isRejection && rejectionReason) {
        return <RejectionNotice reason={rejectionReason} modelName={agentName} />;
    }

    const hasMetaBlock = metaBlock?.metaBlock?.premise && metaBlock?.metaBlock?.inference;
    const hasValidation = validationErrors || validationWarnings;
    const isValid = validationErrors?.length === 0 || !validationErrors;

    return (
        <div className="flex gap-3 p-4 bg-[#1E1F20] rounded-2xl mb-3 border border-transparent hover:border-[#3c4043] transition-colors shadow-sm animate-in fade-in slide-in-from-bottom-2">
            <div className={clsx("mt-1 p-1.5 rounded-full bg-[#303134]", color.replace('text-', 'bg-').replace('400', '500/20'))}>
                <Bot size={20} className={color} />
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                    <div className={clsx("text-xs font-bold opacity-80", color)}>
                        {agentName}
                    </div>

                    {/* Meta-Block Status Badges */}
                    <div className="flex items-center gap-2">
                        {/* Week 5: DCS Badge - Shows Week 3-4 validation scores */}
                        {dcsMetrics && (
                            <DCSBadge novelty={dcsMetrics.novelty} overall={dcsMetrics.overall} />
                        )}

                        {metaBlock?.confidence !== undefined && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                Confidence: {(metaBlock.confidence * 100).toFixed(0)}%
                            </span>
                        )}
                        {metaBlock?.novelty !== undefined && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                Novelty: {(metaBlock.novelty * 100).toFixed(0)}%
                            </span>
                        )}
                        {hasValidation && (
                            <div className="flex items-center gap-1">
                                {isValid ? (
                                    <CheckCircle size={14} className="text-green-400" />
                                ) : (
                                    <AlertCircle size={14} className="text-yellow-400" />
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="text-sm text-[#E3E3E3] whitespace-pre-wrap leading-relaxed">
                    {message}
                </div>

                {/* Meta-Block Expandable Section */}
                {hasMetaBlock && (
                    <div className="mt-3 border-t border-white/10 pt-2">
                        <button
                            onClick={() => setShowMetaBlock(!showMetaBlock)}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
                        >
                            {showMetaBlock ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <span>Meta-Block Structure</span>
                        </button>

                        {showMetaBlock && (
                            <div className="mt-2 space-y-2 text-xs">
                                {/* Premises */}
                                {metaBlock.metaBlock?.premise && metaBlock.metaBlock.premise.length > 0 && (
                                    <div>
                                        <div className="font-semibold text-cyan-300 mb-1">Premises:</div>
                                        <ul className="list-disc list-inside space-y-0.5 text-gray-300 ml-2">
                                            {metaBlock.metaBlock.premise.map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Inferences */}
                                {metaBlock.metaBlock?.inference && metaBlock.metaBlock.inference.length > 0 && (
                                    <div>
                                        <div className="font-semibold text-blue-300 mb-1">Inferences:</div>
                                        <ul className="list-disc list-inside space-y-0.5 text-gray-300 ml-2">
                                            {metaBlock.metaBlock.inference.map((inf, i) => (
                                                <li key={i}>{inf}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Conclusion */}
                                {metaBlock.metaBlock?.conclusion && (
                                    <div>
                                        <div className="font-semibold text-green-300 mb-1">Conclusion:</div>
                                        <div className="text-gray-300 ml-2">{metaBlock.metaBlock.conclusion}</div>
                                    </div>
                                )}

                                {/* Validation Warnings */}
                                {validationWarnings && validationWarnings.length > 0 && (
                                    <div className="mt-2 p-2 bg-yellow-500/10 border border-yellow-500/30 rounded">
                                        <div className="font-semibold text-yellow-300 mb-1 flex items-center gap-1">
                                            <AlertCircle size={12} />
                                            Warnings:
                                        </div>
                                        <ul className="list-disc list-inside space-y-0.5 text-yellow-200 text-[11px] ml-2">
                                            {validationWarnings.map((w, i) => (
                                                <li key={i}>{w}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Validation Errors */}
                                {validationErrors && validationErrors.length > 0 && (
                                    <div className="mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded">
                                        <div className="font-semibold text-red-300 mb-1 flex items-center gap-1">
                                            <AlertCircle size={12} />
                                            Errors:
                                        </div>
                                        <ul className="list-disc list-inside space-y-0.5 text-red-200 text-[11px] ml-2">
                                            {validationErrors.map((e, i) => (
                                                <li key={i}>{e}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
