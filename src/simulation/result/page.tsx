import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import html2canvas from "html2canvas-pro";
import type { Evaluation, EvaluationScores } from "../type";
import type { SimulationSubmitResponse } from "../../api/simulation";

interface LocationState {
  result?: SimulationSubmitResponse;
}

export const scoreLabels: {
  key: keyof EvaluationScores;
  label: string;
  icon: string;
}[] = [
  { key: "appropriateness", label: "상황 적합성", icon: "🧩" },
  { key: "politeness", label: "정중성", icon: "🌷" },
  { key: "business_expression", label: "공적 표현력", icon: "🗂️" },
  { key: "context_fit", label: "맥락 이해도", icon: "🎯" },
  { key: "content_delivery", label: "내용 전달력", icon: "📌" },
];

// 5개 점수 영역 중 최고점을 "성향"으로, 총점 구간을 "실력 등급"으로 삼아
// 회사 언어 유형을 재미있게 분류(프론트에서만 계산, 서버 값 아님) — 5성향 x 3등급 = 15유형
type ScoreTier = "beginner" | "intermediate" | "advanced";

const getScoreTier = (totalScore: number): ScoreTier => {
  if (totalScore >= 85) return "advanced";
  if (totalScore >= 60) return "intermediate";
  return "beginner";
};

// 등급 배지에 쓰는 라벨/색상 — 결과 카드 상단에서 "지금 내 실력이 어느 정도인지"를 한눈에 보여줌
export const tierMeta: Record<
  ScoreTier,
  { label: string; badgeClass: string; glowClass: string; ringClass: string }
> = {
  beginner: {
    label: "🌱 연습생 등급",
    badgeClass: "bg-[#eef2f7] text-[#5d6b7e]",
    glowClass: "from-[#f4f7fb] via-white to-[#eef2f7]",
    ringClass: "border-[#dbe3ee]",
  },
  intermediate: {
    label: "⭐ 숙련자 등급",
    badgeClass: "bg-[#eaf3ff] text-[#0868f5]",
    glowClass: "from-[#eaf3ff] via-white to-[#dceaff]",
    ringClass: "border-[#bcd8ff]",
  },
  advanced: {
    label: "👑 마스터 등급",
    badgeClass: "bg-[#fff2d9] text-[#a9760f]",
    glowClass: "from-[#fff8e6] via-white to-[#ffedbb]",
    ringClass: "border-[#f4d78a]",
  },
};

const typeMatrix: Record<
  keyof EvaluationScores,
  Record<ScoreTier, { emoji: string; title: string; description: string }>
