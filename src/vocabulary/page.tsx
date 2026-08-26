import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import type { VocabularyStatus, VocabularyWord } from "../simulation/type";
import { getVocabulary } from "../api/vocabulary";

export const VocabularyPage = () => {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<VocabularyStatus>("saved");
  const [query, setQuery] = useState("");
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null);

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
            className={`relative min-w-[150px] px-4 py-4 text-sm font-bold transition ${activeTab === "saved" ? "text-[#0868f5] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-[#0868f5]" : "text-[#65758b]"}`}
            type="button"
            onClick={() => setActiveTab("saved")}
          >
            저장한 표현 ({savedCount})
          </button>
          <button
            className={`relative min-w-[150px] px-4 py-4 text-sm font-bold transition ${activeTab === "completed" ? "text-[#0868f5] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-[#0868f5]" : "text-[#65758b]"}`}
            type="button"
            onClick={() => setActiveTab("completed")}
          >
            확인한 표현 ({completedCount})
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
                    : "확인 완료한 표현"}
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
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredWords.map((word) => (
                    <article
                      className="group relative flex min-h-[210px] flex-col rounded-xl border border-[#d5e2f3] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(39,92,163,0.1)]"
                      key={word.id}
                    >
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
                      <button
                        className="mt-auto pt-4 text-right text-xs font-extrabold text-[#0868f5]"
                        type="button"
                        onClick={() => setSelectedWord(word)}
                      >
                        자세히 보기 →
                      </button>
                    </article>
                  ))}
                </div>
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

      {selectedWord && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#182230]/35 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="word-title"
          onMouseDown={() => setSelectedWord(null)}
        >
          <section
            className="w-full max-w-[500px] rounded-[18px] border border-[#bdd3f2] bg-white p-6 shadow-[0_24px_70px_rgba(23,50,87,0.2)]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-[#0868f5]">
                  회사 언어 표현
                </p>
                <h2
                  className="mt-1 text-3xl font-black tracking-[-0.05em] text-[#182230]"
                  id="word-title"
                >
                  {selectedWord.word}
                </h2>
              </div>
              <button
                className="grid size-8 place-items-center rounded-lg text-xl text-[#65758b] hover:bg-[#f1f5fa]"
                type="button"
                aria-label="닫기"
                onClick={() => setSelectedWord(null)}
              >
                ×
              </button>
            </div>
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
            <button
              className="mt-6 h-11 w-full rounded-lg bg-[#0868f5] text-sm font-bold text-white"
              type="button"
              onClick={() => setSelectedWord(null)}
            >
              확인했어요
            </button>
          </section>
        </div>
      )}
    </main>
  );
};
