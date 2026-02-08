/**
 * DiscussionAnalyzer Integration Tests
 * 
 * Tests stagnation detection (loops, repetition, low novelty)
 */

import { DiscussionAnalyzer } from '../src/services/analysis/DiscussionAnalyzer';
import type { Message } from '../src/hooks/useDiscussion';

describe('DiscussionAnalyzer', () => {
    describe('Stagnation Detection', () => {
        test('detects repetitive content (loops)', () => {
            const messages: Message[] = [
                {
                    id: '1',
                    sender: 'agent',
                    agentName: 'Agent A',
                    content: 'AI improves diagnostic accuracy significantly',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.6 }
                },
                {
                    id: '2',
                    sender: 'agent',
                    agentName: 'Agent B',
                    content: 'The cost of AI implementation is very high',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.5 }
                },
                {
                    id: '3',
                    sender: 'agent',
                    agentName: 'Agent A',
                    content: 'AI significantly improves diagnostic accuracy',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.2 }
                },
                {
                    id: '4',
                    sender: 'agent',
                    agentName: 'Agent B',
                    content: 'Implementation costs for AI are extremely high',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.1 }
                },
                {
                    id: '5',
                    sender: 'agent',
                    agentName: 'Agent A',
                    content: 'Diagnostic accuracy with AI is significantly better',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.15 }
                },
                {
                    id: '6',
                    sender: 'agent',
                    agentName: 'Agent B',
                    content: 'AI costs are prohibitively high for implementation',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.1 }
                }
            ];

            const analysis = DiscussionAnalyzer.analyze(messages);

            expect(analysis.isStagnant).toBe(true);
            expect(analysis.loopCount).toBeGreaterThanOrEqual(3);
            expect(analysis.reason).toContain('loop');
        });

        test('detects low novelty consistently', () => {
            const messages: Message[] = [
                {
                    id: '1',
                    sender: 'agent',
                    content: 'Different topic A',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.2 }
                },
                {
                    id: '2',
                    sender: 'agent',
                    content: 'Different topic B',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.15 }
                },
                {
                    id: '3',
                    sender: 'agent',
                    content: 'Different topic C',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.25 }
                },
                {
                    id: '4',
                    sender: 'agent',
                    content: 'Different topic D',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.1 }
                },
                {
                    id: '5',
                    sender: 'agent',
                    content: 'Different topic E',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.2 }
                },
                {
                    id: '6',
                    sender: 'agent',
                    content: 'Different topic F',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.15 }
                }
            ];

            const analysis = DiscussionAnalyzer.analyze(messages);

            expect(analysis.isStagnant).toBe(true);
            expect(analysis.reason).toContain('novelty');
        });

        test('returns not stagnant for healthy discussion', () => {
            const messages: Message[] = [
                {
                    id: '1',
                    sender: 'agent',
                    content: 'AI improves healthcare outcomes',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.7 }
                },
                {
                    id: '2',
                    sender: 'agent',
                    content: 'Consider the ethical implications of patient data',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.6 }
                },
                {
                    id: '3',
                    sender: 'agent',
                    content: 'Regulatory compliance is critical for adoption',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.65 }
                },
                {
                    id: '4',
                    sender: 'agent',
                    content: 'Long-term ROI depends on integration complexity',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.5 }
                },
                {
                    id: '5',
                    sender: 'agent',
                    content: 'Staff training programs are essential for success',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.55 }
                },
                {
                    id: '6',
                    sender: 'agent',
                    content: 'Pilot programs can de-risk the investment',
                    timestamp: Date.now(),
                    metaBlock: { novelty: 0.6 }
                }
            ];

            const analysis = DiscussionAnalyzer.analyze(messages);

            expect(analysis.isStagnant).toBe(false);
            expect(analysis.loopCount).toBe(0);
        });

        test('requires minimum 6 messages for analysis', () => {
            const messages: Message[] = [
                {
                    id: '1',
                    sender: 'agent',
                    content: 'Test message',
                    timestamp: Date.now()
                },
                {
                    id: '2',
                    sender: 'agent',
                    content: 'Test message',
                    timestamp: Date.now()
                }
            ];

            const analysis = DiscussionAnalyzer.analyze(messages);

            expect(analysis.isStagnant).toBe(false);
            expect(analysis.reason).toContain('Insufficient messages');
        });
    });
});
