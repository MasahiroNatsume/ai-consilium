import { useState, useEffect, useRef, useCallback } from 'react';
import { LLMService, type LLMMessage } from '../services/llmService';
import { getSystemPrompt, type Domain, type Role } from '../prompts/domainPrompts';
import type { MetaBlock } from '../types/metaBlock';
import { MetaBlockParser } from '../services/verification/MetaBlockParser';
import { L1Validator } from '../services/verification/L1Validator';
import { DCSCalculator } from '../services/dcsCalculator';
import type { DCSMetrics } from '../types/dcsMetrics';
import { DEFAULT_DCS_THRESHOLDS } from '../types/dcsMetrics';
import type { DiscussionTree } from '../types/treeNode';
import { buildTreeFromMessages } from '../services/tree/TreeBuilder';
import { SimilarityChecker } from '../services/dcs/SimilarityChecker';

export interface Message {
    id: string;
    sender: 'user' | 'agent';
    agentName?: string;
    content: string;
    timestamp: number;
    metaBlock?: Partial<MetaBlock>; // Structured Meta-Block data (if parsed)
    validationErrors?: string[]; // L1 validation errors
    validationWarnings?: string[]; // L1 validation warnings

    // DCS Metrics (Week 3 - Master Prompt Integration)
    dcsMetrics?: DCSMetrics;

    // Logic Tree Integration (Phase A - Week 3: Made required for DCS validation)
    treeNodeId: string;           // Links this message to a specific tree node (e.g., "1.2.3") - NOW REQUIRED
    treeOperation: 'create' | 'expand' | 'prune' | 'validate'; // What this message does to the tree - NOW REQUIRED
    nodeEvidence?: string;        // Evidence supporting this tree node
    nodeConfidence: number;       // Confidence level for this node (0-1)
}

// Role Definitions (now using domain-specific prompts)
type AgentRole = Role; // 'thesis' | 'antithesis' | 'synthesis'

// Week 4: Constraint System Constants
const TIMEOUT_MS = 10000; // 10 seconds
const FALLBACK_MODEL = 'deepseek/deepseek-chat:cloud'; // Fast lightweight model
const CONVERGENCE_THRESHOLD = 0.5;
const CONVERGENCE_COUNT = 3;

