import { useRef, useEffect, useState } from 'react';
import { AgentMessage } from './components/AgentMessage';
import { UserMessage } from './components/UserMessage';
import { ChatInput } from './components/ChatInput';
import { ControlPanel } from './components/ControlPanel';
import { DocumentPanel } from './components/DocumentPanel';
import { Bot, MessageSquare, AlertCircle, Settings, Check, XCircle, Minimize2, Maximize2, X, ArrowDown, FileText } from 'lucide-react';
import { useDiscussion } from './hooks/useDiscussion';
import { LLMService, type LLMModel } from './services/llmService';
import './index.css';
// Force reload due to previous syntax error in orchestratorPrompt.ts

// Declare electron API types
declare global {
  interface Window {
    electronAPI?: {
      minimizeWindow: () => void;
      maximizeWindow: () => void;
      closeWindow: () => void;
    };
  }
}

function App() {
  const {
    messages, isDiscussing, error, startDiscussion, stopDiscussion, clearHistory,
    failedModels, selectedDomain, setSelectedDomain, selectedLanguage, setSelectedLanguage,
    // New context variables
    targetQuestion,
    dynamicHypothesis,
    decidedContext,
    scratchpad,
    isDocumentUpdating,
    showDocumentPanel,
    setShowDocumentPanel,
    logicTreeNodes,
    currentTreeLayer,
  } = useDiscussion();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [models, setModels] = useState<LLMModel[]>([]);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);

  // Resizable footer state
  const [footerHeight, setFooterHeight] = useState(300); // Default height
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef(0);
  const dragStartHeight = useRef(0);

  const MIN_HEIGHT = 100;
  const MAX_HEIGHT = 500;
  const COLLAPSED_HEIGHT = 60;

  // Fetch models on mount
  useEffect(() => {
    const fetchModels = async () => {
      setIsLoadingModels(true);
      try {
        const availableModels = await LLMService.getModels();
        setModels(availableModels);

        // Select one model by default if none selected
        if (availableModels.length > 0) {
          // Default to a diverse set if possible, or just the first one
          const defaultModel = availableModels.find(m => m.provider === 'ollama') || availableModels[0];
          setSelectedModelIds([defaultModel.id]);
        }
      } catch (e) {
        console.error("Failed to fetch models:", e);
        setModelError("Failed to fetch models.");
      } finally {
        setIsLoadingModels(false);
      }
    };

    fetchModels();
  }, []);

  useEffect(() => {
    // Initial scroll
    messagesEndRef.current?.scrollIntoView();
  }, []);

  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const scrollViewportRef = useRef<HTMLDivElement>(null);

  const handleSendMessage = (text: string, _files?: File[]) => {
    // TODO: Handle file attachments in future implementation
    startDiscussion(text, selectedModelIds);
    setShouldAutoScroll(true); // Force scroll on user message
  };

  const [modelStatuses, setModelStatuses] = useState<Record<string, 'ok' | 'error' | 'loading'>>({});

  const toggleModel = (id: string) => {
    setSelectedModelIds(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const handleCheckAvailability = async () => {
    // Check all models (or just selected? Let's check all to help user filter)
    const newStatuses: Record<string, 'loading'> = {};
    models.forEach(m => newStatuses[m.id] = 'loading');
    setModelStatuses(prev => ({ ...prev, ...newStatuses }));

    // Run checks in parallel but maybe batched? For now, simple parallel with limit?
    // Browser might limit connections. Let's just map all.
    await Promise.all(models.map(async (model) => {
      const isOk = await LLMService.checkModelStatus(model.id);
      setModelStatuses(prev => ({
        ...prev,
        [model.id]: isOk ? 'ok' : 'error'
      }));
    }));
  };

  const handleScroll = () => {
    if (scrollViewportRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollViewportRef.current;
      // Check if user is near bottom (e.g. within 100px)
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShouldAutoScroll(isNearBottom);
      setShowScrollButton(!isNearBottom); // Show button when NOT near bottom
    }
  };

  useEffect(() => {
    if (shouldAutoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, shouldAutoScroll]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShouldAutoScroll(true);
  };

  // Resize handler functions
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartY.current = e.clientY;
    dragStartHeight.current = isCollapsed ? COLLAPSED_HEIGHT : footerHeight;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const deltaY = dragStartY.current - e.clientY;
      const newHeight = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, dragStartHeight.current + deltaY));
      setFooterHeight(newHeight);
      setIsCollapsed(false);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const currentHeight = isCollapsed ? COLLAPSED_HEIGHT : footerHeight;

  return (
    <div className="h-screen w-screen bg-[#131314] text-[#E3E3E3] flex flex-col overflow-hidden border border-[#3c4043] rounded-xl shadow-2xl font-sans">
      {/* Draggable Header */}
      <div className="h-10 bg-[#1E1F20] flex items-center justify-between px-4 draggable border-b border-[#3c4043] cursor-move z-50">
        <div className="flex items-center gap-2 text-[#8AB4F8]">
          <Bot size={18} />
          <span className="font-bold text-sm tracking-wide">AI-Consilium</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-[10px] uppercase tracking-wider text-gray-500 font-mono">
            {isDiscussing ? 'Active' : 'Idle'}
          </div>

          {/* Document Panel Toggle */}
          <button
            onClick={() => setShowDocumentPanel(!showDocumentPanel)}
            className={`p-1.5 rounded transition-colors ${showDocumentPanel
              ? 'bg-[#8AB4F8] text-[#131314]'
              : 'hover:bg-[#3c4043] text-[#9AA0A6]'
              }`}
            title={showDocumentPanel ? 'サマリーを非表示' : 'サマリーを表示'}
          >
            <FileText size={14} />
          </button>

          {/* Window Controls */}
          <div className="flex items-center gap-1 ml-2">
            <button
              onClick={() => window.electronAPI?.minimizeWindow()}
              className="p-1 hover:bg-white/10 rounded transition-colors"
              title="Minimize"
            >
              <Minimize2 size={14} />
            </button>
            <button
              onClick={() => window.electronAPI?.maximizeWindow()}
              className="p-1 hover:bg-white/10 rounded transition-colors"
              title="Maximize/Restore"
            >
              <Maximize2 size={14} />
            </button>
            <button
              onClick={() => window.electronAPI?.closeWindow()}
              className="p-1 hover:bg-red-500/50 rounded transition-colors"
              title="Close"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content: Dual-Pane Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Pane: Main Chat Area (60-70%) */}
        <div
          className="flex-1 flex flex-col overflow-hidden border-r border-[#3c4043]"
          style={{ minWidth: '500px' }}
        >
          {/* Messages Area */}
          <div
            ref={scrollViewportRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto px-10 py-4 scrollbar-thin scrollbar-thumb-[#3c4043] scrollbar-track-transparent"
            style={{ height: `calc(100vh - 40px - ${currentHeight}px)` }}
          >
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#9aa0a6] space-y-6">
                <div className="flex flex-col items-center space-y-2">
                  <div className="p-4 rounded-full bg-[#1E1F20] mb-2">
                    <MessageSquare size={48} strokeWidth={1.5} className="text-[#8AB4F8]" />
                  </div>
                  <p className="text-base font-medium">Start a discussion by entering a topic below.</p>
                </div>

                {/* Multi-Model Selector in Empty State */}
                <div className="flex flex-col gap-2 bg-[#1E1F20] p-4 rounded-2xl border border-[#3c4043] w-72 max-h-60 overflow-y-auto shadow-lg">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-gray-400 mb-2">
                    <Settings size={12} />
                    <span>Select Agents ({selectedModelIds.length})</span>
                  </div>
                  {isLoadingModels ? (
                    <span className="text-xs">Loading models...</span>
                  ) : modelError ? (
                    <span className="text-xs text-red-400">{modelError}</span>
                  ) : (
                    <div className="space-y-1">
                      {models.filter(m => !failedModels.has(m.id)).map(model => (
                        <div
                          key={model.id}
                          onClick={() => toggleModel(model.id)}
                          className={`flex items-center justify-between p-2 rounded cursor-pointer text-xs transition-colors ${selectedModelIds.includes(model.id) ? 'bg-cyan-900/40 border border-cyan-500/30' : 'hover:bg-gray-700/50 border border-transparent'}`}
                        >
                          <span className={selectedModelIds.includes(model.id) ? 'text-cyan-200' : 'text-gray-300'}>{model.name}</span>
                          {selectedModelIds.includes(model.id) && <Check size={12} className="text-cyan-400" />}
                        </div>
                      ))}
                      {failedModels.size > 0 && (
                        <div className="pt-2 border-t border-white/5 mt-2">
                          <span className="text-[10px] text-red-500 font-semibold block mb-1">Blacklisted / Failed Models</span>
                          {Array.from(failedModels).map(id => (
                            <div key={id} className="flex items-center gap-2 text-[10px] text-red-400 opacity-70 px-2 py-1">
                              <XCircle size={10} />
                              <span>{id}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                msg.sender === 'user' ? (
                  <UserMessage key={msg.id} message={msg.content} />
                ) : (
                  <AgentMessage
                    key={msg.id}
                    agentName={msg.agentName || 'Consilium Agent'}
                    message={msg.content}
                    metaBlock={msg.metaBlock}
                    validationErrors={msg.validationErrors}
                    validationWarnings={msg.validationWarnings}
                    dcsMetrics={msg.dcsMetrics}
                    color={msg.agentName === 'System' ? 'text-green-400' :
                      msg.agentName === 'LogicBot' ? 'text-cyan-400' :
                        msg.agentName === 'CreativeBot' ? 'text-pink-400' :
                          'text-yellow-400'}
                  />
                )
              ))
            )}
            {error && (
              <div className="flex items-center gap-2 text-red-400 bg-red-900/20 p-2 rounded-lg text-xs justify-center mx-10">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input at bottom of left pane */}
          <ChatInput
            onSend={handleSendMessage}
            onStop={stopDiscussion}
            isProcessing={isDiscussing}
            selectedModel={selectedModelIds.length > 0 && models.length > 0
              ? (models.find(m => m.id === selectedModelIds[0])?.name || 'No model')
              : 'No model'}
            onModelChange={(modelId) => setSelectedModelIds([modelId])}
            disabled={selectedModelIds.length === 0}
          />
        </div>

        {/* Right Pane: Persistent Minutes/Logic Tree Sidebar (30-40%) */}
        <DocumentPanel
          decidedContext={decidedContext}
          scratchpad={scratchpad}
          targetQuestion={targetQuestion}
          dynamicHypothesis={dynamicHypothesis}
          currentTreeLayer={currentTreeLayer}
          isUpdating={isDocumentUpdating}
          messages={messages}
          logicTreeNodes={logicTreeNodes}
        />
      </div>

      {/* Resizable Footer / Control Panel Area */}
      <div
        className="bg-gray-950/40 backdrop-blur-md border-t border-white/5 flex flex-col"
        style={{ height: `${currentHeight}px` }}
      >
        {/* Resize Handle */}
        <div
          onMouseDown={handleMouseDown}
          className={`h-1 w-full cursor-ns-resize hover:bg-cyan-500/30 transition-colors relative group ${isDragging ? 'bg-cyan-500/50' : 'bg-transparent'
            }`}
        >
          {/* Collapse/Expand Button */}
          <button
            onClick={toggleCollapse}
            className="absolute right-2 -top-3 bg-gray-800/80 hover:bg-gray-700/80 text-gray-300 px-2 py-0.5 rounded text-xs transition-colors border border-gray-600/50"
            title={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {isCollapsed ? '▲' : '▼'}
          </button>
        </div>

        {/* Footer Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {!isCollapsed && (
            <>
              {/* Control Panel */}
              <ControlPanel
                isDiscussing={isDiscussing}
                onStop={stopDiscussion}
                onClear={clearHistory}
                models={models}
                selectedModelIds={selectedModelIds}
                onToggleModel={toggleModel}
                isLoadingModels={isLoadingModels}
                modelError={modelError}
                selectedDomain={selectedDomain}
                onDomainChange={setSelectedDomain}
                selectedLanguage={selectedLanguage}
                onLanguageChange={setSelectedLanguage}
                modelStatuses={modelStatuses}
                onCheckAvailability={handleCheckAvailability}
              />
            </>
          )}
        </div>

        {/* Scroll to Bottom Button */}
        {showScrollButton && messages.length > 0 && (
          <button
            onClick={scrollToBottom}
            className="fixed bottom-24 right-8 p-3 bg-[#8AB4F8] text-[#131314] rounded-full shadow-lg hover:bg-[#A8C7FA] transition-all hover:scale-110 z-10"
            title="最下部に移動"
          >
            <ArrowDown size={20} />
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
