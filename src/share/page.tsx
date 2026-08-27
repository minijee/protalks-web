import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  getPublicResult,
  type MailContact,
  type PublicResultResponse,
} from "../api/share";
import {
  scoreLabels,
  deriveType,
  tierMeta,
  HighlightedText,
  themeStyles,
} from "../simulation/result/page";
import { RadarChart } from "../components/RadarChart";
import logo from "../assets/logo-large.png";

const VOCAB_PREVIEW_COUNT = 3;

const formatContacts = (contacts: MailContact[]) =>
  contacts.map((c) => c.name || c.email).join(", ");

const scrollToSection = (id: string) => {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
};

// 잘한 점 / 아쉬웠던 점 — result 페이지의 IndividualEvaluationCard와 동일한 시각 언어를 재사용
// (단, 공유 페이지 데이터에는 개별 점수(scores)가 없으므로 "평가 목록" 서브섹션은 제외)
const HighlightsCard = ({
  icon,
  title,
  theme,
  highlights,
  improvements,
}: {
  icon: string;
  title: string;
  theme: "green" | "amber";
  highlights: string[];
  improvements: string[];
}) => {
  if (highlights.length === 0 && improvements.length === 0) return null;
  const styles = themeStyles[theme];

  return (
    <section className={`rounded-xl border p-5 ${styles.section}`}>
      <div className="flex items-center gap-2">
        <span
          className={`grid size-8 place-items-center rounded-full text-sm ${styles.iconBg}`}
        >
          {icon}
        </span>
        <h2 className={`text-sm font-extrabold ${styles.heading}`}>{title}</h2>
      </div>

      <div className="mt-4 grid">
        {highlights.length > 0 && (
          <div>
            <h3
              className={`flex items-center gap-1.5 text-base font-extrabold ${styles.subheading}`}
            >
              <span>✓</span> 잘한 점
            </h3>
            <ul className="mt-2 grid gap-2">
              {highlights.map((item, index) => (
                <li
                  className={`flex gap-2 text-sm leading-5 ${styles.text}`}
                  key={index}
                >
                  <span className={`mt-0.5 ${styles.bullet}`}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {improvements.length > 0 && (
          <div
            className={
              highlights.length > 0
                ? "mt-5 border-t border-[rgba(0,0,0,0.08)] pt-5"
                : ""
            }
          >
            <h3
              className={`flex items-center gap-1.5 text-base font-extrabold ${styles.subheading}`}
            >
              <span>💡</span> 조금 아쉬웠던 점
            </h3>
            <ul className="mt-2 grid gap-2">
              {improvements.map((item, index) => (
                <li
                  className={`flex gap-2 text-sm leading-5 ${styles.text}`}
                  key={index}
                >
                  <span className={`mt-0.5 ${styles.bullet}`}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

export const SharePage = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<PublicResultResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 총점 카운트업 애니메이션(원형 게이지) — result 페이지와 동일한 연출
  const [displayedScore, setDisplayedScore] = useState(0);

  useEffect(() => {
    if (!token) {
      setError("잘못된 공유 링크예요.");
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await getPublicResult(token);
        if (!cancelled) setResult(res);
      } catch {
        if (!cancelled) setError("존재하지 않거나 만료된 공유 링크예요.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const totalScoreForAnimation = result?.overall.totalScore ?? 0;

  useEffect(() => {
    if (!result) return;
    setDisplayedScore(0);
    const duration = 900;
    const start = performance.now();
    let frameId: number;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayedScore(Math.round(eased * totalScoreForAnimation));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [result, totalScoreForAnimation]);

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f9ff] p-4 text-center text-sm font-semibold text-[#8a98aa]">
        결과를 불러오는 중이에요...
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f9ff] p-4 text-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#182230]">
            {error || "결과를 찾을 수 없어요"}
          </h1>
          <button
            className="mt-6 h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white transition hover:bg-[#005bd7]"
            type="button"
            onClick={() => navigate("/login")}
          >
            ProTalks 체험하러 가기
          </button>
        </div>
      </main>
    );
  }

  const type = deriveType(result.overall.scores, result.overall.totalScore);
  const tier = tierMeta[type.tier];
  const vocabList = result.overall.vocabSuggestions ?? [];
  const vocabPreview = vocabList.slice(0, VOCAB_PREVIEW_COUNT);
  const vocabRemaining = vocabList.length - vocabPreview.length;
  const counterpartInitial = (
    result.chatSummary?.counterpartRole?.trim()?.[0] || "AI"
  ).toUpperCase();

  // 스크롤이 긴 페이지라 원하는 섹션으로 바로 이동할 수 있는 미니 내비게이션 —
  // 실제 존재하는 섹션만 노출
  const navItems = [
    { id: "section-score", label: "점수" },
    ...(result.mailSummary ? [{ id: "section-mail", label: "메일" }] : []),
    ...(result.chatSummary ? [{ id: "section-chat", label: "채팅" }] : []),
    { id: "section-expression", label: "표현 분석" },
    { id: "section-vocab", label: "단어 학습" },
  ];

  return (
    <main className="min-h-screen bg-[#f5f9ff] p-4 sm:p-8">
      <div className="mx-auto w-full max-w-[840px]">
        {/* 섹션 이동 미니 내비게이션 — 카드와 별도로 sticky 처리해서 스크롤해도 항상 접근 가능 */}
        <nav className="sticky top-3 z-20 mb-4 flex flex-wrap items-center justify-center gap-1 rounded-full border border-[#d5e2f3] bg-white/90 p-1.5 shadow-[0_8px_20px_rgba(39,92,163,0.08)] backdrop-blur">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="rounded-full px-3 py-1.5 text-xs font-bold text-[#526174] transition hover:bg-[#eaf3ff] hover:text-[#0868f5]"
              onClick={() => scrollToSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <section className="w-full overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
          <header className="flex items-center justify-between gap-3 border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-5 sm:px-7">
            <div>
              <p className="text-xs font-bold text-[#0868f5]">공유된 결과</p>
              <h1 className="mt-0.5 text-xl font-extrabold tracking-[-0.04em] text-[#182230]">
                친구의 회사 언어 유형 리포트
              </h1>
            </div>
            <img
              src={logo}
              alt="ProTalks"
              className="h-7 w-auto shrink-0 object-contain sm:h-8"
            />
          </header>

          <div className="grid gap-5 p-5 sm:p-7">
            {/* 총점 + 유형(강조) + 레이더 차트 */}
            <section
              id="section-score"
              className={`relative isolate scroll-mt-20 overflow-hidden rounded-xl border border-[#d5e2f3] bg-[linear-gradient(160deg,var(--tw-gradient-stops))] ${tier.glowClass} p-6 sm:p-7`}
            >
              <div className="pointer-events-none absolute top-0 right-0 h-36 w-36 rounded-bl-full bg-white/40" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-white/40" />

              <div className="relative grid gap-5 sm:grid-cols-[0.9fr_1.1fr] sm:items-center">
                <div className="text-center sm:text-left">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold tracking-[-0.01em] ${tier.badgeClass}`}
                  >
                    {tier.label}
                  </span>

                  {/* 총점 — result 페이지와 동일한 원형 게이지 + 카운트업 애니메이션 */}
                  <div className="relative mx-auto mt-3 grid size-28 place-items-center sm:mx-0">
                    <svg
                      className="absolute inset-0 -rotate-90"
                      viewBox="0 0 100 100"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#e7eef8"
                        strokeWidth="8"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#0868f5"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 42}
                        strokeDashoffset={
                          2 * Math.PI * 42 * (1 - displayedScore / 100)
                        }
                        style={{
                          transition: "stroke-dashoffset 900ms ease-out",
                        }}
                      />
                    </svg>
                    <div className="flex flex-col items-center">
                      <strong className="text-3xl leading-none font-black tracking-[-0.05em] text-[#0868f5] tabular-nums">
                        {displayedScore}
                      </strong>
                      <span className="mt-1 text-sm font-bold text-[#344054]">
                        / 100
                      </span>
                    </div>
                  </div>

                  {/* 유형 강조 카드 — result 페이지와 동일하게 ring + shimmer(마스터 등급) 적용 */}
                  <div
                    className={`relative mt-4 overflow-hidden rounded-2xl border-2 bg-white p-4 shadow-[0_10px_26px_rgba(53,91,145,0.12)] ${tier.ringClass}`}
                  >
                    {type.tier === "advanced" && (
                      <div className="pointer-events-none absolute inset-0">
                        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2.6s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent_20%,rgba(255,214,102,0.4)_50%,transparent_80%)]" />
                      </div>
                    )}
                    <div className="relative text-4xl leading-none">
                      {type.emoji}
                    </div>
                    <p className="relative mt-2 text-lg font-black tracking-[-0.02em] break-keep text-[#182230]">
                      {type.title}
                    </p>
                    <p className="relative mt-1 text-sm leading-6 break-keep text-[#65758b]">
                      <HighlightedText text={type.description} />
                    </p>
                  </div>

                  <style>{`
                    @keyframes shimmer {
                      0% { transform: translateX(-100%); }
                      100% { transform: translateX(100%); }
                    }
                  `}</style>
                </div>

                <div className="grid place-items-center">
                  <div className="aspect-square w-full max-w-[280px]">
                    <RadarChart
                      scores={result.overall.scores}
                      labels={scoreLabels}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 종합 피드백 — result 페이지와 동일한 아이콘/배지 구성 */}
            {result.overall.feedback && (
              <section className="rounded-xl border border-[#d5e2f3] bg-[#fbfdff] p-5 sm:p-6">
                <div className="flex gap-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#eaf3ff] text-2xl">
                    🤖
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#0868f5]">
                        AI 종합 피드백
                      </h2>
                      <span className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[11px] font-bold text-[#1769d2]">
                        {type.emoji} {type.title}
                      </span>
                    </div>
                    <p className="mt-2.5 text-base leading-7 font-medium text-[#374357]">
                      <HighlightedText text={result.overall.feedback} />
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 메일 시뮬레이션 요약 */}
            {result.mailSummary && (
              <section
                id="section-mail"
                className="scroll-mt-20 rounded-xl border border-[#d5e2f3] bg-white p-6"
              >
                <p className="text-xs font-bold text-[#0868f5]">
                  메일 시뮬레이션 · {result.mailSummary.scenarioTitle}
                </p>
                <p className="mt-1 text-sm leading-5 text-[#65758b]">
                  {result.mailSummary.situationSummary}
                </p>

                {/* 실제 메일창처럼 헤더 필드(받는사람~제목)와 본문을 하나의 창 안에서 구분 */}
                {(result.mailSummary.recipients.length > 0 ||
                  result.mailSummary.references.length > 0 ||
                  result.mailSummary.hiddenReferences.length > 0 ||
                  result.mailSummary.mailTitle ||
                  result.mailSummary.mailBody) && (
                  <div className="mt-4 overflow-hidden rounded-lg border border-[#e2eaf4]">
                    <div className="divide-y divide-[#e2eaf4] bg-[#fbfdff]">
                      {result.mailSummary.recipients.length > 0 && (
                        <div className="flex gap-3 px-4 py-2.5 text-xs">
                          <span className="w-16 shrink-0 font-bold text-[#8a98aa]">
                            받는사람
                          </span>
                          <span className="text-[#344054]">
                            {formatContacts(result.mailSummary.recipients)}
                          </span>
                        </div>
                      )}
                      {result.mailSummary.references.length > 0 && (
                        <div className="flex gap-3 px-4 py-2.5 text-xs">
                          <span className="w-16 shrink-0 font-bold text-[#8a98aa]">
                            참조
                          </span>
                          <span className="text-[#344054]">
                            {formatContacts(result.mailSummary.references)}
                          </span>
                        </div>
                      )}
                      {result.mailSummary.hiddenReferences.length > 0 && (
                        <div className="flex gap-3 px-4 py-2.5 text-xs">
                          <span className="w-16 shrink-0 font-bold text-[#8a98aa]">
                            숨은참조
                          </span>
                          <span className="text-[#344054]">
                            {formatContacts(
                              result.mailSummary.hiddenReferences,
                            )}
                          </span>
                        </div>
                      )}
                      {result.mailSummary.mailTitle && (
                        <div className="flex gap-3 px-4 py-3">
                          <span className="w-16 shrink-0 text-xs font-bold text-[#8a98aa]">
                            제목
                          </span>
                          <span className="text-sm font-bold text-[#182230]">
                            {result.mailSummary.mailTitle}
                          </span>
                        </div>
                      )}
                    </div>
                    {result.mailSummary.mailBody && (
                      <p className="max-h-[420px] overflow-y-auto bg-white p-5 text-sm leading-7 whitespace-pre-wrap text-[#374357]">
                        {result.mailSummary.mailBody}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 grid gap-4">
                  <HighlightsCard
                    icon="✉️"
                    title="메일 개별 평가"
                    theme="green"
                    highlights={result.mail.highlights}
                    improvements={result.mail.improvements}
                  />
                </div>
              </section>
            )}

            {/* 채팅 시뮬레이션 요약 — 실제 채팅 화면과 비슷하게 말풍선 구성 */}
            {result.chatSummary && (
              <section
                id="section-chat"
                className="scroll-mt-20 rounded-xl border border-[#d5e2f3] bg-white p-6"
              >
                <p className="text-xs font-bold text-[#0868f5]">
                  채팅 시뮬레이션 · {result.chatSummary.scenarioTitle}
                  {result.chatSummary.counterpartRole &&
                    ` (상대: ${result.chatSummary.counterpartRole})`}
                </p>
                <p className="mt-1 text-sm leading-5 text-[#65758b]">
                  {result.chatSummary.situationSummary}
                </p>

                {result.chatSummary.transcript.length > 0 && (
                  <div className="mt-4 flex max-h-[480px] flex-col gap-2.5 overflow-y-auto rounded-lg border border-[#e2eaf4] bg-[#eef3fb] p-4">
                    {result.chatSummary.transcript.map((message, i) => {
                      const isUser = message.role === "user";
                      return (
                        <div
                          key={i}
                          className={`flex items-end gap-2 ${isUser ? "flex-row-reverse" : ""}`}
                        >
                          {!isUser && (
                            <div className="grid size-6 shrink-0 place-items-center rounded-full border border-[#d8e3f1] bg-white text-[10px] font-bold text-[#526174]">
                              {counterpartInitial}
                            </div>
                          )}
                          <p
                            className={`max-w-[78%] px-3.5 py-2.5 text-xs leading-5 ${
                              isUser
                                ? "rounded-2xl rounded-br-md bg-[#0868f5] text-white"
                                : "rounded-2xl rounded-bl-md border border-[#d8e3f1] bg-white text-[#344054] shadow-[0_1px_2px_rgba(30,60,110,0.06)]"
                            }`}
                          >
                            {message.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 grid gap-4">
                  <HighlightsCard
                    icon="💬"
                    title="채팅 개별 평가"
                    theme="amber"
                    highlights={result.chat.highlights}
                    improvements={result.chat.improvements}
                  />
                </div>
              </section>
            )}

            {/* 시뮬레이션 속 표현 분석 — 결과 페이지와 동일한 디자인 */}
            <section
              id="section-expression"
              className="scroll-mt-20 rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0868f5]">
                    시뮬레이션 속 표현 분석
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                    이렇게 말하면 더 회사답게 들려요
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#8a98aa]">
                  사용한 표현을 바탕으로 분석했어요
                </span>
              </div>

              {(result.overall.expressionSuggestions?.length ?? 0) > 0 ? (
                <div className="mt-5 grid gap-3">
                  {result.overall
                    .expressionSuggestions!.slice(0, 5)
                    .map((expression, index) => (
                      <article
                        className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4"
                        key={`${expression.original}-${index}`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                          <span className="rounded-md bg-[#f1f3f6] px-2.5 py-1.5 text-[#69778a] line-through decoration-[#a7b1be]">
                            {expression.original}
                          </span>
                          <span className="text-[#8a98aa]">→</span>
                          <span className="rounded-md bg-[#eaf3ff] px-2.5 py-1.5 text-[#0868f5]">
                            {expression.suggestion}
                          </span>
                        </div>
                        <p className="mt-3 text-[13px] leading-5 text-[#59677a]">
                          {expression.reason}
                        </p>
                      </article>
                    ))}
                </div>
              ) : (
                <p className="mt-5 text-sm text-[#8a98aa]">
                  이번 시뮬레이션에서는 따로 제안할 표현이 없었어요. 이미 충분히
                  공적인 표현을 잘 쓰셨네요!
                </p>
              )}
            </section>

            {/* 시뮬레이션 속 단어 학습 — 결과 페이지와 동일한 디자인, 미리보기 3개만 */}
            <section
              id="section-vocab"
              className="scroll-mt-20 rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0868f5]">
                    시뮬레이션 속 단어 학습
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                    새로 배운 공적 단어들
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#8a98aa]">
                  내 단어장에 자동으로 저장돼요
                </span>
              </div>

              {vocabPreview.length > 0 ? (
                <>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {vocabPreview.map((vocab, index) => (
                      <article
                        className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4"
                        key={`${vocab.suggestion}-${index}`}
                      >
                        <span className="inline-block rounded-lg bg-[#eaf3ff] px-3 py-1.5 text-base font-extrabold text-[#0868f5]">
                          {vocab.suggestion}
                        </span>
                        <p className="mt-2 text-[11px] font-semibold text-[#9aa8ba]">
                          평소 표현: {vocab.original}
                        </p>
                        <p className="mt-2 text-[13px] leading-5 font-bold text-[#344054]">
                          {vocab.definition}
                        </p>
                      </article>
                    ))}
                  </div>
                  {vocabRemaining > 0 && (
                    <p className="mt-4 text-center text-xs font-semibold text-[#8a98aa]">
                      +{vocabRemaining}개 단어 더 배웠어요 — 직접 체험하고 전체
                      단어장을 확인해보세요
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-5 text-sm text-[#8a98aa]">
                  이번 시뮬레이션에서는 따로 배울 단어가 없었어요. 이미 충분히
                  공적인 단어를 잘 쓰셨네요!
                </p>
              )}
            </section>
          </div>

          <footer className="border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-6 text-center sm:px-7">
            <p className="text-sm font-bold text-[#344054]">
              나도 이런 리포트를 받아볼 수 있을까요?
            </p>
            <p className="mt-1 text-xs text-[#7b899c]">
              메일·채팅 시뮬레이션을 체험하고 나만의 회사 언어 유형을
              확인해보세요.
            </p>
            <button
              className="mt-4 h-11 w-full rounded-lg bg-[#0868f5] text-sm font-bold text-white transition hover:bg-[#005bd7] sm:w-auto sm:px-8"
              type="button"
              onClick={() => navigate("/login")}
            >
              ProTalks 체험하러 가기
            </button>
          </footer>
        </section>
      </div>
    </main>
  );
};
