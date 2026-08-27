// 단어장 관련 API 호출 모음 (2026-08-26 백엔드 연동)
import { http } from "./client";
import type { VocabularyWord, VocabQuizQuestion } from "../simulation/type";

// GET /vocabulary
export interface VocabularyListResponse {
  words: VocabularyWord[];
}

export const getVocabulary = () =>
  http.get<VocabularyListResponse>("/vocabulary");

// GET /vocabulary/quiz
export interface VocabQuizResponse {
  questions: VocabQuizQuestion[];
  message?: string;
}

export const getVocabQuiz = () =>
  http.get<VocabQuizResponse>("/vocabulary/quiz");

// POST /vocabulary/quiz/submit
export interface VocabQuizSubmitPayload {
  results: { vocabId: string; correct: boolean }[];
}

export interface VocabQuizSubmitResponse {
  updated: number;
}

export const submitVocabQuiz = (payload: VocabQuizSubmitPayload) =>
  http.post<VocabQuizSubmitResponse, VocabQuizSubmitPayload>(
    "/vocabulary/quiz/submit",
    payload,
  );

// POST /vocabulary/{vocabId}/relearn — 학습 완료(is_learned=true) 상태를 다시 저장한 표현(false)으로 되돌림
export interface RelearnVocabResponse {
  updated: boolean;
}

export const relearnVocabWord = (vocabId: string) =>
  http.post<RelearnVocabResponse, Record<string, never>>(
    `/vocabulary/${vocabId}/relearn`,
    {},
  );