export const useDiscussion = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isDiscussing, setIsDiscussing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
    const [failedModels, setFailedModels] = useState<Set<string>>(new Set());
    const [selectedDomain, setSelectedDomain] = useState<Domain>('general');
    const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'ja'>('en');

    // Role mapping: modelId -> Role
    const [roleAssignments, setRoleAssignments] = useState<Record<string, AgentRole>>({});


    const isProcessingRef = useRef(false);
    const shouldContinueRef = useRef(false);

    // Live Document State (for real-time documenter summary)
    const [liveDocument, setLiveDocument] = useState<string>('');
    const [isDocumentUpdating, setIsDocumentUpdating] = useState(false);
    const [showDocumentPanel, setShowDocumentPanel] = useState(true);

    // Week 4: DCS Convergence Detection
    const [dcsHistory, setDcsHistory] = useState<number[]>([]);

    // Initial Agents (Legacy display names, now purely visual placeholders if we rotate models)
    // Actually, we should just use "Agent 1", "Agent 2" or map models to agents?
    // User wants "Agent Name" to potentially reflect role?
    // Let's keep generic names but append Role in UI.

    const addMessage = (msg: Message) => {
        setMessages((prev) => [...prev, msg]);
        // Trigger document update for agent messages (async, non-blocking)
        if (msg.sender === 'agent') {
            updateLiveDocument(msg).catch(err => console.warn('Document update error:', err));
        }
    };

    // ========================================================================
    // Week 3: DCS Validation Function
    // ========================================================================
    const validateAndScoreResponse = useCallback(async (
        response: string,
        metaBlock: MetaBlock,
        recentMessages: Message[],
        senderModel: string
    ): Promise<{ valid: boolean; message?: Message; reason?: string }> => {

        // L1 Validation
        const validator = new L1Validator();
        const l1Result = validator.validate(metaBlock);
        if (!l1Result.valid) {
            return { valid: false, reason: `Meta-Block検証失敗: ${l1Result.errors.join(', ')}` };
        }

        // Tree Node ID Validation (optional for now, since prompts don't enforce it yet)
        const nodeIdMatch = response.match(/\[Node: ([\d.]+)\]/);
        const treeNodeId = nodeIdMatch ? nodeIdMatch[1] : 'auto-generated';

        // DCS Calculation
        const tempMessage: Message = {
            id: Date.now().toString(),
            sender: 'agent',
            agentName: senderModel,
            content: response,
            timestamp: Date.now(),
            metaBlock,
            treeNodeId,
            treeOperation: 'create',
            nodeConfidence: metaBlock.confidence || 0.5
        };

        const dcs = DCSCalculator.calculate(tempMessage, recentMessages.slice(-10), []);

        // DCS Threshold Checks
        if (dcs.novelty < DEFAULT_DCS_THRESHOLDS.novelty) {
            return {
                valid: false,
                reason: `新規性不足（${dcs.novelty.toFixed(2)} < ${DEFAULT_DCS_THRESHOLDS.novelty}）`
            };
        }

        if (dcs.overall < DEFAULT_DCS_THRESHOLDS.overall) {
            return {
                valid: false,
                reason: `DCS総合スコア不足（${dcs.overall.toFixed(2)} < ${DEFAULT_DCS_THRESHOLDS.overall}）`
            };
        }

        // Success
        tempMessage.dcsMetrics = dcs;
        return { valid: true, message: tempMessage };
    }, []);

    // ========================================================================
    // Week 4: Timeout Management
    // ========================================================================
    const chatWithTimeout = useCallback(async (
        modelId: string,
        apiMessages: LLMMessage[],
        options: any
    ): Promise<string> => {

        const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('TIMEOUT')), TIMEOUT_MS);
        });

        const chatPromise = LLMService.chat(modelId, apiMessages, options);

        try {
            return await Promise.race([chatPromise, timeoutPromise]);
        } catch (error: any) {
            if (error?.message === 'TIMEOUT') {
                console.warn(`⏱️ Model ${modelId} timed out. Falling back to ${FALLBACK_MODEL}`);

                // Fallback to fast model
                return await LLMService.chat(FALLBACK_MODEL, apiMessages, { max_tokens: 200 });
            }
            throw error;
        }
    }, []);

    // ========================================================================
    // Week 4: Convergence Detection
    // ========================================================================
    const checkConvergence = useCallback((newDcs: number): boolean => {
        const updated = [...dcsHistory, newDcs].slice(-CONVERGENCE_COUNT);
        setDcsHistory(updated);

        if (updated.length < CONVERGENCE_COUNT) return false;

        // All recent turns below threshold → converged
        const converged = updated.every(dcs => dcs < CONVERGENCE_THRESHOLD);

        if (converged) {
            console.log('🎯 Discussion converged. Low novelty detected for 3 consecutive turns.');
        }

        return converged;
    }, [dcsHistory]);

    const assignRoles = (models: string[]): Record<string, AgentRole> => {
        const assignments: Record<string, AgentRole> = {};
        const count = models.length;

        if (count === 0) return {};

        const roles: AgentRole[] = ['thesis', 'antithesis', 'synthesis'];
        models.forEach((modelId, index) => {
            assignments[modelId] = roles[index % roles.length];
        });
        return assignments;
    };

    const startDiscussion = (topic: string, models: string[]) => {
        if (!models || models.length === 0) {
            setError('Please select at least one model.');
            return;
        }

        // Reset state
        setMessages([]);
        setError(null);
        setFailedModels(new Set());

        // Filter out any known bad models (though usually clean start)
        const validModels = models;
        setSelectedModelIds(validModels);

        // Assign Roles
        const newRoles = assignRoles(validModels);
        setRoleAssignments(newRoles);

        setIsDiscussing(true);
        shouldContinueRef.current = true;
        isProcessingRef.current = false;

        addMessage({
            id: Date.now().toString(),
            sender: 'user',
            content: topic,
            timestamp: Date.now(),
            treeNodeId: 'user-input',
            treeOperation: 'create',
            nodeConfidence: 1.0
        });
    };

    // Update Live Document with Documenter AI
    const updateLiveDocument = useCallback(async (newMessage: Message) => {
        // Only update for agent messages, not user messages
        if (newMessage.sender !== 'agent') return;

        setIsDocumentUpdating(true);

        try {
            // Import documenter prompt
            const DOCUMENTER_PROMPT = await import('../prompts/documenterPrompt').then(m => m.default);

            // Build context from all agent messages (using conclusions from meta-blocks)
            const context = messages
                .filter(m => m.sender === 'agent')
                .map(m => `${m.agentName}: ${m.metaBlock?.metaBlock?.conclusion || m.content.substring(0, 100)}`)
                .join('\n');

            // Prepare prompt for documenter
            const prompt: LLMMessage[] = [
                { role: 'system', content: DOCUMENTER_PROMPT },
                {
                    role: 'user',
                    content: `既存ドキュメント:\n${liveDocument || '(まだありません)'}\n\n新しい発言:\n${newMessage.agentName}: ${newMessage.content}\n\n全体コンテキスト:\n${context}\n\nドキュメントを更新してください。`
                }
            ];

            // Call Documenter AI (use fast local model)
            // Call Documenter AI (use robust model)
            // Use gemini-1.5-flash if available (usually free/fast), otherwise use first selected model
            const docModel = 'gemini-2.0-flash-001';
            const updatedDoc = await LLMService.chat(docModel, prompt, { max_tokens: 1000, temperature: 0.3 });
            setLiveDocument(updatedDoc);
        } catch (error) {
            console.warn('Document update failed:', error);
            // Silently fail - don't interrupt the discussion
        } finally {
            setIsDocumentUpdating(false);
        }
    }, [messages, liveDocument]);

    const stopDiscussion = async () => {
        if (!isDiscussing) return;

        shouldContinueRef.current = false;
        setIsDiscussing(false);

        // Generate Summary with Fallback
        // Compress history: use only conclusions from Meta-Blocks to reduce token usage
        // LIMIT to last 10 messages to prevent token overflow
        const historyText = messages
            .filter(m => m.sender === 'agent')
            .slice(-10) // Only use last 10 agent messages
            .map(m => {
                // Prefer Meta-Block conclusion, fallback to truncated content
                const conclusion = m.metaBlock?.metaBlock?.conclusion || m.content.substring(0, 100);
                return `${m.agentName}: ${conclusion}`;
            })
            .join('\n');

        addMessage({
            id: Date.now().toString(),
            sender: 'agent',
            agentName: 'System',
            content: 'Generating conclusion...',
            timestamp: Date.now(),
            treeNodeId: 'system',
            treeOperation: 'validate',
            nodeConfidence: 0.5
        });

        // Expanded Fallback Chain: Use selected models first, then diverse stable defaults
        const defaultStableModels = [
            'gemini-2.0-flash-001',
            'llama-3.1-8b-instant',
            'llama-3.3-70b-versatile',
            'deepseek-r1-distill-llama-70b',
            'mistral-large-latest',
            'claude-3-5-sonnet-latest'
        ];

        // Create unique list: Selected models -> Defaults
        const summaryModels = Array.from(new Set([
            ...selectedModelIds,
            ...defaultStableModels
        ]));

        let summary = '';
        for (const model of summaryModels) {
            if (failedModels.has(model)) continue;

            console.log(`Attempting summary with ${model}...`);
            const summaryPrompts = [
                { role: 'system', content: 'You are an expert summarizer. Summarize the following multi-agent discussion into a clear, actionable conclusion for the user. Base your summary ONLY on the provided discussion thread.' },
                { role: 'user', content: historyText }
            ] as LLMMessage[];

            try {

                // Reduced max_tokens to prevent rate limit errors (was 500)
                summary = await LLMService.chat(model, summaryPrompts, { max_tokens: 300, temperature: 0.7 });
                break; // Success
            } catch (e: any) {
                console.warn(`Summary failed with ${model}:`, e);

                // Handle rate limit errors with retry
                if (e?.message?.includes('rate_limit_exceeded')) {
                    const waitMatch = e.message.match(/try again in ([\d.]+)s/);
                    if (waitMatch) {
                        const waitTime = parseFloat(waitMatch[1]);
                        console.log(`Rate limited. Waiting ${waitTime + 1}s before retry...`);
                        await new Promise(resolve => setTimeout(resolve, (waitTime + 1) * 1000));

                        // Retry same model after waiting
                        try {
                            console.log(`Retrying summary with ${model}...`);
                            summary = await LLMService.chat(model, summaryPrompts, { max_tokens: 300, temperature: 0.7 });
                            break; // Success on retry
                        } catch (retryError) {
                            console.warn(`Retry failed with ${model}:`, retryError);
                            // Continue to next model
                        }
                    }
                }
                // Continue to next model
            }
        }

        if (summary) {
            addMessage({
                id: Date.now().toString(),
                sender: 'agent',
                agentName: 'System',
                content: `CONCLUSION:\n${summary}`,
                timestamp: Date.now(),
                treeNodeId: 'synthesis',
                treeOperation: 'validate',
                nodeConfidence: 0.9
            });
        } else {
            addMessage({
                id: Date.now().toString(),
                sender: 'agent',
                agentName: 'System',
                content: 'Failed to generate conclusion.',
                timestamp: Date.now(),
                treeNodeId: 'system-error',
                treeOperation: 'validate',
                nodeConfidence: 0
            });
        }
    };

    const clearHistory = () => {
        setMessages([]);
        setError(null);
        setIsDiscussing(false);
        setFailedModels(new Set());
        shouldContinueRef.current = false;
    };

    // ========================================================================
    // Helper function to trigger next model turn
    // ========================================================================

    const nextTurn = useCallback(async () => {
        if (!shouldContinueRef.current || isProcessingRef.current || selectedModelIds.length === 0) return;

        isProcessingRef.current = true;

        // Phase 5: Parallel Execution Mode
        // Filter out failed models first
        const availableModels = selectedModelIds.filter(id => !failedModels.has(id));

        if (availableModels.length === 0) {
            addMessage({
                id: Date.now().toString(),
                sender: 'agent',
                agentName: 'System',
                content: `🚨 All models failed. Stopping discussion.`,
                timestamp: Date.now(),
                treeNodeId: 'system-error',
                treeOperation: 'validate',
                nodeConfidence: 0
            });
            setIsDiscussing(false);
            shouldContinueRef.current = false;
            isProcessingRef.current = false;
            return;
        }

        // Common prompt preparation
        // Construct conversation history for the API (last 5 messages)
        const recentMessages = messages.slice(-5);

        // Execute all models in parallel
        const promises = availableModels.map(async (activeModelId) => {
            if (!shouldContinueRef.current) return;

            const role = roleAssignments[activeModelId] || 'thesis';

            // Phase 5: Lightweight Parallel Mode
            // Override complex prompt with simple instruction
            const simpleSystemPrompt = `You are a participant in a discussion. Role: ${role}.
Goal: Provide a novel, meaningful perspective.
Constraint: Keep it concise (2-4 sentences). Do NOT use JSON.`;

            const languageInstruction = selectedLanguage === 'ja'
                ? '\nAnswer in Japanese.'
                : '\nAnswer in English.';
            const finalPrompt = simpleSystemPrompt + languageInstruction;

            const apiMessages: LLMMessage[] = [
                { role: 'system', content: finalPrompt },
                ...recentMessages.map(m => {
                    let content = m.content;
                    if (m.sender === 'agent' && m.metaBlock?.metaBlock?.conclusion) {
                        content = m.metaBlock.metaBlock.conclusion;
                    }
                    const truncated = content.length > 200 ? content.substring(0, 200) + '...' : content;

                    return {
                        role: m.sender === 'user' ? 'user' : 'assistant',
                        content: m.sender === 'agent' ? `${m.agentName}: ${truncated}` : truncated,
                    } as LLMMessage;
                })
            ];

            // Unique loading ID for this model
            const loadingMsgId = `loading-${activeModelId}-${Date.now()}`;

            try {
                addMessage({
                    id: loadingMsgId,
                    sender: 'agent',
                    agentName: `${role.toUpperCase()} (${activeModelId})`,
                    content: '⏳ Thinking...',
                    timestamp: Date.now(),
                    treeNodeId: 'loading',
                    treeOperation: 'validate',
                    nodeConfidence: 0
                });

                // Increased max_tokens for better quality
                const response = await chatWithTimeout(activeModelId, apiMessages, { max_tokens: 500, temperature: 0.8 });

                // Remove loading message
                setMessages(prev => prev.filter(m => m.id !== loadingMsgId));

                if (shouldContinueRef.current) {
                    // Bypass MetaBlockParser and Validator
                    // Calculate simple novelty
                    let maxSimilarity = 0;
                    messages.slice(-5).forEach(m => {
                        const sim = similarityChecker.current.cosineSimilarity(response, m.content);
                        if (sim > maxSimilarity) maxSimilarity = sim;
                    });
                    const noveltyScore = 1 - maxSimilarity;

                    addMessage({
                        id: Date.now().toString() + Math.random(),
                        sender: 'agent',
                        agentName: `${role.toUpperCase()} (${activeModelId})`,
                        content: response,
                        timestamp: Date.now(),
                        treeNodeId: 'rapid-response',
                        treeOperation: 'create',
                        nodeConfidence: 0.8, // Default high confidence
                        dcsMetrics: {
                            novelty: noveltyScore,
                            logicalDensity: 0.5, // Default for fast mode
                            structuralProgress: 0.5, // Default for fast mode
                            overall: (noveltyScore + 0.5 + 0.5) / 3
                        }
                    });
                }
            } catch (e: any) {
                console.error(`Error from ${activeModelId}:`, e);

                // Only blacklist on fatal errors (Auth failed, Model not found)
                // Allow transient errors (Rate limits, timeouts, empty responses) to retry next turn
                const errorMessage = e?.message || '';
                const isFatal = errorMessage.includes('401') ||
                    errorMessage.includes('404') ||
                    errorMessage.includes('API Key is missing');

                if (isFatal) {
                    console.warn(`Blocklisting ${activeModelId} due to fatal error.`);
                    setFailedModels((prev: Set<string>) => new Set(prev).add(activeModelId));
                } else {
                    console.warn(`Transient error from ${activeModelId}, will retry next turn.`);
                }

                // Remove loading message if error
                setMessages(prev => prev.filter(m => m.id !== loadingMsgId));
            }
        });

        await Promise.all(promises);

        isProcessingRef.current = false;

        // Parallel mode doesn't use setCurrentModelIndex mechanism anymore

    }, [messages, selectedModelIds, failedModels, roleAssignments]);

    // Effect to trigger next turn
    useEffect(() => {
        let timeoutId: ReturnType<typeof setTimeout>;
        if (isDiscussing && !isProcessingRef.current) {
            // Slower pace for better readability and to avoid rate limits
            timeoutId = setTimeout(() => {
                nextTurn();
            }, 2000);
        }
        return () => clearTimeout(timeoutId);
    }, [isDiscussing, nextTurn]); // Removed isProcessingRef from deps to avoid double-fire, handled by ref check inside nextTurn

    // Phase 4: Logic Tree Integration
    const [discussionTree, setDiscussionTree] = useState<DiscussionTree | null>(null);
    const [treeMode, setTreeMode] = useState(false); // false = summary, true = tree
    const similarityChecker = useRef(new SimilarityChecker());

    // Build tree whenever messages change
    useEffect(() => {
        if (messages.length > 0) {
            const tree = buildTreeFromMessages(messages, similarityChecker.current);
            setDiscussionTree(tree);
        } else {
            setDiscussionTree(null);
        }
    }, [messages]);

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
        // Live Document exports
        liveDocument,
        isDocumentUpdating,
        showDocumentPanel,
        setShowDocumentPanel,
        // Tree exports
        discussionTree,
        treeMode,
        setTreeMode,
    };
};
