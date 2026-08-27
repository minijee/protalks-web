// src/admin/knowledge-candidates/page.tsx — RAG 지식 후보 검수 페이지
// 2026-08-27, 6차 수정: UI/UX 전면 리디자인 — 프로젝트 공통 디자인 시스템(단어장/공유 페이지 등과 통일)에 맞춰
// Tailwind 기반으로 재작성. 카드 그리드 + 3x3 페이지네이션(10개 단위 블록), 모달 안에서 좌/우로 후보를
// 넘겨볼 수 있는 캐러셀 내비게이션, 카드/버튼 눌림 피드백과 모달 열기·닫기·전환 애니메이션 추가.
//
// ⚠️ import 경로는 실제 프로젝트 구조(예: "../../api/admin")에 맞게 확인/수정해주세요.
//
// 후보 생성은 완전 자동화(백엔드가 평가 저장 직후 백그라운드로 생성)돼서 이 페이지엔 평가 선택/생성
// 버튼이 없습니다. 관리자는 새로고침 버튼으로 새 후보를 확인하고, 카드 → 모달에서 승인/거절만 하면 됩니다.
import { useEffect, useMemo, useRef, useState } from "react";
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

const PAGE_SIZE = 9; // 3열 x 3행
const PAGE_WINDOW = 10; // 페이지 번호는 한 번에 최대 10개만 노출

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
      className="inline-block rounded-full px-2.5 py-1 text-[11px] font-extrabold"
      style={{ background: color.bg, color: color.text }}
    >
      {categoryLabel(category)}
    </span>
  );
}

const STATUS_BADGE: Record<
  KnowledgeCandidateStatus,
  { bg: string; text: string; label: string }
> = {
  pending: { bg: "#fff7e6", text: "#b45309", label: "검토 대기" },
  approved: { bg: "#eafaf0", text: "#178044", label: "승인됨" },
  rejected: { bg: "#fdeeee", text: "#c23434", label: "거절됨" },
};

// 카테고리 필터 드롭다운에 쓸 옵션 — CATEGORY_COLORS에 정의된 카테고리 키 기준으로 생성
const CATEGORY_OPTIONS = Object.keys(CATEGORY_COLORS);

// vocabulary 카테고리는 "<단어>: <뜻>. 예문: <예문>" 형태로 저장되어 있어서,
// 뜻과 예문을 카드/모달에서 각각 나눠 보여주기 위한 파서. 형식이 안 맞으면 null을 반환하고
// 그 경우엔 기존처럼 content 원문을 그대로 보여줌(안전한 폴백).
interface ParsedVocabulary {
  word: string;
  meaning: string;
  example: string | null;
}
function parseVocabularyContent(content: string): ParsedVocabulary | null {
  const match = content.match(/^(.+?):\s*(.+?)(?:\s*예문[:：]\s*(.+))?$/s);
  if (!match) return null;
  const [, word, meaning, example] = match;
  if (!word?.trim() || !meaning?.trim()) return null;
  return {
    word: word.trim(),
    meaning: meaning.trim(),
    example: example?.trim() || null,
  };
}

