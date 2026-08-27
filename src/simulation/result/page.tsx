import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import html2canvas from "html2canvas-pro";
import type { Evaluation, EvaluationScores } from "../type";
import type { SimulationSubmitResponse } from "../../api/simulation";

interface LocationState {
  result?: SimulationSubmitResponse;
}

export const scoreLabels: { key: keyof EvaluationScores; label: string }[] = [
  { key: "appropriateness", label: "상황 적합성" },
  { key: "politeness", label: "정중성" },
  { key: "business_expression", label: "공적 표현력" },
  { key: "context_fit", label: "맥락 이해도" },
  { key: "content_delivery", label: "내용 전달력" },
];

// 5개 종합 점수 중 최고점 기준으로 "회사 언어 유형"을 재미있게 분류(프론트에서만 계산, 서버 값 아님)
const typeByKey: Record<
  keyof EvaluationScores,
  { emoji: string; title: string; description: string }
> = {
  context_fit: {
    emoji: "🎯",
    title: "명확한 조율형",
    description:
      "상황의 핵심을 빠르게 파악하고 상대방과의 관계에 맞는 대안을 제안하는 유형이에요.",
  },
  politeness: {
    emoji: "🌷",
    title: "다정한 배려형",
    description:
      "예의와 존중을 잃지 않으면서 상대방을 편안하게 만드는 유형이에요.",
  },
  business_expression: {
    emoji: "🗂️",
    title: "정돈된 격식형",
    description: "공적인 어휘와 격식을 능숙하게 다루는 유형이에요.",
  },
  content_delivery: {
    emoji: "📌",
    title: "명확한 전달형",
    description: "핵심 내용을 논리적이고 명료하게 전달하는 유형이에요.",
  },
  appropriateness: {
    emoji: "🧩",
    title: "핵심 저격형",
    description:
      "상황의 목적과 미션을 정확히 파악하고 필요한 내용을 담아내는 유형이에요.",
  },
};

