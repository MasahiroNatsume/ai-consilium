import { useState, useEffect, useRef, useCallback } from 'react';
import { LLMService, type LLMMessage } from '../services/llmService';
import { type Domain } from '../prompts/domainPrompts';
import type { MetaBlock } from '../types/metaBlock';
import type { DCSMetrics } from '../types/dcsMetrics';
import { ORCHESTRATOR_DEFINE_PROMPT, ORCHESTRATOR_INTEGRATE_PROMPT } from '../prompts/orchestratorPrompt';

export interface Message {
    id: string;
    sender: 'user' | 'agent';
    agentName?: string;
    content: string;
    timestamp: number;
    metaBlock?: Partial<MetaBlock>;
    validationErrors?: string[];
    validationWarnings?: string[];
    dcsMetrics?: DCSMetrics;
    treeNodeId: string;
    treeOperation: 'create' | 'expand' | 'prune' | 'validate';
    nodeEvidence?: string;
    nodeConfidence: number;
}

// Logic Tree Node type
export interface LogicTreeNode {
    id: string;
    label: string;
    parentId?: string;
    children?: LogicTreeNode[];
    status?: 'selected' | 'discarded' | 'pending';
    score?: { impact: number; feasibility: number; reason?: string };
}

export const useDiscussion = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isDiscussing, setIsDiscussing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
    const [failedModels, setFailedModels] = useState<Set<string>>(new Set());
    const [selectedDomain, setSelectedDomain] = useState<Domain>('general');
    const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'ja'>('en');

    // === NEW: Variable-based Context Management ===
    const [userTopic, setUserTopic] = useState<string>(''); // Original user input
    const [contextSummary, setContextSummary] = useState<string>(''); // NEW: Shared context summary
    const [targetQuestion, setTargetQuestion] = useState<string>('');
    const [dynamicHypothesis, setDynamicHypothesis] = useState<string>('');
    const [peerIdeas, setPeerIdeas] = useState<string[]>([]);
    const [decidedContext, setDecidedContext] = useState<string>('');
    const [scratchpad, setScratchpad] = useState<string>('');
    const [logicTreeNodes, setLogicTreeNodes] = useState<LogicTreeNode[]>([]);
    const [currentTreeLayer, setCurrentTreeLayer] = useState<number>(0);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null); // Track selected node for hierarchy

    // Legacy compatibility
    const [isDocumentUpdating, setIsDocumentUpdating] = useState(false);
    const [showDocumentPanel, setShowDocumentPanel] = useState(true);

    const isProcessingRef = useRef(false);
    const shouldContinueRef = useRef(false);

    const addMessage = (msg: Message) => {
        setMessages((prev) => [...prev, msg]);
    };

    // === Helper: Update Decided Context for UI ===
    const updateDecidedContext = (question: string, hypothesis: string, summary: string, layer: number) => {
        setDecidedContext(
            `# [DECIDED CONTEXT]
📍 Layer: ${layer}
❓ Question: ${question}
📝 Context: ${summary || '(None)'}
🧪 Hypothesis: ${hypothesis}`
        );
    };

    // === Helper: Call Orchestrator with fallback ===
    const callOrchestrator = async (prompt: string, userContent: string): Promise<any> => {
        const ORCHESTRATOR_MODELS = [
            'google/gemini-2.0-flash-001',
            'gemini-2.0-flash',
            'gemini-1.5-flash',
        ];

        const orchMessages: LLMMessage[] = [
            { role: 'system', content: prompt },
            { role: 'user', content: userContent }
        ];

        for (const model of ORCHESTRATOR_MODELS) {
            try {
                console.log(`🏛️ Orchestrator: Trying ${model}...`);
                const response = await LLMService.chat(model, orchMessages, { max_tokens: 1000, temperature: 0.2 });

                // Parse JSON from response
                const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const jsonStr = jsonMatch[1] || jsonMatch[0];
                    const parsed = JSON.parse(jsonStr);
                    console.log(`✅ Orchestrator succeeded with ${model}`);
                    return parsed;
                }
                // If no JSON found, try the raw response as JSON
                return JSON.parse(response);
            } catch (e) {
                console.warn(`⚠️ Orchestrator failed with ${model}:`, e);
            }
        }

        // Fallback: return minimal structure
        console.error('❌ All Orchestrator models failed. Using fallback.');
        return {
            targetQuestion: userContent.substring(0, 100),
            hypothesis: 'Needs investigation',
            treeNode: { id: `${Date.now()}`, label: 'Fallback', children: [] },
            summary: 'Orchestrator unavailable'
        };
    };

    // === Helper: Parse Agent Response ===
    const parseAgentResponse = (response: string) => {
        const critiqueMatch = response.match(/CRITIQUE:\s*([\s\S]*?)(?=IDEAS:|UPDATED_HYPOTHESIS:|$)/i);
        const ideasMatch = response.match(/IDEAS:\s*([\s\S]*?)(?=UPDATED_HYPOTHESIS:|CRITIQUE:|$)/i);
        const hypothesisMatch = response.match(/UPDATED_HYPOTHESIS:\s*([\s\S]*?)(?=CRITIQUE:|IDEAS:|$)/i);

        return {
            critique: critiqueMatch?.[1]?.trim() || '',
            ideas: ideasMatch?.[1]?.trim() || response.substring(0, 200),
            updatedHypothesis: hypothesisMatch?.[1]?.trim() || ''
        };
    };

    // === Helper: Build Agent Prompt ===
    const buildAgentPrompt = (roleName: string, originalTopic: string, question: string, hypothesis: string, contextSummary: string): string => {
        return `You are ${roleName} (bottom-up ideation role).

[ORIGINAL USER TOPIC]
${originalTopic}

[CONTEXT / PREREQUISITES]
${contextSummary || '(None yet)'}

[CURRENT TARGET QUESTION]
${question}

[CURRENT HYPOTHESIS]
${hypothesis}

[YOUR TASK]
1. Consider the [ORIGINAL USER TOPIC] and [CONTEXT] to stay aligned.
2. CRITIQUE the current hypothesis (1 sentence)
3. BRAINSTORM 2-3 new ideas (bullet points)
4. UPDATE the hypothesis based on your critique (1 sentence)

[OUTPUT FORMAT]
CRITIQUE: ...
IDEAS:
- ...
- ...
UPDATED_HYPOTHESIS: ...

[CONSTRAINTS]
- Max 300 characters total
- Be specific and concrete`;
    };

    // ========================================================================
    // Start / Stop / Clear
    // ========================================================================

    const startDiscussion = (topic: string, models: string[]) => {
        if (!models || models.length === 0) {
            setError('Please select at least one model.');
            return;
        }

        // Reset all state
        // Reset all state
        setMessages([]);
        setError(null);
        setFailedModels(new Set());
        setUserTopic(topic); // Persist original topic
        setContextSummary('');
        setTargetQuestion('');
        setDynamicHypothesis('');
        setPeerIdeas([]);
        setDecidedContext('');
        setScratchpad('');
        setLogicTreeNodes([]);
        setCurrentTreeLayer(0);
        setSelectedNodeId(null);
        setSelectedModelIds(models);

        setIsDiscussing(true);
        shouldContinueRef.current = true;
        isProcessingRef.current = false;

        // Root Node (Layer 0) - ID "1" as requested
        // Truncate label for display if too long
        let rootLabel = topic.split('\n')[0];
        if (rootLabel.length > 40) rootLabel = rootLabel.substring(0, 40) + '...';

        const rootNode: LogicTreeNode = {
            id: '1',
            label: rootLabel,
            children: [],
            status: 'selected'
        };
        setLogicTreeNodes([rootNode]);
        setSelectedNodeId('1');

        addMessage({
            id: Date.now().toString(),
            sender: 'user',
            content: topic,
            timestamp: Date.now(),
            treeNodeId: '1',
            treeOperation: 'create',
            nodeConfidence: 1.0
        });
    };

    const stopDiscussion = async () => {
        if (!isDiscussing) return;

        shouldContinueRef.current = false;
        setIsDiscussing(false);

        // Generate summary from decided context
        const summaryContent = `Discussion concluded.\n\n${decidedContext}\n\nFinal Hypothesis: ${dynamicHypothesis}\n\nKey Ideas:\n${peerIdeas.slice(-5).map((idea, i) => `${i + 1}. ${idea}`).join('\n')}`;

        addMessage({
            id: Date.now().toString(),
            sender: 'agent',
            agentName: 'System',
            content: `CONCLUSION:\n${summaryContent}`,
            timestamp: Date.now(),
            treeNodeId: 'synthesis',
            treeOperation: 'validate',
            nodeConfidence: 0.9
        });
    };

    const clearHistory = () => {
        setMessages([]);
        setError(null);
        setIsDiscussing(false);
        setFailedModels(new Set());
        setUserTopic(''); // Reset original topic
        setContextSummary('');
        setTargetQuestion('');
        setDynamicHypothesis('');
        setPeerIdeas([]);
        setDecidedContext('');
        setScratchpad('');
        setLogicTreeNodes([]);
        setCurrentTreeLayer(0);
        setSelectedNodeId(null);
        shouldContinueRef.current = false;
    };

    // ========================================================================
    // Logic Tree Loop: Core Discussion Engine
    // ========================================================================

    const AVAILABLE_ROLES = [
        'Information & Analysis',
        'Critical Reasoning',
        'Creative & Holistic',
        'Strategic Planning',
        'Risk & Ethics',
        'Implementation Detail'
    ];

    const nextTurn = useCallback(async () => {
        if (!shouldContinueRef.current || isProcessingRef.current) return;
        isProcessingRef.current = true;

        const activeModels = selectedModelIds.length > 0
            ? selectedModelIds : ['google/gemini-2.0-flash-001'];

        try {
            // ================================================================
            // STEP 1: Orchestrator Defines Question (first turn only)
            // ================================================================
            let currentQuestion = targetQuestion;
            let currentHypothesis = dynamicHypothesis;
            let layer = currentTreeLayer;

            if (!currentQuestion) {
                const userTopic = messages.find(m => m.sender === 'user')?.content || '';

                addMessage({
                    id: `orch-define-${Date.now()}`,
                    sender: 'agent',
                    agentName: '🏛️ Orchestrator',
                    content: '問題を定義中...',
                    timestamp: Date.now(),
                    treeNodeId: 'orchestrator-define',
                    treeOperation: 'create',
                    nodeConfidence: 0.9
                });

                setIsDocumentUpdating(true);
                const defineResult = await callOrchestrator(
                    ORCHESTRATOR_DEFINE_PROMPT,
                    `ユーザーの議題: ${userTopic}`
                );

                currentQuestion = defineResult.targetQuestion || userTopic;
                currentHypothesis = defineResult.hypothesis || 'Needs investigation';
                const summary = defineResult.contextSummary || '';

                setTargetQuestion(currentQuestion);
                setDynamicHypothesis(currentHypothesis);
                setContextSummary(summary);
                setCurrentTreeLayer(layer);
                updateDecidedContext(currentQuestion, currentHypothesis, summary, layer);

                if (defineResult.treeNode) {
                    setLogicTreeNodes(prev => {
                        const index = prev.findIndex(n => n.id === defineResult.treeNode.id);
                        if (index !== -1) {
                            // Update existing node (e.g., replace placeholder root with defined problem)
                            const newNodes = [...prev];
                            newNodes[index] = { ...newNodes[index], ...defineResult.treeNode };
                            return newNodes;
                        }
                        return [...prev, defineResult.treeNode];
                    });
                }

                // Update the "defining" message with actual content
                setMessages(prev => prev.map(m =>
                    m.id === `orch-define-${Date.now()}`
                        ? { ...m, content: `📌 問い: ${currentQuestion}\n🧪 仮説: ${currentHypothesis}` }
                        : m
                ));

                addMessage({
                    id: Date.now().toString(),
                    sender: 'agent',
                    agentName: '🏛️ Orchestrator',
                    content: `📌 問い: ${currentQuestion}\n📝 前提: ${summary}\n🧪 仮説: ${currentHypothesis}`,
                    timestamp: Date.now(),
                    treeNodeId: 'orchestrator-define',
                    treeOperation: 'create',
                    nodeConfidence: 0.9
                });
                setIsDocumentUpdating(false);
            }

            // ================================================================
            // STEP 2: Agents Take Turns (Sequential, Bottom-Up)
            // ================================================================
            const roundIdeas: string[] = [];

            for (let i = 0; i < activeModels.length; i++) {
                const modelId = activeModels[i];
                if (!shouldContinueRef.current) break;
                if (failedModels.has(modelId)) {
                    console.log(`Skipping failed model: ${modelId}`);
                    continue;
                }

                const roleName = AVAILABLE_ROLES[i % AVAILABLE_ROLES.length];
                const displayName = `${modelId.split('/').pop()?.split(':')[0] || modelId} (${roleName})`;

                // Loading indicator
                const loadingId = `loading-${modelId}-${Date.now()}`;
                addMessage({
                    id: loadingId,
                    sender: 'agent',
                    agentName: displayName,
                    content: '💭 Thinking...',
                    timestamp: Date.now(),
                    treeNodeId: 'thinking',
                    treeOperation: 'create',
                    nodeConfidence: 0
                });

                // Build agent prompt with current variables
                const prompt = buildAgentPrompt(
                    roleName,
                    userTopic || currentQuestion, // Pass original topic
                    currentQuestion,
                    currentHypothesis,
                    contextSummary // Use fixed context summary instead of peer ideas
                );

                try {
                    const response = await LLMService.chat(modelId, [
                        { role: 'system', content: prompt }
                    ], { max_tokens: 300, temperature: 0.7 });

                    // Parse agent response
                    const parsed = parseAgentResponse(response);

                    // Update hypothesis chain (each agent builds on the previous)
                    if (parsed.updatedHypothesis) {
                        currentHypothesis = parsed.updatedHypothesis;
                        setDynamicHypothesis(currentHypothesis);
                    }

                    // Accumulate ideas
                    const ideaSummary = parsed.ideas || response.substring(0, 150);
                    roundIdeas.push(ideaSummary);

                    // Update scratchpad for UI
                    setScratchpad(prev =>
                        prev + `\n\n**🤖 ${displayName}:**\n${response.substring(0, 300)}`
                    );

                    // Update decided context with latest hypothesis
                    updateDecidedContext(currentQuestion, currentHypothesis, contextSummary, layer);

                    // Remove loading, add real message
                    setMessages(prev => prev.filter(m => m.id !== loadingId));
                    addMessage({
                        id: Date.now().toString(),
                        sender: 'agent',
                        agentName: displayName,
                        content: response,
                        timestamp: Date.now(),
                        treeNodeId: `node-${Date.now()}`,
                        treeOperation: 'expand',
                        nodeConfidence: 0.7
                    });

                } catch (agentError) {
                    console.warn(`⚠️ Agent ${displayName} failed. Removing from rotation.`, agentError);
                    setMessages(prev => prev.filter(m => m.id !== loadingId));
                    addMessage({
                        id: Date.now().toString(),
                        sender: 'agent',
                        agentName: 'System',
                        content: `⚠️ ${displayName} failed and has been removed.`,
                        timestamp: Date.now(),
                        treeNodeId: 'error',
                        treeOperation: 'validate',
                        nodeConfidence: 0
                    });
                    setFailedModels(prev => new Set(prev).add(modelId));
                    continue;
                }
            }

            // ================================================================
            // STEP 3: Orchestrator Integrates & Sets Next Question
            // ================================================================
            if (!shouldContinueRef.current) {
                isProcessingRef.current = false;
                return;
            }

            setIsDocumentUpdating(true);

            const integrationInput = JSON.stringify({
                originalTopic: userTopic, // Pass to Orchestrator
                currentQuestion: currentQuestion,
                currentHypothesis: currentHypothesis,
                agentIdeas: roundIdeas.map((idea, i) => `Agent ${i + 1}: ${idea}`).join('\n')
            });

            const orchResult = await callOrchestrator(
                ORCHESTRATOR_INTEGRATE_PROMPT,
                integrationInput
            );

            // Update state for next round
            const nextQuestion = orchResult.targetQuestion || currentQuestion;
            const nextHypothesis = orchResult.hypothesis || currentHypothesis;
            const nextContextSummary = orchResult.contextSummary || contextSummary;
            const nextLayer = layer + 1;

            setTargetQuestion(nextQuestion);
            setDynamicHypothesis(nextHypothesis);
            setContextSummary(nextContextSummary);
            setPeerIdeas(prev => [...prev, ...roundIdeas]); // Keep history of all ideas (for display/logging if needed)
            setScratchpad(''); // Wipe scratchpad for next round
            setCurrentTreeLayer(nextLayer);
            updateDecidedContext(nextQuestion, nextHypothesis, nextContextSummary, nextLayer);

            // === NEW: Selection Logic ===
            // 1. Add all decomposed options to the tree
            if (orchResult.options && Array.isArray(orchResult.options)) {
                // Generate IDs in Layer-Index format (e.g. "1-0", "2-1")
                // Parent is the selected node from the previous layer
                const newNodes: LogicTreeNode[] = orchResult.options.map((opt: any, index: number) => ({
                    id: `${nextLayer}-${index}`,
                    label: opt.label,
                    parentId: selectedNodeId || '1', // Default to root if null (shouldn't happen after startDiscussion)
                    children: [],
                    status: index === orchResult.selectedOptionIndex ? 'selected' : 'discarded',
                    score: {
                        impact: opt.impact,
                        feasibility: opt.feasibility,
                        reason: opt.reason
                    }
                }));
                setLogicTreeNodes(prev => {
                    const existingIds = new Set(prev.map(n => n.id));
                    const uniqueNewNodes = newNodes.filter(n => !existingIds.has(n.id));
                    return [...prev, ...uniqueNewNodes];
                });

                // Update selected node for next round
                const winnerNode = newNodes[orchResult.selectedOptionIndex];
                if (winnerNode) {
                    setSelectedNodeId(winnerNode.id);
                }
            } else if (orchResult.treeNode) {
                // Fallback for old format or if options missing
                setLogicTreeNodes(prev => {
                    if (prev.some(n => n.id === orchResult.treeNode.id)) return prev;
                    return [...prev, orchResult.treeNode];
                });
            }

            // Show orchestrator integration message
            const orchSummary = orchResult.summary || `Layer ${nextLayer}: ${nextQuestion}`;
            addMessage({
                id: Date.now().toString(),
                sender: 'agent',
                agentName: '🏛️ Orchestrator',
                content: `📋 **Selection Logic Executed**\nSelected: ${orchResult.options?.[orchResult.selectedOptionIndex]?.label || 'Unknown'}\nTarget: ${nextQuestion}\nSummary: ${orchSummary}`,
                timestamp: Date.now(),
                treeNodeId: `orch-${nextLayer}`,
                treeOperation: 'create',
                nodeConfidence: 0.9
            });

            setIsDocumentUpdating(false);

        } catch (e) {
            console.error('Global error in Logic Tree Loop:', e);
            setIsDocumentUpdating(false);
        }

        isProcessingRef.current = false;
    }, [messages, targetQuestion, dynamicHypothesis, peerIdeas, currentTreeLayer]);

    // Effect to trigger next turn
    useEffect(() => {
        let timeoutId: ReturnType<typeof setTimeout>;
        if (isDiscussing && !isProcessingRef.current) {
            timeoutId = setTimeout(() => {
                nextTurn();
            }, 2000);
        }
        return () => clearTimeout(timeoutId);
    }, [isDiscussing, nextTurn]);

    return {
        messages,
        isDiscussing,
        error,
        startDiscussion,
        stopDiscussion,
        clearHistory,
        failedModels,
        selectedDomain,
        setSelectedDomain,
        selectedLanguage,
        setSelectedLanguage,
        // New context variables
        targetQuestion,
        dynamicHypothesis,
        contextSummary,
        decidedContext,
        scratchpad,
        isDocumentUpdating,
        showDocumentPanel,
        setShowDocumentPanel,
        logicTreeNodes,
        currentTreeLayer,
    };
};