export function AdminKnowledgeCandidatesPage() {
  const [status, setStatus] = useState<KnowledgeCandidateStatus>("pending");
  const [candidates, setCandidates] = useState<KnowledgeCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // 카테고리 드롭다운 — 네이티브 select는 펼쳤을 때 브라우저 기본 팝업이라 디자인을 못 입힐 수 있어서,
  // 버튼 + 커스텀 패널로 직접 구현. 바깥 클릭/Esc로 닫히게 처리.
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isCategoryOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCategoryOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCategoryOpen]);

  // 모달엔 "몇 번째 후보인지"를 인덱스로 저장 — 그래야 좌/우 버튼으로 같은 목록의
  // 이전/다음 후보로 바로 넘어갈 수 있음(단어장 페이지와 동일한 패턴)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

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

  const normalizedQuery = query.trim().toLowerCase();
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchesCategory =
        categoryFilter === "all" || c.category === categoryFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        c.content.toLowerCase().includes(normalizedQuery) ||
        categoryLabel(c.category).toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [candidates, categoryFilter, normalizedQuery]);

  // 탭/검색어/카테고리 필터가 바뀌면 페이지 1로, 목록이 줄어들어 현재 페이지가 범위를 벗어나면 보정
  useEffect(() => {
    setCurrentPage(1);
  }, [status, categoryFilter, normalizedQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCandidates.length / PAGE_SIZE),
  );
  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const pagedCandidates = filteredCandidates.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // 페이지 번호를 10개 단위 블록으로 끊어서 노출
  const windowStart =
    Math.floor((currentPage - 1) / PAGE_WINDOW) * PAGE_WINDOW + 1;
  const windowEnd = Math.min(windowStart + PAGE_WINDOW - 1, totalPages);
  const windowPages = useMemo(
    () =>
      Array.from(
        { length: windowEnd - windowStart + 1 },
        (_, i) => windowStart + i,
      ),
    [windowStart, windowEnd],
  );

  const modalCandidate =
    selectedIndex !== null ? (filteredCandidates[selectedIndex] ?? null) : null;

  // 모달 열기/닫기 페이드+스케일 트랜지션
  const [isModalVisible, setIsModalVisible] = useState(false);
  useEffect(() => {
    if (selectedIndex === null) return;
    const raf = requestAnimationFrame(() => setIsModalVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [selectedIndex === null]);

  // 좌/우로 후보를 넘길 때 콘텐츠가 방향에 맞춰 슬라이드 아웃 → 교체 → 슬라이드 인
  const [navDirection, setNavDirection] = useState<"prev" | "next" | null>(
    null,
  );
  const [isContentVisible, setIsContentVisible] = useState(true);

  const openCandidateDetail = (candidate: KnowledgeCandidate) => {
    const index = filteredCandidates.findIndex(
      (c) => c.candidateId === candidate.candidateId,
    );
    if (index !== -1) {
      setNavDirection(null);
      setIsContentVisible(true);
      setSelectedIndex(index);
    }
  };
  const closeCandidateDetail = () => {
    setIsModalVisible(false);
    window.setTimeout(() => setSelectedIndex(null), 180);
  };
  const navigateCandidate = (direction: "prev" | "next") => {
    if (filteredCandidates.length <= 1) return;
    setNavDirection(direction);
    setIsContentVisible(false);
    window.setTimeout(() => {
      setSelectedIndex((i) => {
        if (i === null) return null;
        return direction === "next"
          ? (i + 1) % filteredCandidates.length
          : (i - 1 + filteredCandidates.length) % filteredCandidates.length;
      });
      requestAnimationFrame(() => setIsContentVisible(true));
    }, 110);
  };
  const showPrevCandidate = () => navigateCandidate("prev");
  const showNextCandidate = () => navigateCandidate("next");

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") showPrevCandidate();
      else if (event.key === "ArrowRight") showNextCandidate();
      else if (event.key === "Escape") closeCandidateDetail();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex, filteredCandidates.length]);

  async function handleApprove(candidateId: string) {
    setProcessingId(candidateId);
    try {
      await approveKnowledgeCandidate(candidateId);
      setCandidates((prev) =>
        prev.filter((c) => c.candidateId !== candidateId),
      );
      closeCandidateDetail();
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
      closeCandidateDetail();
    } catch {
      setError("거절 처리에 실패했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f9ff] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[1080px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold text-[#0868f5]">RAG 지식베이스</p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-[-0.04em] text-[#182230]">
              지식 후보 관리
            </h1>
            <p className="mt-2 max-w-[520px] text-[13px] leading-5 text-[#65758b]">
              사용자가 평가를 마치면 AI가 자동으로 지식 후보를 만들어 여기에
              올려둡니다. 카드를 눌러 내용을 확인하고 승인·거절만 하면 돼요.
            </p>
          </div>
          <button
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfdaea] bg-white px-4 text-xs font-bold text-[#344054] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            onClick={() => fetchCandidates(status)}
            disabled={loading}
          >
            <span
              className={`inline-block transition-transform duration-500 ${loading ? "animate-spin" : ""}`}
            >
              ↻
            </span>
            {loading ? "새로고침 중..." : "새로고침"}
          </button>
        </header>

        <nav
          className="flex border-b border-[#d7e3f4] px-5 sm:px-7"
          aria-label="후보 상태 분류"
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              className={`relative min-w-[110px] px-4 py-4 text-sm font-bold transition-all duration-150 active:scale-[0.97] ${
                status === tab.value
                  ? "text-[#0868f5] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-100 after:bg-[#0868f5] after:transition-transform after:duration-200"
                  : "text-[#65758b] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-0 after:bg-[#0868f5] after:transition-transform after:duration-200 hover:text-[#3f5066]"
              }`}
              type="button"
              onClick={() => setStatus(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="min-h-[580px] p-5 sm:p-7">
          {/* 검색 + 카테고리 필터 */}
          {!loading && !error && candidates.length > 0 && (
            <div className="mb-5 flex flex-col gap-2.5 sm:flex-row">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#cfdaea] bg-white px-3 transition-colors focus-within:border-[#8fb4ee] sm:max-w-[280px]">
                <span className="text-sm text-[#7b899c]">⌕</span>
                <input
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa8ba]"
                  value={query}
                  placeholder="내용 또는 카테고리 검색"
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button
                    className="grid size-5 shrink-0 place-items-center rounded-full text-[#9aa8ba] transition-all duration-150 hover:bg-[#f1f5f9] active:scale-90"
                    type="button"
                    aria-label="검색어 지우기"
                    onClick={() => setQuery("")}
                  >
                    ✕
                  </button>
                )}
              </label>
              {/* 커스텀 드롭다운 — 네이티브 select는 펼친 목록이 브라우저 기본 스타일이라 디자인 통일이 안 돼서,
                  버튼+패널로 직접 구현. 카드/모달과 같은 톤(라운드, 테두리, 그림자, 파란 포인트)으로 맞춤 */}
              <div
                className="relative shrink-0 sm:w-[190px]"
                ref={categoryDropdownRef}
              >
                <button
                  type="button"
                  className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                    isCategoryOpen
                      ? "border-[#8fb4ee] ring-2 ring-[#0868f5]/15"
                      : "border-[#cfdaea] hover:border-[#aecbf2]"
                  }`}
                  onClick={() => setIsCategoryOpen((open) => !open)}
                  aria-haspopup="listbox"
                  aria-expanded={isCategoryOpen}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate text-[#344054]">
                    {categoryFilter !== "all" && (
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          background: (
                            CATEGORY_COLORS[categoryFilter] ||
                            DEFAULT_CATEGORY_COLOR
                          ).text,
                        }}
                      />
                    )}
                    {categoryFilter === "all"
                      ? "전체 카테고리"
                      : categoryLabel(categoryFilter)}
                  </span>
                  <svg
                    className={`size-3.5 shrink-0 text-[#8a98aa] transition-transform duration-200 ${isCategoryOpen ? "rotate-180" : ""}`}
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 4.5L6 8l3.5-3.5"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <div
                  className={`absolute top-[calc(100%+6px)] left-0 z-20 w-full min-w-[200px] origin-top rounded-xl border border-[#d5e2f3] bg-white p-1.5 shadow-[0_16px_36px_rgba(39,92,163,0.16)] transition-all duration-150 ease-out ${
                    isCategoryOpen
                      ? "visible scale-100 opacity-100"
                      : "invisible scale-95 opacity-0"
                  }`}
                  role="listbox"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={categoryFilter === "all"}
                    className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-[13.5px] font-semibold transition-colors duration-100 ${
                      categoryFilter === "all"
                        ? "bg-[#eef4ff] text-[#0868f5]"
                        : "text-[#344054] hover:bg-[#f5f8fc]"
                    }`}
                    onClick={() => {
                      setCategoryFilter("all");
                      setIsCategoryOpen(false);
                    }}
                  >
                    전체 카테고리
                  </button>
                  {CATEGORY_OPTIONS.map((cat) => {
                    const color =
                      CATEGORY_COLORS[cat] || DEFAULT_CATEGORY_COLOR;
                    const isSelected = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13.5px] font-semibold transition-colors duration-100 ${
                          isSelected
                            ? "bg-[#eef4ff] text-[#0868f5]"
                            : "text-[#344054] hover:bg-[#f5f8fc]"
                        }`}
                        onClick={() => {
                          setCategoryFilter(cat);
                          setIsCategoryOpen(false);
                        }}
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ background: color.text }}
                        />
                        {categoryLabel(cat)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="grid min-h-[380px] place-items-center text-sm font-semibold text-[#8a98aa]">
              불러오는 중이에요...
            </div>
          ) : error ? (
            <div className="grid min-h-[380px] place-items-center text-center text-sm font-semibold text-[#d4380d]">
              {error}
            </div>
          ) : candidates.length === 0 ? (
            <div className="grid min-h-[380px] place-items-center rounded-xl border border-dashed border-[#c9d9ed] bg-[#fbfdff] text-center">
              <div>
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
                  📚
                </div>
                <p className="mt-4 text-sm font-bold text-[#526174]">
                  {status === "pending"
                    ? "아직 검토할 후보가 없어요."
                    : "표시할 후보가 없어요."}
                </p>
                <p className="mt-1 text-xs text-[#8a98aa]">
                  {status === "pending"
                    ? "새 평가가 쌓이면 자동으로 여기 나타나요."
                    : "다른 탭도 확인해보세요."}
                </p>
              </div>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="grid min-h-[380px] place-items-center rounded-xl border border-dashed border-[#c9d9ed] bg-[#fbfdff] text-center">
              <div>
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
                  🔍
                </div>
                <p className="mt-4 text-sm font-bold text-[#526174]">
                  검색 결과가 없어요.
                </p>
                <p className="mt-1 text-xs text-[#8a98aa]">
                  다른 검색어나 카테고리로 시도해보세요.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm font-bold text-[#344054]">
                  {STATUS_TABS.find((t) => t.value === status)?.label} 후보
                </p>
                <span className="text-xs font-semibold text-[#8a98aa]">
                  총 {filteredCandidates.length}개
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pagedCandidates.map((c) => (
                  // 카드 전체가 클릭 영역 — 누르는 순간 살짝 눌리는 피드백으로 반응이 즉각적으로 느껴지게 함
                  <article
                    key={c.candidateId}
                    role="button"
                    tabIndex={0}
                    className="group relative flex min-h-[150px] cursor-pointer flex-col rounded-xl border border-[#d5e2f3] bg-white p-5 text-left transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-[#aecbf2] hover:shadow-[0_10px_24px_rgba(39,92,163,0.12)] active:scale-[0.98] active:shadow-[0_4px_12px_rgba(39,92,163,0.1)]"
                    onClick={() => openCandidateDetail(c)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openCandidateDetail(c);
                      }
                    }}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <CategoryBadge category={c.category} />
                      {status !== "pending" && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                          style={{
                            background: STATUS_BADGE[c.status].bg,
                            color: STATUS_BADGE[c.status].text,
                          }}
                        >
                          {STATUS_BADGE[c.status].label}
                        </span>
                      )}
                    </div>
                    {(() => {
                      const parsed =
                        c.category === "vocabulary"
                          ? parseVocabularyContent(c.content)
                          : null;
                      if (parsed) {
                        return (
                          <>
                            <h3 className="text-[15px] font-extrabold tracking-[-0.02em] text-[#182230]">
                              {parsed.word}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-[#59677a]">
                              {parsed.meaning}
                            </p>
                          </>
                        );
                      }
                      return (
                        <p className="line-clamp-3 text-[13.5px] leading-6 text-[#344054]">
                          {c.content}
                        </p>
                      );
                    })()}
                    <span className="mt-auto pt-4 text-right text-xs font-extrabold text-[#0868f5] transition-transform duration-150 group-hover:translate-x-0.5">
                      자세히 보기 →
                    </span>
                  </article>
                ))}
              </div>

              {/* 페이지네이션 — 9개씩(3x3) 끊어서, 페이지 번호는 10개 단위 블록으로만 표시 */}
              {totalPages > 1 && (
                <div className="mt-7 flex items-center justify-center gap-1.5">
                  {windowStart > 1 && (
                    <button
                      className="grid size-8 place-items-center rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-90"
                      type="button"
                      onClick={() => setCurrentPage(windowStart - 1)}
                      aria-label="이전 10페이지"
                    >
                      «
                    </button>
                  )}
                  <button
                    className="grid size-8 place-items-center rounded-lg border border-[#d5e2f3] text-sm font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-90 disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100"
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="이전 페이지"
                  >
                    ‹
                  </button>
                  {windowPages.map((page) => (
                    <button
                      key={page}
                      className={`grid size-8 place-items-center rounded-lg text-sm font-bold transition-all duration-150 active:scale-90 ${
                        page === currentPage
                          ? "bg-[#0868f5] text-white"
                          : "text-[#526174] hover:bg-[#f5f8fc]"
                      }`}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    className="grid size-8 place-items-center rounded-lg border border-[#d5e2f3] text-sm font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-90 disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100"
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    aria-label="다음 페이지"
                  >
                    ›
                  </button>
                  {windowEnd < totalPages && (
                    <button
                      className="grid size-8 place-items-center rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-90"
                      type="button"
                      onClick={() => setCurrentPage(windowEnd + 1)}
                      aria-label="다음 10페이지"
                    >
                      »
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 상세/승인 모달 — 좌/우 화살표로 같은 탭의 이전·다음 후보를 바로 넘겨볼 수 있음 */}
      {modalCandidate && selectedIndex !== null && (
        <div
          className={`fixed inset-0 z-50 grid place-items-center bg-[#182230]/35 p-4 transition-opacity duration-200 ease-out ${isModalVisible ? "opacity-100" : "opacity-0"}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="candidate-title"
          onMouseDown={closeCandidateDetail}
        >
          <div className="relative flex w-full max-w-[600px] items-center gap-3">
            {filteredCandidates.length > 1 && (
              <button
                className="hidden size-11 shrink-0 place-items-center rounded-full border border-[#d5e2f3] bg-white text-lg font-bold text-[#526174] shadow-[0_6px_18px_rgba(39,92,163,0.12)] transition-all duration-150 hover:bg-[#f5f8fc] hover:scale-105 active:scale-90 sm:grid"
                type="button"
                aria-label="이전 후보"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={showPrevCandidate}
              >
                ‹
              </button>
            )}

            <section
              className={`w-full max-w-[540px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_24px_70px_rgba(23,50,87,0.2)] transition-all duration-200 ease-out ${isModalVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0"}`}
              onMouseDown={(event) => event.stopPropagation()}
            >
              {/* 헤더 */}
              <div className="flex items-center justify-between border-b border-[#f1f5f9] px-6 py-4">
                <div
                  className={`flex items-center gap-2 transition-all duration-150 ease-out ${
                    isContentVisible
                      ? "translate-x-0 opacity-100"
                      : navDirection === "next"
                        ? "-translate-x-3 opacity-0"
                        : navDirection === "prev"
                          ? "translate-x-3 opacity-0"
                          : "opacity-0"
                  }`}
                >
                  <CategoryBadge category={modalCandidate.category} />
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                    style={{
                      background: STATUS_BADGE[modalCandidate.status].bg,
                      color: STATUS_BADGE[modalCandidate.status].text,
                    }}
                  >
                    {STATUS_BADGE[modalCandidate.status].label}
                  </span>
                  <span className="text-xs font-semibold text-[#9aa8ba]">
                    {selectedIndex + 1} / {filteredCandidates.length}
                  </span>
                </div>
                <button
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f1f5f9] text-base text-[#65758b] transition-all duration-150 hover:bg-[#e5ecf5] active:scale-90"
                  type="button"
                  aria-label="닫기"
                  onClick={closeCandidateDetail}
                >
                  ✕
                </button>
              </div>

              {/* 본문 */}
              <div
                className={`max-h-[55vh] overflow-y-auto px-6 py-5 transition-all duration-150 ease-out ${
                  isContentVisible
                    ? "translate-x-0 opacity-100"
                    : navDirection === "next"
                      ? "-translate-x-3 opacity-0"
                      : navDirection === "prev"
                        ? "translate-x-3 opacity-0"
                        : "opacity-0"
                }`}
              >
                {(() => {
                  const parsed =
                    modalCandidate.category === "vocabulary"
                      ? parseVocabularyContent(modalCandidate.content)
                      : null;
                  if (parsed) {
                    return (
                      <>
                        <h2
                          className="text-2xl font-black tracking-[-0.04em] text-[#182230]"
                          id="candidate-title"
                        >
                          {parsed.word}
                        </h2>
                        <div className="mt-5">
                          <h3 className="text-[11px] font-extrabold tracking-[0.04em] text-[#9aa8ba] uppercase">
                            무슨 뜻이에요?
                          </h3>
                          <p className="mt-2 rounded-xl border border-[#eef2f7] bg-[#f8fafc] p-4 text-sm leading-7 text-[#1e293b]">
                            {parsed.meaning}
                          </p>
                        </div>
                        {parsed.example && (
                          <div className="mt-4">
                            <h3 className="text-[11px] font-extrabold tracking-[0.04em] text-[#9aa8ba] uppercase">
                              예문
                            </h3>
                            <p className="mt-2 rounded-xl bg-[#f5f9ff] p-4 text-sm leading-7 text-[#344054]">
                              “{parsed.example}”
                            </p>
                          </div>
                        )}
                      </>
                    );
                  }
                  return (
                    <>
                      <h2
                        className="text-[11px] font-extrabold tracking-[0.04em] text-[#9aa8ba] uppercase"
                        id="candidate-title"
                      >
                        RAG DB에 저장될 내용
                      </h2>
                      <p className="mt-2 rounded-xl border border-[#eef2f7] bg-[#f8fafc] p-4 text-sm leading-7 text-[#1e293b]">
                        {modalCandidate.content}
                      </p>
                    </>
                  );
                })()}
                <p className="mt-3.5 text-xs text-[#9aa8ba]">
                  등록일{" "}
                  {new Date(modalCandidate.createdAt).toLocaleString("ko-KR")}
                </p>
              </div>

              {/* 모바일에서는 좌/우 버튼이 숨겨지니 모달 안에도 이전/다음 이동 수단 제공 */}
              {filteredCandidates.length > 1 && (
                <div className="flex items-center justify-center gap-2 px-6 pb-1 sm:hidden">
                  <button
                    className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95"
                    type="button"
                    onClick={showPrevCandidate}
                  >
                    ← 이전 후보
                  </button>
                  <button
                    className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95"
                    type="button"
                    onClick={showNextCandidate}
                  >
                    다음 후보 →
                  </button>
                </div>
              )}

              {/* 푸터 */}
              <div
                className={`flex items-center gap-2 border-t border-[#f1f5f9] bg-[#fafbfd] px-6 py-4 ${
                  modalCandidate.status === "pending"
                    ? "justify-between"
                    : "justify-end"
                }`}
              >
                {modalCandidate.status === "pending" ? (
                  <>
                    <button
                      className="rounded-lg px-3.5 py-2.5 text-[13px] font-bold text-[#65758b] transition-all duration-150 hover:bg-[#f1f5f9] active:scale-95"
                      type="button"
                      onClick={closeCandidateDetail}
                    >
                      취소
                    </button>
                    <div className="flex gap-2">
                      <button
                        className="rounded-lg border border-[#fecaca] bg-white px-4.5 py-2.5 text-[13px] font-bold text-[#dc2626] transition-all duration-150 hover:bg-[#fef2f2] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
                        type="button"
                        disabled={processingId === modalCandidate.candidateId}
                        onClick={() => handleReject(modalCandidate.candidateId)}
                      >
                        거절
                      </button>
                      <button
                        className="rounded-lg bg-[#16a34a] px-4.5 py-2.5 text-[13px] font-bold text-white shadow-[0_1px_2px_rgba(22,163,74,0.3)] transition-all duration-150 hover:bg-[#128a3d] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
                        type="button"
                        disabled={processingId === modalCandidate.candidateId}
                        onClick={() =>
                          handleApprove(modalCandidate.candidateId)
                        }
                      >
                        {processingId === modalCandidate.candidateId
                          ? "처리 중..."
                          : "✓ 승인 (RAG에 반영)"}
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    className="rounded-lg border border-[#d5e2f3] bg-white px-4.5 py-2.5 text-[13px] font-bold text-[#334155] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95"
                    type="button"
                    onClick={closeCandidateDetail}
                  >
                    닫기
                  </button>
                )}
              </div>
            </section>

            {filteredCandidates.length > 1 && (
              <button
                className="hidden size-11 shrink-0 place-items-center rounded-full border border-[#d5e2f3] bg-white text-lg font-bold text-[#526174] shadow-[0_6px_18px_rgba(39,92,163,0.12)] transition-all duration-150 hover:bg-[#f5f8fc] hover:scale-105 active:scale-90 sm:grid"
                type="button"
                aria-label="다음 후보"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={showNextCandidate}
              >
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