export const deriveType = (scores: EvaluationScores) => {
  let bestKey = scoreLabels[0].key;
  let bestScore = -1;
  for (const { key } of scoreLabels) {
    if (scores[key] > bestScore) {
      bestScore = scores[key];
      bestKey = key;
    }
  }
  return typeByKey[bestKey];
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
  const type = deriveType(evaluation.overall.scores);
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
              <p className="text-xs font-bold text-[#0868f5]">
                시뮬레이션 완료
              </p>
              <h1 className="mt-0.5 text-base font-extrabold text-[#182230]">
                나의 회사 언어 유형 리포트
              </h1>
            </div>
            <button
              className="rounded-lg border border-[#cfdaea] bg-white px-3.5 py-2.5 text-xs font-bold text-[#526174] transition hover:bg-[#f5f8fc] disabled:opacity-40"
              type="button"
              disabled={!shareUrl}
              onClick={copyShareLink}
            >
              {copied ? "링크 복사됨 ✓" : "결과 공유 ↗"}
            </button>
          </header>

          <div className="grid gap-5 p-5 sm:p-7">
            <div className="grid gap-5 lg:grid-cols-[0.78fr_1.22fr]">
              {/* 나의 회사 언어 점수는? */}
              <section className="relative overflow-hidden rounded-xl border border-[#d5e2f3] bg-[linear-gradient(145deg,#ffffff_0%,#f5f9ff_100%)] p-7">
                <div className="absolute top-0 right-0 h-28 w-28 rounded-bl-full bg-[#eaf3ff]/70" />
                <p className="relative text-sm font-extrabold text-[#26364b]">
                  나의 회사 언어 점수는?
                </p>
                <div className="relative mt-6 flex items-end justify-center gap-2">
                  <strong className="text-7xl leading-none font-black tracking-[-0.07em] text-[#0868f5]">
                    {evaluation.overall.totalScore}
                  </strong>
                  <span className="mb-1.5 text-sm font-bold text-[#344054]">
                    / 100
                  </span>
                </div>
                <div className="relative mt-6 rounded-lg bg-white px-4 py-3 shadow-[0_5px_14px_rgba(53,91,145,0.08)]">
                  <p className="text-sm font-bold text-[#26364b]">
                    당신은 &lsquo;{type.title}&rsquo;이에요 {type.emoji}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#65758b]">
                    {type.description}
                  </p>
                </div>
              </section>

              {/* 영역별 평가 (종합 5개 기준) */}
              <section className="rounded-xl border border-[#d5e2f3] bg-white p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#0868f5]">
                    영역별 평가
                  </h2>
                  <span className="text-[11px] font-semibold text-[#8a98aa]">
                    총 {scoreLabels.length}개 영역
                  </span>
                </div>
                <div className="mt-6 grid gap-5">
                  {scoreLabels.map(({ key, label }) => (
                    <div key={key}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#344054]">
                          {label}
                        </span>
                        <span className="text-xs font-extrabold text-[#526174]">
                          <strong className="text-[#0868f5]">
                            {evaluation.overall.scores[key]}
                          </strong>{" "}
                          / 100
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#e7eef8]">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-[#1780ff] to-[#005de9]"
                          style={{
                            width: `${evaluation.overall.scores[key]}%`,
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
                    <h2 className="text-base font-extrabold text-[#0868f5]">
                      AI 종합 피드백
                    </h2>
                    <span className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[10px] font-bold text-[#1769d2]">
                      {type.title}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[#45556c]">
                    {evaluation.overall.feedback}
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
              />
              <IndividualEvaluationCard
                title="채팅 개별 평가"
                icon="💬"
                theme="amber"
                block={evaluation.chat}
              />
            </div>

            {/* 시뮬레이션 속 표현 분석 */}
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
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

              {evaluation.overall.expressionSuggestions?.length > 0 ? (
                <div className="mt-5 grid gap-3">
                  {evaluation.overall.expressionSuggestions
                    .slice(0, 5)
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

            {/* 시뮬레이션 속 단어 학습 — 단어 단위 교정만, 내 단어장에도 자동 저장됨 */}
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0868f5]">
                    시뮬레이션 속 단어 학습
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                    오늘 새로 배운 공적 단어들
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#8a98aa]">
                  내 단어장에 자동으로 저장됐어요
                </span>
              </div>

              {evaluation.overall.vocabSuggestions?.length > 0 ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {evaluation.overall.vocabSuggestions.map((vocab, index) => (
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
                      <p className="mt-1 text-[13px] leading-5 text-[#59677a]">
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
          </div>
        </div>

        <footer className="flex flex-col items-center gap-6 border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-7 text-center sm:px-7">
          <div>
            <p className="text-xs text-[#7b899c]">
              친구에게 결과를 공유하고 회사 언어 유형을 비교해보세요.
            </p>
            {downloadError && (
              <p className="mt-1 text-xs font-semibold text-[#d4380d]">
                {downloadError}
              </p>
            )}
          </div>
          <div className="flex flex-col items-center gap-4">
            {/* 보조 기능 버튼 — 작은 pill 형태로 묶어서 핵심 액션과 시각적으로 분리 */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-xs font-bold text-[#526174] transition hover:bg-[#f5f8fc] disabled:opacity-40"
                type="button"
                disabled={isDownloading}
                onClick={downloadAsImage}
              >
                {isDownloading ? "저장 중..." : "⬇ 이미지로 저장"}
              </button>
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-xs font-bold text-[#526174] transition hover:bg-[#f5f8fc]"
                type="button"
                onClick={() => navigate("/vocabulary")}
              >
                📖 내 단어장 보기
              </button>
              <button
                className="h-10 rounded-full border border-[#d5e2f3] bg-white px-4 text-xs font-bold text-[#526174] transition hover:bg-[#f5f8fc]"
                type="button"
                onClick={() => navigate("/simulation/email/topic")}
              >
                🔄 다른 상황 체험하기
              </button>
            </div>
            {/* 핵심 액션 — 그림자와 크기로 강조해서 나머지 버튼들과 위계 구분 */}
            <button
              className="mt-2 h-12 rounded-xl bg-[#0868f5] px-7 text-sm font-bold text-white shadow-[0_10px_24px_rgba(8,104,245,0.28)] transition hover:bg-[#005bd7] disabled:opacity-40 disabled:shadow-none"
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

const themeStyles = {
  green: {
    section: "border-[#cfe6d5] bg-[#f6fcf7]",
    iconBg: "bg-[#daf2df] text-[#278044]",
    heading: "text-[#28683b]",
    subheading: "text-[#28683b]",
    bullet: "text-[#41a461]",
    text: "text-[#405849]",
    scoreLabel: "text-[#4d6957]",
    scoreValue: "text-[#278044]",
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
  },
} as const;

const IndividualEvaluationCard = ({
  title,
  icon,
  theme,
  block,
}: {
  title: string;
  icon: string;
  theme: "green" | "amber";
  block: Evaluation["mail"];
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

      <div className="mt-4 grid gap-4">
        <div>
          <h3
            className={`flex items-center gap-1.5 text-xs font-extrabold ${styles.subheading}`}
          >
            <span>✓</span> 잘한 점
          </h3>
          <ul className="mt-2 grid gap-2">
            {block.highlights.map((item, index) => (
              <li
                className={`flex gap-2 text-[13px] leading-5 ${styles.text}`}
                key={index}
              >
                <span className={`mt-0.5 ${styles.bullet}`}>•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3
            className={`flex items-center gap-1.5 text-xs font-extrabold ${styles.subheading}`}
          >
            <span>💡</span> 조금 아쉬웠던 점
          </h3>
          <ul className="mt-2 grid gap-2">
            {block.improvements.map((item, index) => (
              <li
                className={`flex gap-2 text-[13px] leading-5 ${styles.text}`}
                key={index}
              >
                <span className={`mt-0.5 ${styles.bullet}`}>•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3
            className={`flex items-center gap-1.5 text-xs font-extrabold ${styles.subheading}`}
          >
            <span>📊</span> 평가 목록
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {scoreLabels.map(({ key, label }) => (
              <div className="flex items-center justify-between" key={key}>
                <span className={`text-[12px] ${styles.scoreLabel}`}>
                  {label}
                </span>
                <strong className={`text-[12px] ${styles.scoreValue}`}>
                  {block.scores[key]}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
