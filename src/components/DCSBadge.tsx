import React from 'react';

interface DCSBadgeProps {
    novelty: number;
    overall: number;
}

export const DCSBadge: React.FC<DCSBadgeProps> = ({ novelty, overall }) => {
    const getColor = (score: number): string => {
        if (score >= 0.8) return '#4ade80'; // green-400
        if (score >= 0.6) return '#facc15'; // yellow-400
        return '#f87171'; // red-400
    };

    const getBackgroundColor = (score: number): string => {
        if (score >= 0.8) return 'rgba(74, 222, 128, 0.1)';
        if (score >= 0.6) return 'rgba(250, 204, 21, 0.1)';
        return 'rgba(248, 113, 113, 0.1)';
    };

    const getBorderColor = (score: number): string => {
        if (score >= 0.8) return 'rgba(74, 222, 128, 0.3)';
        if (score >= 0.6) return 'rgba(250, 204, 21, 0.3)';
        return 'rgba(248, 113, 113, 0.3)';
    };

    return (
        <div className="flex items-center gap-1.5">
            {/* Novelty Score */}
            <div
                className="px-2 py-0.5 rounded-full text-[10px] font-medium border"
                style={{
                    color: getColor(novelty),
                    backgroundColor: getBackgroundColor(novelty),
                    borderColor: getBorderColor(novelty)
                }}
            >
                新規性: {novelty.toFixed(2)}
            </div>

            {/* Overall DCS Score */}
            <div
                className="px-2 py-0.5 rounded-full text-[10px] font-medium border"
                style={{
                    color: getColor(overall),
                    backgroundColor: getBackgroundColor(overall),
                    borderColor: getBorderColor(overall)
                }}
            >
                DCS: {overall.toFixed(2)}
            </div>
        </div>
    );
};
