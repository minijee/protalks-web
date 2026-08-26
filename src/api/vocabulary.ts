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