> = {
  context_fit: {
    beginner: {
      emoji: "🌱",
      title: "조율 연습생",
      description:
        "상황 파악까지는 좋아요! 상대방에 맞는 대안 제안은 조금 더 연습하면 자연스러워질 거예요.",
    },
    intermediate: {
      emoji: "🎯",
      title: "명확한 조율형",
      description:
        "상황의 핵심을 빠르게 파악하고 상대방과의 관계에 맞는 대안을 제안하는 유형이에요.",
    },
    advanced: {
      emoji: "👑",
      title: "조율의 달인",
      description:
        "상황을 정확히 꿰뚫어보고 관계와 맥락까지 고려한 완벽한 대안을 제시하는 고수예요.",
    },
  },
  politeness: {
    beginner: {
      emoji: "🌼",
      title: "배려 연습생",
      description:
        "예의를 지키려는 마음은 확실해요. 조금만 더 다듬으면 훨씬 편안한 인상을 줄 수 있어요.",
    },
    intermediate: {
      emoji: "🌷",
      title: "다정한 배려형",
      description:
        "예의와 존중을 잃지 않으면서 상대방을 편안하게 만드는 유형이에요.",
    },
    advanced: {
      emoji: "💐",
      title: "배려의 정석",
      description:
        "상대를 배려하는 태도가 몸에 배어 있어, 누구와도 편안하고 품격 있는 소통이 가능한 고수예요.",
    },
  },
  business_expression: {
    beginner: {
      emoji: "📄",
      title: "격식 연습생",
      description:
        "공적인 표현을 시도하는 게 눈에 보여요! 조금 더 다양한 격식체를 익히면 훨씬 능숙해질 거예요.",
    },
    intermediate: {
      emoji: "🗂️",
      title: "정돈된 격식형",
      description: "공적인 어휘와 격식을 능숙하게 다루는 유형이에요.",
    },
    advanced: {
      emoji: "🏆",
      title: "격식의 대가",
      description:
        "고급 공적 표현과 격식을 자유자재로 구사하는, 누가 봐도 프로다운 유형이에요.",
    },
  },
  content_delivery: {
    beginner: {
      emoji: "✏️",
      title: "전달 연습생",
      description:
        "하고 싶은 말은 담겨 있어요! 조금 더 논리적인 순서로 정리하면 훨씬 명료해질 거예요.",
    },
    intermediate: {
      emoji: "📌",
      title: "명확한 전달형",
      description: "핵심 내용을 논리적이고 명료하게 전달하는 유형이에요.",
    },
    advanced: {
      emoji: "📢",
      title: "전달의 마스터",
      description:
        "복잡한 내용도 군더더기 없이 핵심만 콕 집어 전달하는 커뮤니케이션 고수예요.",
    },
  },
  appropriateness: {
    beginner: {
      emoji: "🧭",
      title: "저격 연습생",
      description:
        "미션의 방향은 잘 잡았어요! 조금 더 구체적으로 담아내면 완벽한 답변이 될 거예요.",
    },
    intermediate: {
      emoji: "🧩",
      title: "핵심 저격형",
      description:
        "상황의 목적과 미션을 정확히 파악하고 필요한 내용을 담아내는 유형이에요.",
    },
    advanced: {
      emoji: "🎖️",
      title: "저격의 신",
      description:
        "상황의 목적을 한 치의 오차 없이 파악하고, 미션의 모든 요소를 완벽하게 담아내는 유형이에요.",
    },
  },
};

export const deriveType = (scores: EvaluationScores, totalScore: number) => {
  let bestKey = scoreLabels[0].key;
  let bestScore = -1;
  for (const { key } of scoreLabels) {
    if (scores[key] > bestScore) {
      bestScore = scores[key];
      bestKey = key;
    }
  }
  const tier = getScoreTier(totalScore);
  return { ...typeMatrix[bestKey][tier], tier };
};

// 텍스트 안의 "쌍따옴표로 감싼 표현"을 형광펜처럼 강조해서 보여주는 컴포넌트.
export const HighlightedText = ({
  text,
  color = "#0868f5",
}: {
  text: string;
  color?: string;
}) => {
  const parts = text.split(/("[^"]+")/g);
  return (
    <>
      {parts.map((part, index) => {
        const match = part.match(/^"([^"]+)"$/);
        if (!match) return <span key={index}>{part}</span>;
        return (
          <strong
            key={index}
            className="font-extrabold underline decoration-2 underline-offset-2"
            style={{ color, textDecorationColor: `${color}55` }}
          >
            {match[1]}
          </strong>
        );
      })}
    </>
  );
};

