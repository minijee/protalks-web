import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import type { VocabularyStatus, VocabularyWord } from "../simulation/type";
import { getVocabulary, relearnVocabWord } from "../api/vocabulary";

const PAGE_SIZE = 9; // 3열 x 3행
const PAGE_WINDOW = 10; // 페이지 번호는 한 번에 최대 10개만 노출

export const VocabularyPage = () => {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<VocabularyStatus>("saved");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  // 모달에 띄운 단어는 "저장한 표현/학습한 표현 목록 안에서의 위치"로 관리 —
  // 그래야 모달 안 좌/우 버튼으로 같은 목록의 이전/다음 단어로 바로 넘어갈 수 있음
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getVocabulary();
        if (!cancelled) setWords(res.words);
      } catch {
        if (!cancelled)
          setError("단어장을 불러오는 중 문제가 발생했어요. 새로고침해주세요.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredWords = useMemo(() => {
    return words.filter(
      (word) =>
        word.status === activeTab &&
        (word.word.toLowerCase().includes(normalizedQuery) ||
          word.meaning.toLowerCase().includes(normalizedQuery)),
    );
  }, [words, activeTab, normalizedQuery]);

  const savedCount = words.filter((word) => word.status === "saved").length;
  const completedCount = words.filter(
    (word) => word.status === "completed",
  ).length;

  // 탭/검색어가 바뀌면 페이지 1로, 목록이 줄어들어 현재 페이지가 범위를 벗어나면 마지막 페이지로 보정
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, normalizedQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / PAGE_SIZE));
  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const pagedWords = filteredWords.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // 페이지 번호를 10개 단위 "블록"으로 끊어서 보여줌 — 11페이지부터는 »로 다음 블록(11~20)으로 이동
  const windowStart =
    Math.floor((currentPage - 1) / PAGE_WINDOW) * PAGE_WINDOW + 1;
  const windowEnd = Math.min(windowStart + PAGE_WINDOW - 1, totalPages);
  const windowPages = Array.from(
    { length: windowEnd - windowStart + 1 },
    (_, i) => windowStart + i,
  );

  const selectedWord =
    selectedIndex !== null ? (filteredWords[selectedIndex] ?? null) : null;

  // 모달 열고/닫힐 때 뚝 끊기지 않도록 페이드+스케일 트랜지션을 위한 표시 상태.
  // selectedIndex는 "어떤 단어인지"를, isModalVisible은 "현재 애니메이션 목표 상태(보임/숨김)"를 담당.
  const [isModalVisible, setIsModalVisible] = useState(false);
  useEffect(() => {
    if (selectedIndex === null) return;
    const raf = requestAnimationFrame(() => setIsModalVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [selectedIndex === null]);

  const openWordDetail = (word: VocabularyWord) => {
    const index = filteredWords.findIndex((w) => w.id === word.id);
    if (index !== -1) {
      setNavDirection(null);
      setIsContentVisible(true);
      setSelectedIndex(index);
    }
  };
  const closeWordDetail = () => {
    setIsModalVisible(false);
    // 닫힘 트랜지션(180ms)이 끝난 뒤에 실제로 언마운트 — 바로 사라지면 뚝 끊기는 느낌이 남
    window.setTimeout(() => setSelectedIndex(null), 180);
  };
  // 좌/우로 넘길 때도 뚝 바뀌지 않도록: 방향에 맞춰 콘텐츠를 살짝 슬라이드 아웃 → 단어 교체 → 슬라이드 인.
  // navDirection은 슬라이드가 어느 쪽에서 들어올지, isContentVisible은 현재 콘텐츠가 보여야 하는지를 담당.
  const [navDirection, setNavDirection] = useState<"prev" | "next" | null>(
    null,
  );
  const [isContentVisible, setIsContentVisible] = useState(true);

  const navigateWord = (direction: "prev" | "next") => {
    if (filteredWords.length <= 1) return;
    setNavDirection(direction);
    setIsContentVisible(false);
    window.setTimeout(() => {
      setSelectedIndex((i) => {
        if (i === null) return null;
        return direction === "next"
          ? (i + 1) % filteredWords.length
          : (i - 1 + filteredWords.length) % filteredWords.length;
      });
      requestAnimationFrame(() => setIsContentVisible(true));
    }, 110);
  };
  const showPrevWord = () => navigateWord("prev");
  const showNextWord = () => navigateWord("next");

  const [relearnPendingId, setRelearnPendingId] = useState<string | null>(null);

  // 학습 완료된 단어를 "다시 학습할래요"로 저장한 표현 쪽으로 되돌리는 액션.
  // 화면은 먼저 낙관적으로 옮기고, 서버 반영(POST /vocabulary/{id}/relearn)이 실패하면 되돌림.
  const relearnWord = async (word: VocabularyWord) => {
    setRelearnPendingId(word.id);
    setWords((prev) =>
      prev.map((w) => (w.id === word.id ? { ...w, status: "saved" } : w)),
    );
    setActiveTab("saved");
    closeWordDetail();
    try {
      await relearnVocabWord(word.id);
    } catch {
      // 서버 반영 실패 — 원래 상태(학습한 표현)로 롤백
      setWords((prev) =>
        prev.map((w) => (w.id === word.id ? { ...w, status: "completed" } : w)),
      );
      setError("다시 학습하기 처리 중 문제가 발생했어요. 다시 시도해주세요.");
      window.setTimeout(() => setError(null), 3000);
    } finally {
      setRelearnPendingId(null);
    }
  };

  // 모달이 열려있을 때 키보드로도 넘길 수 있도록
  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") showPrevWord();
      else if (event.key === "ArrowRight") showNextWord();
      else if (event.key === "Escape") closeWordDetail();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex, filteredWords.length]);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f9ff] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[1080px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold text-[#0868f5]">회사 언어 컬렉션</p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-[-0.04em] text-[#182230]">
              나의 단어장
            </h1>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#cfdaea] bg-white px-3 sm:w-[240px]">
              <span className="text-sm text-[#7b899c]">⌕</span>
              <input
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa8ba]"
                value={query}
                placeholder="단어 또는 의미 검색"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <Link
              className="flex h-10 shrink-0 items-center rounded-lg bg-[#0868f5] px-4 text-xs font-bold text-white"
              to="/vocabulary/quiz"
            >
              단어 퀴즈 풀기 →
            </Link>
          </div>
        </header>

        <nav
          className="flex border-b border-[#d7e3f4] px-5 sm:px-7"
          aria-label="단어장 분류"
        >
          <button
            className={`relative min-w-[150px] px-4 py-4 text-sm font-bold transition-all duration-150 active:scale-[0.97] ${activeTab === "saved" ? "text-[#0868f5] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-100 after:bg-[#0868f5] after:transition-transform after:duration-200" : "text-[#65758b] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-0 after:bg-[#0868f5] after:transition-transform after:duration-200 hover:text-[#3f5066]"}`}
            type="button"
            onClick={() => setActiveTab("saved")}
          >
            저장한 표현 ({savedCount})
          </button>
          <button
            className={`relative min-w-[150px] px-4 py-4 text-sm font-bold transition-all duration-150 active:scale-[0.97] ${activeTab === "completed" ? "text-[#0868f5] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-100 after:bg-[#0868f5] after:transition-transform after:duration-200" : "text-[#65758b] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:origin-center after:scale-x-0 after:bg-[#0868f5] after:transition-transform after:duration-200 hover:text-[#3f5066]"}`}
            type="button"
            onClick={() => setActiveTab("completed")}
          >
            학습한 표현 ({completedCount})
          </button>
        </nav>

        <div className="min-h-[580px] p-5 sm:p-7">
          {isLoading ? (
            <div className="grid min-h-[380px] place-items-center text-sm font-semibold text-[#8a98aa]">
              단어장을 불러오는 중이에요...
            </div>
          ) : error ? (
            <div className="grid min-h-[380px] place-items-center text-center text-sm font-semibold text-[#d4380d]">
              {error}
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm font-bold text-[#344054]">
                  {activeTab === "saved"
                    ? "체험에서 발견한 표현"
                    : "퀴즈로 학습 완료한 표현"}
                </p>
                <span className="text-xs font-semibold text-[#8a98aa]">
                  총 {filteredWords.length}개
                </span>
              </div>

              {words.length === 0 ? (
                <div className="grid min-h-[380px] place-items-center rounded-xl border border-dashed border-[#c9d9ed] bg-[#fbfdff] text-center">
                  <div>
                    <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
                      A-Z
                    </div>
                    <p className="mt-4 text-sm font-bold text-[#526174]">
                      아직 단어장이 비어있어요.
                    </p>
                    <p className="mt-1 text-xs text-[#8a98aa]">
                      메일·채팅 시뮬레이션을 완료하면 단어가 자동으로 쌓여요.
                    </p>
                  </div>
                </div>
              ) : filteredWords.length > 0 ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {pagedWords.map((word) => (
                      // 카드 전체가 클릭 영역 — 예전엔 하단의 작은 "자세히 보기" 버튼만 눌려서 클릭이 뻑뻑하게 느껴졌음.
                      // active:scale로 눌림 피드백을 줘서 클릭 반응이 즉각적으로 느껴지게 함.
                      <article
                        className="group relative flex min-h-[210px] cursor-pointer flex-col rounded-xl border border-[#d5e2f3] bg-white p-5 text-left transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-[#aecbf2] hover:shadow-[0_10px_24px_rgba(39,92,163,0.12)] active:scale-[0.98] active:shadow-[0_4px_12px_rgba(39,92,163,0.1)]"
                        key={word.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openWordDetail(word)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openWordDetail(word);
                          }
                        }}
                      >
                        {activeTab === "completed" && (
                          <span className="absolute top-4 right-4 rounded-full bg-[#eaf9ee] px-2 py-0.5 text-[10px] font-extrabold text-[#278044]">
                            학습완료 ✓
                          </span>
                        )}
                        <h2 className="pr-8 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                          {word.word}
                        </h2>
                        <p className="mt-2 text-[13px] leading-5 text-[#59677a]">
                          {word.meaning}
                        </p>
                        {word.example && (
                          <p className="mt-4 rounded-lg bg-[#f5f8fc] px-3 py-2.5 text-xs leading-5 text-[#526174]">
                            “{word.example}”
                          </p>
                        )}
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
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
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
              ) : (
                <div className="grid min-h-[380px] place-items-center rounded-xl border border-dashed border-[#c9d9ed] bg-[#fbfdff] text-center">
                  <div>
                    <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
                      A-Z
                    </div>
                    <p className="mt-4 text-sm font-bold text-[#526174]">
                      검색 결과가 없습니다.
                    </p>
                    <p className="mt-1 text-xs text-[#8a98aa]">
                      다른 검색어를 입력해보세요.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {selectedWord && selectedIndex !== null && (
        <div
          className={`fixed inset-0 z-50 grid place-items-center bg-[#182230]/35 p-4 transition-opacity duration-200 ease-out ${isModalVisible ? "opacity-100" : "opacity-0"}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="word-title"
          onMouseDown={closeWordDetail}
        >
          <div className="relative flex w-full max-w-[560px] items-center gap-3">
            {/* 좌/우 버튼 — 지금 탭(저장한 표현/학습한 표현) 안에서 이전·다음 단어로 이동 */}
            {filteredWords.length > 1 && (
              <button
                className="hidden size-11 shrink-0 place-items-center rounded-full border border-[#d5e2f3] bg-white text-lg font-bold text-[#526174] shadow-[0_6px_18px_rgba(39,92,163,0.12)] transition-all duration-150 hover:bg-[#f5f8fc] hover:scale-105 active:scale-90 sm:grid"
                type="button"
                aria-label="이전 단어"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={showPrevWord}
              >
                ‹
              </button>
            )}

            <section
              className={`w-full max-w-[500px] rounded-[18px] border border-[#bdd3f2] bg-white p-6 shadow-[0_24px_70px_rgba(23,50,87,0.2)] transition-all duration-200 ease-out ${isModalVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0"}`}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                {/* 좌/우 넘길 때 방향에 맞춰 슬라이드 아웃/인 — 닫기 버튼은 슬라이드 대상에서 빼서 항상 제자리에 고정 */}
                <div
                  className={`transition-all duration-150 ease-out ${
                    isContentVisible
                      ? "translate-x-0 opacity-100"
                      : navDirection === "next"
                        ? "-translate-x-3 opacity-0"
                        : navDirection === "prev"
                          ? "translate-x-3 opacity-0"
                          : "opacity-0"
                  }`}
                >
                  <p className="flex items-center gap-2 text-xs font-bold text-[#0868f5]">
                    회사 언어 표현
                    <span className="font-semibold text-[#9aa8ba]">
                      {selectedIndex + 1} / {filteredWords.length}
                    </span>
                  </p>
                  <h2
                    className="mt-1 text-3xl font-black tracking-[-0.05em] text-[#182230]"
                    id="word-title"
                  >
                    {selectedWord.word}
                  </h2>
                </div>
                <button
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-xl text-[#65758b] transition-all duration-150 hover:bg-[#f1f5fa] active:scale-90"
                  type="button"
                  aria-label="닫기"
                  onClick={closeWordDetail}
                >
                  ×
                </button>
              </div>
              <div
                className={`transition-all duration-150 ease-out ${
                  isContentVisible
                    ? "translate-x-0 opacity-100"
                    : navDirection === "next"
                      ? "-translate-x-3 opacity-0"
                      : navDirection === "prev"
                        ? "translate-x-3 opacity-0"
                        : "opacity-0"
                }`}
              >
                <div className="mt-6 border-t border-[#e2eaf4] pt-5">
                  <h3 className="text-sm font-extrabold text-[#0868f5]">
                    무슨 뜻이에요?
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#45556c]">
                    {selectedWord.meaning}
                  </p>
                </div>
                {selectedWord.example && (
                  <div className="mt-5 rounded-xl bg-[#f5f9ff] p-4">
                    <h3 className="text-sm font-extrabold text-[#0868f5]">
                      이렇게 써보세요
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#344054]">
                      “{selectedWord.example}”
                    </p>
                  </div>
                )}
              </div>

              {/* 모바일에서는 좌/우 버튼이 숨겨지니 모달 안에도 이전/다음 이동 수단 제공 */}
              {filteredWords.length > 1 && (
                <div className="mt-5 flex items-center justify-center gap-2 sm:hidden">
                  <button
                    className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95"
                    type="button"
                    onClick={showPrevWord}
                  >
                    ← 이전 단어
                  </button>
                  <button
                    className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#d5e2f3] text-xs font-bold text-[#526174] transition-all duration-150 hover:bg-[#f5f8fc] active:scale-95"
                    type="button"
                    onClick={showNextWord}
                  >
                    다음 단어 →
                  </button>
                </div>
              )}

              {activeTab === "completed" && (
                <button
                  className="mt-6 h-11 w-full rounded-lg bg-[#0868f5] text-sm font-bold text-white transition-all duration-150 hover:bg-[#005bd7] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
                  type="button"
                  disabled={relearnPendingId === selectedWord.id}
                  onClick={() => relearnWord(selectedWord)}
                >
                  {relearnPendingId === selectedWord.id
                    ? "처리 중..."
                    : "🔁 다시 학습할래요"}
                </button>
              )}
            </section>

            {filteredWords.length > 1 && (
              <button
                className="hidden size-11 shrink-0 place-items-center rounded-full border border-[#d5e2f3] bg-white text-lg font-bold text-[#526174] shadow-[0_6px_18px_rgba(39,92,163,0.12)] transition-all duration-150 hover:bg-[#f5f8fc] hover:scale-105 active:scale-90 sm:grid"
                type="button"
                aria-label="다음 단어"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={showNextWord}
              >
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
