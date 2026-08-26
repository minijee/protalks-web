export interface Contact {
  name: string;
  email: string;
  role?: string;
}

export interface Scenario {
  scenarioId: string;
  title: string;
  situationPrompt: string;
  counterpartRole: string;
  difficulty: number;
  contacts: Contact[] | null;
}

export type RouletteStatus = "idle" | "spinning" | "selected";

export interface ChatTranscriptMessage {
  role: "user" | "assistant";
  content: string;
}

export interface EvaluationScores {
  appropriateness: number;
  politeness: number;
  business_expression: number;
  context_fit: number;
  content_delivery: number;
}

// 메일/채팅 개별 평가 블록 — 잘한 점/아쉬운 점을 나눠서 받음
export interface EvaluationBlock {
  scores: EvaluationScores;
  highlights: string[]; // 잘한 점
  improvements: string[]; // 아쉬운 점
}

export interface ExpressionSuggestion {
  original: string;
  suggestion: string;
  reason: string;
}

// 단어 학습 카드 — 표현 분석(ExpressionSuggestion)과 달리 뜻(definition)이 함께 옴 (2026-08-26)
export interface VocabSuggestion {
  original: string;
  suggestion: string;
  definition: string;
  reason: string;
}

export interface OverallEvaluationBlock {
  scores: EvaluationScores;
  totalScore: number;
  feedback: string;
  expressionSuggestions: ExpressionSuggestion[]; // 표현 분석 (문장/구 단위, 최대 5개)
  vocabSuggestions: VocabSuggestion[]; // 단어 학습 (단어 단위, 개인 단어장에도 저장됨)
}

export interface Evaluation {
  mail: EvaluationBlock;
  chat: EvaluationBlock;
  overall: OverallEvaluationBlock;
}
