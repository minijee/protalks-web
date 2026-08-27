// src/admin/knowledge-candidates/page.tsx — RAG 지식 후보 검수 페이지 (2026-08-27, 5차 수정: UI 개선)
// ⚠️ import 경로는 실제 프로젝트 구조(예: "../../api/admin")에 맞게 확인/수정해주세요.
// ⚠️ 스타일(className)은 기존 프로젝트의 디자인 시스템에 맞게 자유롭게 조정해도 됩니다.
//
// 후보 생성은 완전 자동화(백엔드가 평가 저장 직후 백그라운드로 생성)돼서 이 페이지엔 평가 선택/생성
// 버튼이 없습니다. 관리자는 새로고침 버튼으로 새 후보를 확인하고, 카드 → 모달에서 승인/거절만 하면 됩니다.
//
// 5차 수정: 모달에 닫기(X) 버튼 + 취소 버튼 추가, 카테고리별 배지 색상 구분, 전반적인 색상/여백/그림자
// 다듬기(승인=초록/거절=빨강 계열로 의미를 색으로도 구분).
import { useEffect, useState } from "react";
import {
  getKnowledgeCandidates,
  approveKnowledgeCandidate,
  rejectKnowledgeCandidate,
  categoryLabel,
  type KnowledgeCandidate,
  type KnowledgeCandidateStatus,
} from "../../api/admin";

const STATUS_TABS: { value: KnowledgeCandidateStatus; label: string }[] = [
  { value: "pending", label: "대기 중" },
  { value: "approved", label: "승인됨" },
  { value: "rejected", label: "거절됨" },
];

// 카테고리별 배지 색상 — 승인(초록)/거절(빨강) 버튼 색과 겹치지 않는 팔레트로 구성
const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  vocabulary: { bg: "#f3eefe", text: "#7c3aed" },
  mail_rule: { bg: "#eef4ff", text: "#2563eb" },
  chat_rule: { bg: "#e9fbfa", text: "#0d9488" },
  honorific: { bg: "#fef8e9", text: "#b45309" },
  situation_expression: { bg: "#fdf0f7", text: "#db2777" },
  evaluation_criteria: { bg: "#f1f3f6", text: "#475569" },
  user_case: { bg: "#fef3ea", text: "#c2410c" },
};
const DEFAULT_CATEGORY_COLOR = { bg: "#f1f3f6", text: "#475569" };

function CategoryBadge({ category }: { category: string }) {
  const color = CATEGORY_COLORS[category] || DEFAULT_CATEGORY_COLOR;
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 12,
        fontWeight: 600,
        padding: "3px 10px",
        borderRadius: 999,
        background: color.bg,
        color: color.text,
      }}
    >
      {categoryLabel(category)}
    </span>
  );
}

