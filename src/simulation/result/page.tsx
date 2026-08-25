import { useNavigate } from "react-router";

const scores = [
  { label: "메일 작성", score: 92, color: "from-[#1780ff] to-[#005de9]" },
  { label: "메일 예절", score: 80, color: "from-[#62a5ff] to-[#1769d2]" },
  { label: "채팅 소통", score: 85, color: "from-[#3f91ff] to-[#0868f5]" },
  { label: "표현 정확도", score: 88, color: "from-[#75b0ff] to-[#2877de]" },
];

const highlights = [
  "메일의 목적과 요청 사항을 명확하게 전달했어요.",
  "받는 사람과 상황에 알맞은 표현을 사용했어요.",
  "채팅에서 가능한 일정을 구체적으로 제안했어요.",
];

const improvements = [
  "요청 메일의 마무리 인사를 조금 더 정중하게 작성해보세요.",
  "상대방의 의견을 확인하는 문장을 덧붙이면 더 자연스러워요.",
];

const expressionSuggestions = [
  {
    original: "오늘",
    suggestion: "금일",
    reason: "공식적인 메일에서는 ‘오늘’보다 ‘금일’이 더 정돈된 인상을 줘요.",
  },
  {
    original: "알겠습니다",
    suggestion: "확인했습니다",
    reason: "단순한 이해보다 내용을 직접 확인했다는 의미를 분명하게 전달해요.",
  },
  {
    original: "알려주세요",
    suggestion: "공유 부탁드립니다",
    reason: "업무 요청의 목적을 살리면서도 정중하고 자연스럽게 들려요.",
  },
  {
    original: "괜찮을 것 같아요",
    suggestion: "가능합니다",
    reason:
      "일정 조율에서는 모호한 표현보다 가능 여부를 명확히 말하는 것이 좋아요.",
  },
];

export const SimulationResultPage = () => {
  const navigate = useNavigate();

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f9ff] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[1080px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="flex min-h-16 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-3 sm:px-7">
          <div>
            <p className="text-xs font-bold text-[#0868f5]">시뮬레이션 완료</p>
            <h1 className="mt-0.5 text-base font-extrabold text-[#182230]">
              나의 회사 언어 유형 리포트
            </h1>
          </div>
          <button
            className="rounded-lg border border-[#cfdaea] bg-white px-3.5 py-2.5 text-xs font-bold text-[#526174] transition hover:bg-[#f5f8fc]"
            type="button"
          >
            결과 공유 ↗
          </button>
        </header>

        <div className="grid gap-5 p-5 sm:p-7">
          <div className="grid gap-5 lg:grid-cols-[0.78fr_1.22fr]">
            <section className="relative overflow-hidden rounded-xl border border-[#d5e2f3] bg-[linear-gradient(145deg,#ffffff_0%,#f5f9ff_100%)] p-7">
              <div className="absolute top-0 right-0 h-28 w-28 rounded-bl-full bg-[#eaf3ff]/70" />
              <p className="relative text-sm font-extrabold text-[#26364b]">
                나의 회사 언어 점수는?
              </p>
              <div className="relative mt-6 flex items-end justify-center gap-2">
                <strong className="text-7xl leading-none font-black tracking-[-0.07em] text-[#0868f5]">
                  87
                </strong>
                <span className="mb-1.5 text-sm font-bold text-[#344054]">
                  / 100
                </span>
              </div>
              <div className="relative mt-6 rounded-lg bg-white px-4 py-3 shadow-[0_5px_14px_rgba(53,91,145,0.08)]">
                <p className="text-sm font-bold text-[#26364b]">
                  당신은 ‘명확한 조율형’이에요 🎯
                </p>
                <p className="mt-1 text-xs leading-5 text-[#65758b]">
                  상황의 핵심을 빠르게 파악하고 구체적인 대안을 제안하는
                  유형이에요.
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-[#d5e2f3] bg-white p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0868f5]">
                  영역별 평가
                </h2>
                <span className="text-[11px] font-semibold text-[#8a98aa]">
                  총 4개 영역
                </span>
              </div>
              <div className="mt-6 grid gap-5">
                {scores.map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#344054]">
                        {item.label}
                      </span>
                      <span className="text-xs font-extrabold text-[#526174]">
                        <strong className="text-[#0868f5]">{item.score}</strong>{" "}
                        / 100
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#e7eef8]">
                      <div
                        className={`h-full rounded-full bg-linear-to-r ${item.color}`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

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
                    명확한 조율형
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[#45556c]">
                  전반적으로 핵심 내용을 빠르게 정리하고 대안을 제시하는
                  스타일이에요. 메일의 목적과 요청 내용이 분명했고, 채팅에서도
                  가능한 일정을 구체적으로 제안했습니다. 여기에 상대방의 의견을
                  한 번 더 확인하는 표현을 더하면 명확함과 배려를 모두 갖춘
                  소통이 될 거예요.
                </p>
              </div>
            </div>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-xl border border-[#cfe6d5] bg-[#f6fcf7] p-5">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-[#daf2df] text-sm text-[#278044]">
                  ✓
                </span>
                <h2 className="text-sm font-extrabold text-[#28683b]">
                  잘한 점
                </h2>
              </div>
              <ul className="mt-4 grid gap-3">
                {highlights.map((item) => (
                  <li
                    className="flex gap-2.5 text-[13px] leading-5 text-[#405849]"
                    key={item}
                  >
                    <span className="mt-0.5 text-[#41a461]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-[#f0dfab] bg-[#fffaf0] p-5">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-[#fff0bd] text-sm">
                  💡
                </span>
                <h2 className="text-sm font-extrabold text-[#805e13]">
                  조금 아쉬웠던 점
                </h2>
              </div>
              <ul className="mt-4 grid gap-3">
                {improvements.map((item) => (
                  <li
                    className="flex gap-2.5 text-[13px] leading-5 text-[#635630]"
                    key={item}
                  >
                    <span className="mt-0.5 text-[#d9a51e]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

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

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {expressionSuggestions.map((expression) => (
                <article
                  className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4"
                  key={expression.original}
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold">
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
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-4 sm:px-7">
          <p className="hidden text-xs text-[#7b899c] sm:block">
            친구에게 결과를 공유하고 회사 언어 유형을 비교해보세요.
          </p>
          <div className="ml-auto flex gap-3">
            <button
              className="h-11 rounded-lg border border-[#b9d1ef] bg-[#f5f9ff] px-5 text-sm font-bold text-[#0868f5] transition hover:bg-[#eaf3ff]"
              type="button"
              onClick={() => navigate("/vocabulary")}
            >
              내 단어장 보기
            </button>
            <button
              className="h-11 rounded-lg border border-[#cfdaea] bg-white px-5 text-sm font-bold text-[#344054] transition hover:bg-[#f5f8fc]"
              type="button"
              onClick={() => navigate("/simulation/email/topic")}
            >
              다른 상황 체험하기
            </button>
            <button
              className="h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white transition hover:bg-[#005bd7]"
              type="button"
            >
              내 유형 공유하기
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
};
