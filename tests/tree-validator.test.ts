/**
 * TreeValidator Integration Tests
 * 
 * Tests MECE validation, logical chain checking, and tree health scoring
 */

import { TreeValidator } from '../src/services/verification/TreeValidator';
import type { IssueNode, LogicTree } from '../src/types/tree';

describe('TreeValidator', () => {
    let validator: TreeValidator;

    beforeEach(() => {
        validator = new TreeValidator();
    });

    describe('MECE Validation', () => {
        test('detects content overlap between sibling nodes', () => {
            const nodes: IssueNode[] = [
                {
                    id: '1',
                    parentId: 'ROOT',
                    content: 'AI improves diagnostic accuracy in healthcare',
                    logicalOperator: 'AND',
                    status: 'verified',
                    confidence: 0.8,
                    evidence: ['Study A'],
                    createdBy: 'Agent 1',
                    timestamp: Date.now()
                },
                {
                    id: '2',
                    parentId: 'ROOT',
                    content: 'AI diagnostic systems improve accuracy rates',
                    logicalOperator: 'AND',
                    status: 'verified',
                    confidence: 0.8,
                    evidence: ['Study B'],
                    createdBy: 'Agent 2',
                    timestamp: Date.now()
                }
            ];

            const result = validator.validateMECE(nodes, 'ROOT');

            expect(result.isMECE).toBe(false);
            expect(result.overlaps.length).toBeGreaterThan(0);
            expect(result.overlaps[0]).toContain('overlap');
        });

        test('passes when siblings have distinct content', () => {
            const nodes: IssueNode[] = [
                {
                    id: '1',
                    parentId: 'ROOT',
                    content: 'Clinical efficacy of AI systems',
                    logicalOperator: 'AND',
                    status: 'verified',
                    confidence: 0.8,
                    evidence: [],
                    createdBy: 'Agent 1',
                    timestamp: Date.now()
                },
                {
                    id: '2',
                    parentId: 'ROOT',
                    content: 'Financial cost of implementation',
                    logicalOperator: 'AND',
                    status: 'verified',
                    confidence: 0.8,
                    evidence: [],
                    createdBy: 'Agent 2',
                    timestamp: Date.now()
                },
                {
                    id: '3',
                    parentId: 'ROOT',
                    content: 'Ethical and privacy concerns',
                    logicalOperator: 'AND',
                    status: 'verified',
                    confidence: 0.8,
                    evidence: [],
                    createdBy: 'Agent 3',
                    timestamp: Date.now()
                }
            ];

            const result = validator.validateMECE(nodes, 'ROOT');

            // No overlaps expected
            expect(result.overlaps.length).toBe(0);
        });
    });

    describe('Logical Chain Validation', () => {
        test('validates "So What" - node supports parent', () => {
            const tree: LogicTree = {
                rootIssue: 'Test',
                nodes: new Map([
                    ['ROOT', {
                        id: 'ROOT',
                        parentId: null,
                        content: 'Should we adopt AI?',
                        logicalOperator: 'MECE',
                        status: 'discussing',
                        confidence: 0.7,
                        evidence: [],
                        createdBy: 'System',
                        timestamp: Date.now()
                    }],
                    ['1', {
                        id: '1',
                        parentId: 'ROOT',
                        content: 'AI improves efficiency',
                        logicalOperator: 'AND',
                        status: 'verified',
                        confidence: 0.85,
                        evidence: ['Study X'],
                        createdBy: 'Agent 1',
                        timestamp: Date.now()
                    }]
                ]),
                relationships: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const result = validator.validateLogicalChain('1', tree);

            expect(result.soWhat).toBe(true); // High confidence = supports parent
            expect(result.whySo).toBe(true);  // Has evidence
            expect(result.deadlock).toBe(false);
        });

        test('flags node without evidence or children', () => {
            const tree: LogicTree = {
                rootIssue: 'Test',
                nodes: new Map([
                    ['1', {
                        id: '1',
                        parentId: null,
                        content: 'Unsupported claim',
                        logicalOperator: 'AND',
                        status: 'needs_review',
                        confidence: 0.5,
                        evidence: [],
                        createdBy: 'Agent 1',
                        timestamp: Date.now()
                    }]
                ]),
                relationships: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const result = validator.validateLogicalChain('1', tree);

            expect(result.whySo).toBe(false); // No evidence, no children
        });
    });

    describe('Comprehensive Tree Validation', () => {
        test('validates entire tree and generates report', () => {
            const tree: LogicTree = {
                rootIssue: 'AI in Healthcare',
                nodes: new Map([
                    ['ROOT', {
                        id: 'ROOT',
                        parentId: null,
                        content: 'Should we adopt AI in healthcare?',
                        logicalOperator: 'MECE',
                        status: 'discussing',
                        confidence: 0.7,
                        evidence: [],
                        createdBy: 'System',
                        timestamp: Date.now()
                    }],
                    ['1', {
                        id: '1',
                        parentId: 'ROOT',
                        content: 'Clinical benefits',
                        logicalOperator: 'AND',
                        status: 'verified',
                        confidence: 0.8,
                        evidence: ['Study A'],
                        createdBy: 'Agent 1',
                        timestamp: Date.now()
                    }],
                    ['2', {
                        id: '2',
                        parentId: 'ROOT',
                        content: 'High implementation costs',
                        logicalOperator: 'AND',
                        status: 'verified',
                        confidence: 0.75,
                        evidence: ['Report B'],
                        createdBy: 'Agent 2',
                        timestamp: Date.now()
                    }]
                ]),
                relationships: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const result = validator.validate(tree);
            const report = validator.getReport(result);

            expect(result.isValid).toBe(true);
            expect(result.orphans.length).toBe(0);
            expect(report).toContain('Tree Validation Report');
        });

        test('detects orphaned nodes', () => {
            const tree: LogicTree = {
                rootIssue: 'Test',
                nodes: new Map([
                    ['1.1', {
                        id: '1.1',
                        parentId: '1', // Parent doesn't exist!
                        content: 'Orphaned node',
                        logicalOperator: 'AND',
                        status: 'needs_review',
                        confidence: 0.5,
                        evidence: [],
                        createdBy: 'Agent 1',
                        timestamp: Date.now()
                    }]
                ]),
                relationships: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const result = validator.validate(tree);

            expect(result.isValid).toBe(false);
            expect(result.orphans).toContain('1.1');
            expect(result.errors.length).toBeGreaterThan(0);
        });
    });
});