export function AdminKnowledgeCandidatesPage() {
  const [status, setStatus] = useState<KnowledgeCandidateStatus>("pending");
  const [candidates, setCandidates] = useState<KnowledgeCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [modalCandidate, setModalCandidate] =
    useState<KnowledgeCandidate | null>(null);

  function fetchCandidates(targetStatus: KnowledgeCandidateStatus) {
    setLoading(true);
    setError(null);
    getKnowledgeCandidates(targetStatus)
      .then(setCandidates)
      .catch(() =>
        setError(
          "후보 목록을 불러오지 못했습니다. 관리자 권한이 있는 계정인지 확인해주세요.",
        ),
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchCandidates(status);
  }, [status]);

  async function handleApprove(candidateId: string) {
    setProcessingId(candidateId);
    try {
      await approveKnowledgeCandidate(candidateId);
      setCandidates((prev) =>
        prev.filter((c) => c.candidateId !== candidateId),
      );
      setModalCandidate(null);
    } catch {
      setError("승인 처리에 실패했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(candidateId: string) {
    setProcessingId(candidateId);
    try {
      await rejectKnowledgeCandidate(candidateId);
      setCandidates((prev) =>
        prev.filter((c) => c.candidateId !== candidateId),
      );
      setModalCandidate(null);
    } catch {
      setError("거절 처리에 실패했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div
      style={{
        padding: "32px 24px",
        maxWidth: 920,
        margin: "0 auto",
        fontFamily: "inherit",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 4,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 22, color: "#0f172a" }}>
            RAG 지식 후보 관리
          </h2>
          <p
            style={{
              color: "#64748b",
              marginTop: 6,
              marginBottom: 0,
              fontSize: 14,
            }}
          >
            사용자가 평가를 마치면 AI가 자동으로 지식 후보를 만들어 여기에
            올려둡니다. 카드를 눌러 내용을 확인하고 승인/거절만 하면 됩니다.
          </p>
        </div>
        <button
          onClick={() => fetchCandidates(status)}
          disabled={loading}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            background: "#fff",
            color: "#334155",
            cursor: loading ? "default" : "pointer",
            fontSize: 13,
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          {loading ? "새로고침 중..." : "↻ 새로고침"}
        </button>
      </div>

      {/* 상태 탭 */}
      <div style={{ display: "flex", gap: 8, margin: "24px 0 20px" }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatus(tab.value)}
            style={{
              padding: "7px 18px",
              borderRadius: 999,
              border:
                status === tab.value
                  ? "1px solid #4f46e5"
                  : "1px solid #e2e8f0",
              background: status === tab.value ? "#eef2ff" : "#fff",
              color: status === tab.value ? "#4338ca" : "#475569",
              fontWeight: status === tab.value ? 600 : 500,
              fontSize: 13,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <p style={{ color: "#94a3b8", fontSize: 14 }}>불러오는 중...</p>
      )}
      {error && (
        <p
          style={{
            color: "#dc2626",
            fontSize: 14,
            background: "#fef2f2",
            padding: "10px 14px",
            borderRadius: 8,
          }}
        >
          {error}
        </p>
      )}
      {!loading && !error && candidates.length === 0 && (
        <div
          style={{
            textAlign: "center",
            color: "#94a3b8",
            fontSize: 14,
            padding: "48px 0",
            border: "1px dashed #e2e8f0",
            borderRadius: 12,
          }}
        >
          {status === "pending"
            ? "아직 검토할 후보가 없습니다. 새 평가가 쌓이면 자동으로 여기 나타납니다."
            : "표시할 후보가 없습니다."}
        </div>
      )}

      {/* 후보 카드 목록 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 12,
        }}
      >
        {candidates.map((c) => (
          <button
            key={c.candidateId}
            onClick={() => setModalCandidate(c)}
            style={{
              textAlign: "left",
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
              transition: "box-shadow 0.15s ease, transform 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow =
                "0 6px 16px rgba(15,23,42,0.08)";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "0 1px 2px rgba(15,23,42,0.04)";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <div style={{ marginBottom: 8 }}>
              <CategoryBadge category={c.category} />
            </div>
            <div
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                color: "#1e293b",
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {c.content}
            </div>
          </button>
        ))}
      </div>

      {/* 상세/승인 모달 */}
      {modalCandidate && (
        <div
          onClick={() => setModalCandidate(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.5)",
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 480,
              maxHeight: "85vh",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 24px 64px rgba(15,23,42,0.28)",
            }}
          >
            {/* 헤더 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 20px",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <CategoryBadge category={modalCandidate.category} />
              <button
                onClick={() => setModalCandidate(null)}
                aria-label="닫기"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "none",
                  background: "#f1f5f9",
                  color: "#64748b",
                  fontSize: 15,
                  lineHeight: "30px",
                  textAlign: "center",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                ✕
              </button>
            </div>

            {/* 본문 */}
            <div style={{ padding: 20, overflowY: "auto" }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#94a3b8",
                  letterSpacing: 0.3,
                  marginBottom: 8,
                  textTransform: "uppercase",
                }}
              >
                RAG DB에 저장될 내용
              </div>
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #eef2f7",
                  borderRadius: 10,
                  padding: 16,
                  color: "#1e293b",
                  fontSize: 14.5,
                  lineHeight: 1.7,
                }}
              >
                {modalCandidate.content}
              </div>
              <div style={{ fontSize: 12.5, color: "#94a3b8", marginTop: 14 }}>
                등록일{" "}
                {new Date(modalCandidate.createdAt).toLocaleString("ko-KR")}
              </div>
            </div>

            {/* 푸터 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent:
                  modalCandidate.status === "pending"
                    ? "space-between"
                    : "flex-end",
                gap: 8,
                padding: "14px 20px",
                borderTop: "1px solid #f1f5f9",
                background: "#fafafa",
              }}
            >
              {modalCandidate.status === "pending" ? (
                <>
                  <button
                    onClick={() => setModalCandidate(null)}
                    style={{
                      padding: "9px 14px",
                      borderRadius: 8,
                      border: "none",
                      background: "transparent",
                      color: "#64748b",
                      fontSize: 13.5,
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    취소
                  </button>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleReject(modalCandidate.candidateId)}
                      disabled={processingId === modalCandidate.candidateId}
                      style={{
                        padding: "9px 18px",
                        borderRadius: 8,
                        border: "1px solid #fecaca",
                        background: "#fff",
                        color: "#dc2626",
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        opacity:
                          processingId === modalCandidate.candidateId ? 0.6 : 1,
                      }}
                    >
                      거절
                    </button>
                    <button
                      onClick={() => handleApprove(modalCandidate.candidateId)}
                      disabled={processingId === modalCandidate.candidateId}
                      style={{
                        padding: "9px 18px",
                        borderRadius: 8,
                        border: "none",
                        background: "#16a34a",
                        color: "#fff",
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        boxShadow: "0 1px 2px rgba(22,163,74,0.3)",
                        opacity:
                          processingId === modalCandidate.candidateId ? 0.6 : 1,
                      }}
                    >
                      ✓ 승인 (RAG에 반영)
                    </button>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => setModalCandidate(null)}
                  style={{
                    padding: "9px 18px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    color: "#334155",
                    fontSize: 13.5,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  닫기
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
