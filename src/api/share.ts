// 공개 공유 결과 조회 API (2026-08-26, v2 — 요약/수신자 정보 추가, impactPoints 제거)
import { http } from "./client";
import type { EvaluationScores } from "../simulation/type";

export interface PublicEvaluationBlock {
  scores: EvaluationScores;
  highlights: string[];
  improvements: string[];
}

export interface PublicVocabSuggestion {
  original: string;
  suggestion: string;
  definition: string;
  example?: string;
  reason: string;
}

export interface PublicExpressionSuggestion {
  original: string;
  suggestion: string;
  reason: string;
}

export interface PublicOverallBlock extends PublicEvaluationBlock {
  totalScore: number;
  feedback?: string;
  expressionSuggestions?: PublicExpressionSuggestion[];
  vocabSuggestions?: PublicVocabSuggestion[];
}

export interface MailContact {
  name: string;
  email: string;
}

export interface PublicMailSummary {
  scenarioTitle: string;
  situationSummary: string;
  mailTitle: string | null;
  mailBody: string | null;
  recipients: MailContact[];
  references: MailContact[];
  hiddenReferences: MailContact[];
}

export interface ChatTranscriptMessage {
  role: "user" | "assistant";
  content: string;
}

export interface PublicChatSummary {
  scenarioTitle: string;
  situationSummary: string;
  counterpartRole: string | null;
  transcript: ChatTranscriptMessage[];
}

export interface PublicResultResponse {
  evaluationId: string;
  mail: PublicEvaluationBlock;
  chat: PublicEvaluationBlock;
  overall: PublicOverallBlock;
  mailSummary: PublicMailSummary | null;
  chatSummary: PublicChatSummary | null;
}

// GET /public/results/{share_token} — 로그인 불필요(Cognito 권한 부여자 미적용 라우트)
export const getPublicResult = (token: string) =>
  http.get<PublicResultResponse>(`/public/results/${token}`);
