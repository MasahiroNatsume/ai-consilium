import { Square, Trash2, Settings } from 'lucide-react';
import type { LLMModel } from '../services/llmService';
import type { Domain } from '../prompts/domainPrompts';

interface ControlPanelProps {
    isDiscussing: boolean;
    onStop: () => void;
    onClear: () => void;
    models: LLMModel[];
    selectedModelIds: string[];
    onToggleModel: (id: string) => void;
    isLoadingModels: boolean;
    modelError: string | null;
    selectedDomain: Domain;
    onDomainChange: (domain: Domain) => void;
    selectedLanguage: 'en' | 'ja';
    onLanguageChange: (language: 'en' | 'ja') => void;
    modelStatuses: Record<string, 'ok' | 'error' | 'loading'>;
    onCheckAvailability: () => void;
}

export const ControlPanel = ({
    isDiscussing,
    onStop,
    onClear,
    models,
    selectedModelIds,
    onToggleModel,
    isLoadingModels,
    modelError,
    selectedDomain,
    onDomainChange,
    selectedLanguage,
    onLanguageChange,
    modelStatuses,
    onCheckAvailability
}: ControlPanelProps) => {
    const handleSelectAll = () => {
        models.forEach(model => {
            if (!selectedModelIds.includes(model.id)) {
                onToggleModel(model.id);
            }
        });
    };

    const handleDeselectAll = () => {
        selectedModelIds.forEach(id => {
            onToggleModel(id);
        });
    };

    return (
        <div style={{
            backgroundColor: 'var(--gemini-bg-secondary)',
            borderBottom: '1px solid var(--gemini-border)'
        }} className="backdrop-blur-sm shadow-lg">
            <div className="p-3 space-y-3">
                {/* Domain Selector */}
                <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-gray-400 min-w-[60px]">Domain:</label>
                    <select
                        value={selectedDomain}
                        onChange={(e) => onDomainChange(e.target.value as Domain)}
                        disabled={isDiscussing}
                        className="flex-1 bg-gray-900/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <option value="general">General Discussion</option>
                        <option value="climate_policy">Climate Policy</option>
                        <option value="medical_diagnosis">Medical Diagnosis</option>
                        <option value="business_strategy">Business Strategy</option>
                    </select>
                </div>

                {/* Language Selector */}
                <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-gray-400 min-w-[60px]">Language:</label>
                    <select
                        value={selectedLanguage}
                        onChange={(e) => onLanguageChange(e.target.value as 'en' | 'ja')}
                        disabled={isDiscussing}
                        className="flex-1 bg-gray-900/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <option value="en">English</option>
                        <option value="ja">日本語 (Japanese)</option>
                    </select>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <button
                        onClick={onStop}
                        disabled={!isDiscussing}
                        className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-red-600/20 to-red-500/20 hover:from-red-600/30 hover:to-red-500/30 text-red-400 disabled:opacity-30 disabled:cursor-not-allowed px-4 py-2.5 rounded-lg transition-all border border-red-500/20 font-medium text-sm"
                    >
                        <Square size={16} />
                        Stop Discussion
                    </button>
                    <button
                        onClick={onClear}
                        disabled={isDiscussing}
                        className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600/20 to-blue-500/20 hover:from-blue-600/30 hover:to-blue-500/30 text-blue-400 disabled:opacity-30 disabled:cursor-not-allowed px-4 py-2.5 rounded-lg transition-all border border-blue-500/20 font-medium text-sm"
                    >
                        <Trash2 size={16} />
                        Clear History
                    </button>
                </div>

                {/* Model Selection */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-cyan-400">
                            <Settings size={16} />
                            <span className="font-semibold text-xs uppercase tracking-wider">Select Models</span>
                        </div>
                        {/* Quick Selection Buttons */}
                        <div className="flex gap-1 items-center">
                            <button
                                onClick={onCheckAvailability}
                                disabled={isLoadingModels || models.length === 0}
                                className="px-2 py-1 text-[10px] bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded transition-colors border border-green-500/30 disabled:opacity-30 disabled:cursor-not-allowed mr-2"
                                title="Check Availability of all models"
                            >
                                Check Status
                            </button>
                            <button
                                onClick={handleSelectAll}
                                disabled={isLoadingModels || models.length === 0}
                                className="px-2 py-1 text-[10px] bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded transition-colors border border-cyan-500/30 disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Select All Models"
                            >
                                All
                            </button>
                            <button
                                onClick={handleDeselectAll}
                                disabled={isLoadingModels || selectedModelIds.length === 0}
                                className="px-2 py-1 text-[10px] bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded transition-colors border border-gray-500/30 disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Deselect All Models"
                            >
                                None
                            </button>
                        </div>
                    </div>

                    {/* Model List */}
                    {isLoadingModels ? (
                        <div className="text-xs text-gray-400 text-center py-2">Loading models...</div>
                    ) : modelError ? (
                        <div className="text-xs text-red-400 text-center py-2">{modelError}</div>
                    ) : models.length === 0 ? (
                        <div className="text-xs text-gray-400 text-center py-2">No models available</div>
                    ) : (
                        <div className="grid grid-cols-1 gap-1.5 max-h-32 overflow-y-auto custom-scrollbar">
                            {models.map(model => (
                                <label
                                    key={model.id}
                                    className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-all ${selectedModelIds.includes(model.id)
                                        ? 'bg-cyan-500/20 border border-cyan-500/40'
                                        : 'bg-gray-800/30 border border-gray-700/30 hover:bg-gray-700/40'
                                        } ${modelStatuses[model.id] === 'error' ? 'opacity-50' : ''}`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedModelIds.includes(model.id)}
                                        onChange={() => onToggleModel(model.id)}
                                        className="w-3 h-3 rounded accent-cyan-500"
                                    />
                                    <div className="flex-1 flex items-center justify-between overflow-hidden">
                                        <span className={`text-xs truncate ${modelStatuses[model.id] === 'error' ? 'text-red-400 line-through' : 'text-gray-200'}`}>
                                            {model.name}
                                        </span>
                                        {/* Status Indicator */}
                                        {modelStatuses[model.id] === 'loading' && (
                                            <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse ml-2" title="Checking..." />
                                        )}
                                        {modelStatuses[model.id] === 'ok' && (
                                            <div className="w-2 h-2 rounded-full bg-green-400 ml-2" title="Available" />
                                        )}
                                        {modelStatuses[model.id] === 'error' && (
                                            <div className="w-2 h-2 rounded-full bg-red-400 ml-2" title="Unavailable / Rate Limited" />
                                        )}
                                    </div>
                                </label>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
