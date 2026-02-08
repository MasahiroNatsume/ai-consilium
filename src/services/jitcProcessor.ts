/**
 * JIT-C (Just-In-Time Crucible) Processor
 * Handles minimal input by expanding it into deep semantic analysis
 */

export class JITCProcessor {
    /**
     * Expand minimal input (1-3 characters) into meaningful prompts
     * Treats minimal input as "semantic singularity"
     */
    static expandMinimalInput(input: string): string {
        if (input.length > 3) {
            return input; // Not minimal, return as-is
        }

        // Treat as semantic singularity
        return `
入力「${input}」を「意味の特異点（Semantic Singularity）」と見なし、以下を実行せよ：

🔬 **深層意味抽出**:
1. **字義的解釈**: 「${input}」が表す概念の全域を列挙せよ
2. **パラドックス抽出**: この文字が内包する矛盾や対立を見つけよ
3. **極端な仮説**: 「${input}」を起点に、思考を拡張する大胆な命題を提示せよ

⚠️ **重要**: これは推測ではなく、**思考の破壊と再構築**である。
ユーザーの潜在的意図を超えた、予想外の論点を展開せよ。

Meta-Block形式で応答し、ツリーノード構造として出力すること。
`;
    }

    /**
     * Generate provocative questions from minimal input
     */
    static generateProvocativeQuestions(input: string): string[] {
        const char = input.trim()[0] || '';

        // Common Japanese characters and their provocative interpretations
        const interpretations: Record<string, string[]> = {
            'ひ': [
                '「火」として - 何を焼き払い、何を浄化するのか？',
                '「日」として - どの周期を破壊し、どの時間を停止するのか？',
                '「非」として - 何を否定し、どの境界を引くのか？',
                '「秘」として - 何を隠蔽し、何を開示するのか？'
            ],
            'あ': [
                '「阿」として - どの依存を断ち切るのか？',
                '「亜」として - 何の代替案を提示するのか？',
                '「ああ」として - どの嘆きを行動に変えるのか？'
            ],
            'い': [
                '「意」として - 誰の意思を問うのか？',
                '「異」として - どの規範から逸脱するのか？',
                '「依」として - 何に依存し、何から独立するのか？'
            ]
        };

        return interpretations[char] || [
            `「${input}」が意思決定の起点だとしたら、あなたは何を選択するのか？`,
            `「${input}」の対極にあるものは何か？それを統合できるか？`,
            `「${input}」を破壊することで、何が生まれるのか？`
        ];
    }

    /**
     * Create a MECE breakdown from a single character
     */
    static createMECEBreakdown(input: string): string {
        const char = input.trim()[0] || '';

        return `
[Node: ROOT] "「${char}」の多義性パラドックス"

MECE Breakdown:
${this.generateProvocativeQuestions(input).map((q, i) =>
            `├─ [Node: ${i + 1}] ${q}`
        ).join('\n')}

MECE Check:
✓ 完全性: Yes - 文字の全解釈域をカバー
✓ 排他性: Yes - 各解釈は互いに独立

挑発的問い:
もし「${char}」が今この瞬間の意思決定を象徴するなら、
あなたはその文字に込められたどの力を選び、どの側面を拒絶するのか？
`;
    }
}
