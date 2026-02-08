import React from 'react';
import { AlertCircle } from 'lucide-react';

interface RejectionNoticeProps {
    reason: string;
    modelName: string;
}

export const RejectionNotice: React.FC<RejectionNoticeProps> = ({ reason, modelName }) => {
    return (
        <div className="bg-yellow-500/10 border-l-4 border-yellow-500 rounded-lg p-3 mb-3 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-start gap-2">
                <AlertCircle size={18} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                    <div className="text-sm font-semibold text-yellow-300 mb-1">
                        {modelName} の応答が却下されました
                    </div>
                    <div className="text-xs text-yellow-200/80 mb-2">
                        理由: {reason}
                    </div>
                    <div className="text-[11px] text-yellow-300/60 italic">
                        次のモデルに移行します...
                    </div>
                </div>
            </div>
        </div>
    );
};