// 표현 분석/단어 학습처럼 아래쪽에 있는 섹션을, 스크롤해서 화면에 들어오는 순간
// 순차적으로 페이드인시키기 위한 래퍼(IntersectionObserver 기반, 한 번 보이면 재실행 안 함)
const FadeInSection = ({
  children,
  forceVisible = false,
}: {
  children: ReactNode;
  forceVisible?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 이미지 저장 시(forceVisible)에는 transition 없이 즉시 보이는 상태로 전환해,
  // 아직 스크롤로 노출되지 않은 섹션도 캡처에 그대로 포함되도록 함
  const shown = visible || forceVisible;
  return (
    <div
      ref={ref}
      className={`${
        forceVisible
          ? ""
          : "transition-[opacity,transform] duration-700 ease-out"
      } ${shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
    >
      {children}
    </div>
  );
};

export const SimulationResultPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const result = (state as LocationState | null)?.result;
  const [copied, setCopied] = useState(false);
  // 결과 화면을 이미지로 다운로드하는 기능(2026-08-27) — 캡처 대상(헤더+본문, 버튼이 있는 footer는 제외)을
  // 가리키는 ref. footer를 제외하는 이유는 "다운로드"/"공유" 버튼 자체가 이미지에 찍히는 건 어색하기 때문.
  const captureRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // 영역별 평가 그래프가 0에서 실제 점수까지 차오르는 효과, 총점 숫자가 카운트업되는 효과(2026-08-27)
  const [barsFilled, setBarsFilled] = useState(false);
  const [displayedScore, setDisplayedScore] = useState(0);

  const evaluationForAnimation =
    result?.paired && result.evaluation ? result.evaluation : undefined;
  const totalScoreForAnimation =
    evaluationForAnimation?.overall.totalScore ?? 0;

  useEffect(() => {
    if (!evaluationForAnimation) return;
    setBarsFilled(false);
    const barTimer = window.setTimeout(() => setBarsFilled(true), 200);
    return () => window.clearTimeout(barTimer);
  }, [evaluationForAnimation]);

  useEffect(() => {
    if (!evaluationForAnimation) return;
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
  }, [evaluationForAnimation, totalScoreForAnimation]);

  // 메일/채팅 둘 다 끝나야 평가가 생성되므로, 짝이 아직 안 맞았으면(paired:false) 결과가 없는 게 정상
  if (!result?.paired || !result.evaluation) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 text-center sm:p-8">
        <div className="max-w-md">
          <h1 className="text-xl font-extrabold text-[#182230]">
            아직 최종 평가가 준비되지 않았어요
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#65758b]">
            {result?.message ||
              "메일 시뮬레이션과 채팅 시뮬레이션을 모두 완료해야 결과가 생성돼요."}
          </p>
          <button
            className="mt-6 h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white transition hover:bg-[#005bd7]"
            type="button"
            onClick={() => navigate("/simulation/email/topic")}
          >
            시뮬레이션 시작하기
          </button>
        </div>
      </main>
    );
  }

  const { evaluation, shareToken } = result;
  const type = deriveType(
    evaluation.overall.scores,
    evaluation.overall.totalScore,
  );
  const tier = tierMeta[type.tier];
  const shareUrl = shareToken
    ? `${window.location.origin}/share/${shareToken}`
    : null;

  const copyShareLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  // 현재 결과 화면을 그대로 캡처해서 PNG로 다운로드 (2026-08-27)
  const downloadAsImage = async () => {
    if (!captureRef.current || isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      // isDownloading이 반영되어 FadeInSection들이 강제로 보이는 상태로
      // 리렌더링/페인트될 때까지 두 프레임 기다린 뒤 캡처
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const canvas = await html2canvas(captureRef.current, {
        backgroundColor: "#ffffff",
        scale: 2, // 고해상도로 저장(레티나 디스플레이에서도 흐릿하지 않게)
        useCORS: true,
      });
      const link = document.createElement("a");
      link.download = `protalks-${type.title}-${evaluation.overall.totalScore}점.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("이미지 저장 실패:", err);
      setDownloadError("이미지 저장 중 문제가 발생했어요. 다시 시도해주세요.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f9ff] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[1080px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        {/* 이미지 다운로드 캡처 대상 — 버튼이 있는 footer는 이미지에 안 찍히도록 여기서 제외 */}
        <div ref={captureRef} className="bg-white">
          <header className="flex min-h-16 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-3 sm:px-7">
            <div>
              <p className="text-[13px] font-bold text-[#0868f5]">
                시뮬레이션 완료
              </p>
              <h1 className="mt-0.5 text-base font-extrabold text-[#182230]">
                나의 회사 언어 유형 리포트
              </h1>
            </div>
            <button
              className="rounded-lg border border-[#cfdaea] bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#526174] transition-[background-color,transform] duration-150 hover:bg-[#f5f8fc] active:scale-90 disabled:opacity-40"
              type="button"
              disabled={!shareUrl}
              onClick={copyShareLink}
            >
              {copied ? "링크 복사됨 ✓" : "결과 공유 ↗"}
            </button>
          </header>

          <div className="grid gap-5 p-5 sm:p-7">
            <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
              {/* 나의 회사 언어 유형 — 재미 포인트라 눈에 띄게 표현하되, 박스는 컴팩트하게 */}
              <section
                className={`relative isolate overflow-hidden rounded-xl border border-[#d5e2f3] bg-[linear-gradient(160deg,var(--tw-gradient-stops))] ${tier.glowClass} p-5 text-center`}
              >
                <div className="absolute top-0 right-0 h-28 w-28 rounded-bl-full bg-white/40" />
                <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-white/40" />

                <span
                  className={`relative inline-block rounded-full px-3 py-1 text-xs font-extrabold tracking-[-0.01em] ${tier.badgeClass}`}
                >
                  {tier.label}
                </span>

                <p className="relative mt-3 text-base font-bold tracking-[-0.01em] text-[#5d6b7e]">
                  나의 회사 언어 점수는?
                </p>

                {/* 총점 — 막대 대신 원형 게이지로 표현해서 "결과 공개"하는 느낌을 살림 (컴팩트 사이즈) */}
                <div className="relative mx-auto mt-2 grid size-28 place-items-center">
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
                      style={{ transition: "stroke-dashoffset 900ms ease-out" }}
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

                {/* 유형 하이라이트 — 박스를 한 번 더 컴팩트하게(패딩/이모지/여백 축소).
                    마스터 등급일 때만 테두리에 은은한 반짝임(shimmer)을 더해 최상위 등급의 특별함을 강조 */}
                <div
                  className={`relative mt-3 overflow-hidden rounded-2xl border-2 bg-white p-4 shadow-[0_10px_26px_rgba(53,91,145,0.12)] ${tier.ringClass}`}
                >
                  {type.tier === "advanced" && (
                    <div className="pointer-events-none absolute inset-0">
                      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2.6s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent_20%,rgba(255,214,102,0.4)_50%,transparent_80%)]" />
                    </div>
                  )}
                  <div className="relative animate-[popIn_0.5s_cubic-bezier(0.34,1.56,0.64,1)_both] text-4xl leading-none sm:text-5xl">
                    {type.emoji}
                  </div>
                  <p className="relative mt-2 text-lg font-black tracking-[-0.02em] break-keep text-[#182230] sm:text-xl">
                    {type.title}
                  </p>
                  <p className="relative mt-1 text-base leading-6 break-keep text-[#65758b]">
                    <HighlightedText text={type.description} />
                  </p>
                </div>

                <style>{`
                  @keyframes popIn {
                    0% { opacity: 0; transform: scale(0.6); }
                    100% { opacity: 1; transform: scale(1); }
                  }
                  @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                  }
                `}</style>
              </section>

              {/* 영역별 평가 (종합 5개 기준) */}
              <section className="rounded-xl border border-[#d5e2f3] bg-white p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#0868f5]">
                    영역별 평가
                  </h2>
                  <span className="text-sm font-semibold text-[#8a98aa]">
                    총 {scoreLabels.length}개 영역
                  </span>
                </div>
                <div className="mt-6 grid gap-4">
                  {scoreLabels.map(({ key, label, icon }, index) => (
                    <div key={key}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-[#344054]">
                          <span aria-hidden="true">{icon}</span>
                          {label}
                        </span>
                        <span className="text-[13px] font-extrabold text-[#526174]">
                          <strong className="text-[#0868f5]">
                            {evaluation.overall.scores[key]}
                          </strong>{" "}
                          / 100
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#e7eef8]">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-[#1780ff] to-[#005de9] transition-[width] duration-[1000ms] ease-out"
                          style={{
                            width: barsFilled
                              ? `${evaluation.overall.scores[key]}%`
                              : "0%",
                            transitionDelay: `${index * 110}ms`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* AI 종합 피드백 */}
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
                    <HighlightedText text={evaluation.overall.feedback} />
                  </p>
                </div>
              </div>
            </section>

            {/* 메일 개별 평가 / 채팅 개별 평가 */}
            <div className="grid gap-5 md:grid-cols-2">
              <IndividualEvaluationCard
                title="메일 개별 평가"
                icon="✉️"
                theme="green"
                block={evaluation.mail}
                animate={barsFilled}
              />
              <IndividualEvaluationCard
                title="채팅 개별 평가"
                icon="💬"
                theme="amber"
                block={evaluation.chat}
                animate={barsFilled}
              />
            </div>

            {/* 시뮬레이션 속 표현 분석 — 스크롤해서 화면에 들어올 때 페이드인 */}
            <FadeInSection forceVisible={isDownloading}>
              <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-[#0868f5]">
                      시뮬레이션 속 표현 분석
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                      이렇게 말하면 더 회사답게 들려요
                    </h2>
                  </div>
                  <span className="text-[13px] font-semibold text-[#8a98aa]">
                    사용한 표현을 바탕으로 분석했어요
                  </span>
                </div>

                {evaluation.overall.expressionSuggestions?.length > 0 ? (
                  <div className="mt-5 grid gap-3">
                    {evaluation.overall.expressionSuggestions
                      .slice(0, 5)
                      .map((expression, index) => (
                        <article
                          className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4 transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(53,91,145,0.1)]"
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
                          <p className="mt-3 text-sm leading-5 text-[#59677a]">
                            <HighlightedText text={expression.reason} />
                          </p>
                        </article>
                      ))}
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-[#8a98aa]">
                    이번 시뮬레이션에서는 따로 제안할 표현이 없었어요. 이미
                    충분히 공적인 표현을 잘 쓰셨네요!
                  </p>
                )}
              </section>
            </FadeInSection>

            {/* 시뮬레이션 속 단어 학습 — 단어 단위 교정만, 내 단어장에도 자동 저장됨 / 스크롤 페이드인 */}
            <FadeInSection forceVisible={isDownloading}>
              <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-[#0868f5]">
                      시뮬레이션 속 단어 학습
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                      오늘 새로 배운 공적 단어들
                    </h2>
                  </div>
                  <span className="text-[13px] font-semibold text-[#8a98aa]">
                    내 단어장에 자동으로 저장됐어요
                  </span>
                </div>

                {evaluation.overall.vocabSuggestions?.length > 0 ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {evaluation.overall.vocabSuggestions.map((vocab, index) => (
                      <article
                        className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-5 transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(53,91,145,0.1)]"
                        key={`${vocab.suggestion}-${index}`}
                      >
                        <span className="inline-block rounded-lg bg-[#eaf3ff] px-3 py-1.5 text-lg font-extrabold text-[#0868f5]">
                          {vocab.suggestion}
                        </span>
                        <p className="mt-4 text-sm font-semibold text-[#9aa8ba]">
                          평소 표현: {vocab.original}
                        </p>
                        <p className="mt-5 text-base leading-6 font-bold text-[#344054]">
                          {vocab.definition}
                        </p>
                        <p className="mt-3 text-sm leading-6 text-[#59677a]">
                          {vocab.reason}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-[#8a98aa]">
                    이번 시뮬레이션에서는 따로 배울 단어가 없었어요. 이미 충분히
                    공적인 단어를 잘 쓰셨네요!
                  </p>
                )}
              </section>
            </FadeInSection>
          </div>
        </div>

        <footer className="flex flex-col items-center gap-6 border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-7 text-center sm:px-7">
          <div>
            <p className="text-[13px] text-[#7b899c]">
              친구에게 결과를 공유하고 회사 언어 유형을 비교해보세요.
            </p>
            {downloadError && (
              <p className="mt-1 text-[13px] font-semibold text-[#d4380d]">
                {downloadError}
              </p>
            )}
          </div>
          <div className="flex flex-col items-center gap-4">
            {/* 보조 기능 버튼 — 작은 pill 형태로 묶어서 핵심 액션과 시각적으로 분리 */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-[13px] font-bold text-[#526174] transition-[background-color,transform] duration-150 hover:bg-[#f5f8fc] active:scale-90 disabled:opacity-40"
                type="button"
                disabled={isDownloading}
                onClick={downloadAsImage}
              >
                {isDownloading ? "저장 중..." : "⬇ 이미지로 저장"}
              </button>
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-[13px] font-bold text-[#526174] transition hover:bg-[#f5f8fc]"
                type="button"
                onClick={() => navigate("/vocabulary")}
              >
                📖 내 단어장 보기
              </button>
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-[13px] font-bold text-[#526174] transition hover:bg-[#f5f8fc]"
                type="button"
                onClick={() => navigate("/simulation/email/topic")}
              >
                🔄 다른 상황 체험하기
              </button>
            </div>
            {/* 핵심 액션 — 그림자와 크기로 강조해서 나머지 버튼들과 위계 구분 */}
            <button
              className="mt-2 h-12 rounded-xl bg-[#0868f5] px-7 text-sm font-bold text-white shadow-[0_10px_24px_rgba(8,104,245,0.28)] transition-[background-color,transform] duration-150 hover:bg-[#005bd7] active:scale-90 disabled:opacity-40 disabled:shadow-none"
              type="button"
              disabled={!shareUrl}
              onClick={copyShareLink}
            >
              {copied ? "링크 복사됨 ✓" : "내 유형 공유하기 ↗"}
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
};

export const themeStyles = {
  green: {
    section: "border-[#cfe6d5] bg-[#f6fcf7]",
    iconBg: "bg-[#daf2df] text-[#278044]",
    heading: "text-[#28683b]",
    subheading: "text-[#28683b]",
    bullet: "text-[#41a461]",
    text: "text-[#405849]",
    scoreLabel: "text-[#4d6957]",
    scoreValue: "text-[#278044]",
    barTrack: "bg-[#dcf0e0]",
    barFill: "bg-[#41a461]",
  },
  amber: {
    section: "border-[#f0dfab] bg-[#fffaf0]",
    iconBg: "bg-[#fff0bd] text-[#805e13]",
    heading: "text-[#805e13]",
    subheading: "text-[#805e13]",
    bullet: "text-[#d9a51e]",
    text: "text-[#635630]",
    scoreLabel: "text-[#7a6a3e]",
    scoreValue: "text-[#a9760f]",
    barTrack: "bg-[#f7e8bd]",
    barFill: "bg-[#d9a51e]",
  },
} as const;

const IndividualEvaluationCard = ({
  title,
  icon,
  theme,
  block,
  animate,
}: {
  title: string;
  icon: string;
  theme: "green" | "amber";
  block: Evaluation["mail"];
  animate: boolean;
}) => {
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
        <div>
          <h3
            className={`flex items-center gap-1.5 text-base font-extrabold ${styles.subheading}`}
          >
            <span>✓</span> 잘한 점
          </h3>
          <ul className="mt-2 grid gap-2">
            {block.highlights.map((item, index) => (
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

        <div className="mt-5 border-t border-[rgba(0,0,0,0.08)] pt-5">
          <h3
            className={`flex items-center gap-1.5 text-base font-extrabold ${styles.subheading}`}
          >
            <span>💡</span> 조금 아쉬웠던 점
          </h3>
          <ul className="mt-2 grid gap-2">
            {block.improvements.map((item, index) => (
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

        <div className="mt-5 border-t border-[rgba(0,0,0,0.08)] pt-5">
          <h3
            className={`flex items-center gap-1.5 text-base font-extrabold ${styles.subheading}`}
          >
            <span>📊</span> 평가 목록
          </h3>
          <div className="mt-2 grid gap-2.5">
            {scoreLabels.map(({ key, label }) => (
              <div key={key}>
                <div className="flex items-center justify-between">
                  <span className={`text-[13px] ${styles.scoreLabel}`}>
                    {label}
                  </span>
                  <strong className={`text-[13px] ${styles.scoreValue}`}>
                    {block.scores[key]}
                  </strong>
                </div>
                <div
                  className={`mt-1 h-1.5 overflow-hidden rounded-full ${styles.barTrack}`}
                >
                  <div
                    className={`h-full rounded-full ${styles.barFill} transition-[width] duration-[900ms] ease-out`}
                    style={{
                      width: animate ? `${block.scores[key]}%` : "0%",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
