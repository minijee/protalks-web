// src/api/admin.ts — 관리자용 API 클라이언트 (2026-08-27, 4차 수정: 완전 자동화)
// 기존 src/api/vocabulary.ts, src/api/share.ts와 동일하게 공용 axios 인스턴스(client)를 재사용합니다.
//
// 후보 생성이 완전 자동화(백엔드가 평가 저장 직후 백그라운드로 생성)되면서, 관리자가 평가를 골라
// 직접 "생성" 버튼을 누르는 흐름 자체가 없어졌습니다. 그래서 이전에 있던 getAdminEvaluations(평가 목록),
// generateKnowledgeCandidates(수동 생성 호출), EvaluationSummary/SkippedDuplicate 타입은 더 이상
// 프론트에서 쓰이지 않아 제거했습니다. (protalks-admin-evaluations Lambda 자체는 이제 이 페이지가 호출하지
// 않게 되므로, 다른 곳에서도 안 쓰인다면 정리 후보입니다 — 삭제 전에 확인 필요.)
import client from "./client";

export type KnowledgeCandidateStatus = "pending" | "approved" | "rejected";

export type KnowledgeCandidate = {
  candidateId: string;
  sourceEvaluationId: string | null;
  category: string;
  content: string;
  status: KnowledgeCandidateStatus;
  registeredBy: string | null;
  createdAt: string;
};

// 백엔드 VALID_CATEGORIES와 동일한 목록 — 하나를 바꾸면 반드시 다른 쪽도 같이 바꿔야 함
export const KNOWLEDGE_CATEGORIES: { value: string; label: string }[] = [
  { value: "vocabulary", label: "어휘" },
  { value: "mail_rule", label: "메일 작성 규칙" },
  { value: "chat_rule", label: "메신저 규칙" },
  { value: "honorific", label: "존댓말" },
  { value: "situation_expression", label: "상황별 표현" },
  { value: "evaluation_criteria", label: "평가 기준 설명" },
  { value: "user_case", label: "실제 사용자 사례" },
];

export function categoryLabel(value: string): string {
  return KNOWLEDGE_CATEGORIES.find((c) => c.value === value)?.label || value;
}

export async function getKnowledgeCandidates(
  status: KnowledgeCandidateStatus = "pending",
): Promise<KnowledgeCandidate[]> {
  const { data } = await client.get<{ candidates: KnowledgeCandidate[] }>(
    "/admin/knowledge-candidates",
    {
      params: { status },
    },
  );
  return data.candidates;
}

export async function approveKnowledgeCandidate(
  candidateId: string,
): Promise<void> {
  await client.post(`/admin/knowledge-candidates/${candidateId}/approve`);
}

export async function rejectKnowledgeCandidate(
  candidateId: string,
): Promise<void> {
  await client.post(`/admin/knowledge-candidates/${candidateId}/reject`);
}
