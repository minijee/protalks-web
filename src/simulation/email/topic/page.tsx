import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { RouletteStatus, Scenario } from "../../type";
import { getRandomScenario } from "../../../api/simulation";

// 릴이 도는 동안 보여줄 필러 라벨(실제 시나리오와 무관 — 시각 연출용)
const reelFillerLabels = [
  "연차 사용 신청",
  "회의 일정 조율",
  "업무 협조 요청",
  "진행 상황 공유",
  "자료 검토 요청",
  "고객 문의 응대",
];

// situationPrompt는 "한 줄 설명 + [등장인물 및 역할]/[기초 자료]/[미션]" 구조로 저장돼 있는데,
// 카드에는 맨 앞 한 줄 설명만 보여주기 위해 첫 [ 이전까지만 잘라서 사용
const getSituationSummary = (prompt: string) => prompt.split("[")[0].trim();

// 난이도 숫자를 좀 더 있어 보이는 등급 라벨/색상으로 매핑 (1~3단계 기준)
const MAX_DIFFICULTY = 3;
const difficultyMeta: Record<number, { label: string; color: string }> = {
  1: { label: "쉬움", color: "#5d8a6b" },
  2: { label: "보통", color: "#c98a1f" },
  3: { label: "어려움", color: "#c0392b" },
};

export const EmailTopicPage = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<RouletteStatus>("idle");
  const [displayIndex, setDisplayIndex] = useState(0);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const reelRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (reelRef.current) window.clearInterval(reelRef.current);
    };
  }, []);

  const spinRoulette = async () => {
    if (status === "spinning") return;
    setStatus("spinning");
    setSelectedScenario(null);
    setError(null);

    if (reelRef.current) window.clearInterval(reelRef.current);
    reelRef.current = window.setInterval(() => {
      setDisplayIndex((current) => (current + 1) % reelFillerLabels.length);
    }, 140);

    try {
      const scenario = await getRandomScenario("MAIL");

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (reelRef.current) window.clearInterval(reelRef.current);
        setSelectedScenario(scenario);
        setStatus("selected");
      }, 2000);
    } catch {
      if (reelRef.current) window.clearInterval(reelRef.current);
      setStatus("idle");
      setError("주제를 불러오지 못했어요. 다시 시도해주세요.");
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[linear-gradient(135deg,#fbfdff_0%,#f4f8fe_100%)] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[1040px] overflow-hidden rounded-[20px] border border-[#c7d9f6] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.11)]">
        <header className="flex items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6 py-5 sm:px-9">
          <div>
            <p className="text-sm font-bold text-[#0868f5]">메일 시뮬레이션</p>
            <h1 className="mt-1 text-xl font-extrabold tracking-[-0.035em] text-[#182230] sm:text-2xl">
              오늘의 업무 주제를 뽑아볼까요?
            </h1>
          </div>
          <div className="hidden items-center gap-2 text-xs font-semibold text-[#65758b] sm:flex">
            <span className="size-2.5 rounded-full bg-[#0868f5]" />
            <span className="h-px w-5 bg-[#b9cce8]" />
            <span className="size-2.5 rounded-full border border-[#8fb8f7] bg-white" />
            <span>1 / 2 단계</span>
          </div>
        </header>

        <div className="grid min-h-[620px] items-center gap-12 px-6 py-10 lg:grid-cols-[1fr_0.9fr] lg:px-14 lg:py-12">
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[430px] rounded-[20px] border border-[#b8cff0] bg-[#f3f8ff] p-3 shadow-[0_14px_30px_rgba(45,89,150,0.13)] sm:p-4">
              <div className="flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-lg bg-white text-sm shadow-[0_2px_8px_rgba(50,91,148,0.1)]">
                    ✉️
                  </span>
                  <span className="text-xs font-extrabold tracking-[-0.02em] text-[#3267ad]">
                    오늘의 메일 주제
                  </span>
                </div>
                <span
                  className={`size-2.5 rounded-full transition-colors duration-300 ${status === "spinning" ? "animate-pulse bg-[#ffbd27]" : status === "selected" ? "bg-[#52b788]" : "bg-[#a9c7ee]"}`}
                />
              </div>

              <div className="relative overflow-hidden rounded-[14px] border-[4px] border-white bg-white shadow-[inset_0_2px_10px_rgba(45,79,126,0.1)]">
                <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[82px] -translate-y-1/2 border-y border-[#efbd43] bg-[#fff9df]/30" />
                <div
                  className={`grid h-[246px] grid-rows-3 transition-[opacity,filter] duration-300 ${status === "spinning" ? "opacity-80 blur-[0.35px]" : "opacity-100"}`}
                >
                  {[-1, 0, 1].map((offset) => {
                    const index =
                      (displayIndex + offset + reelFillerLabels.length) %
                      reelFillerLabels.length;
                    const isCenter = offset === 0;
                    const label =
                      status === "selected" && isCenter && selectedScenario
                        ? selectedScenario.title
                        : reelFillerLabels[index];
                    return (
                      <div
                        className={`flex items-center justify-center border-[#e8eef6] px-5 text-center transition-colors duration-200 ${offset !== 1 ? "border-b" : ""} ${isCenter ? "text-xl font-extrabold tracking-[-0.04em] text-[#1769d2]" : "text-sm font-medium text-[#a2adba]"}`}
                        key={offset}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
                <span className="absolute top-1/2 left-2 z-20 -translate-y-1/2 text-sm text-[#e9a900]">
                  ▶
                </span>
                <span className="absolute top-1/2 right-2 z-20 -translate-y-1/2 text-sm text-[#e9a900]">
                  ◀
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-[10px] border border-[#d1e1f5] bg-white/75 px-4 py-3">
                <span className="text-xs font-semibold text-[#718198]">
                  메일 시뮬레이션 · 주제 선택
                </span>
                <span className="text-xs font-bold text-[#1769d2]">
                  {status === "spinning"
                    ? "선택 중..."
                    : status === "selected"
                      ? "선택 완료"
                      : "준비 완료"}
                </span>
              </div>
            </div>

            {error && (
              <p className="mt-3 text-xs font-semibold text-[#d4380d]">
                {error}
              </p>
            )}

            <button
              className="mt-8 flex h-14 w-full max-w-[320px] cursor-pointer items-center justify-center gap-2 rounded-[9px] bg-linear-to-r from-[#0873f9] to-[#005de9] text-base font-bold text-white shadow-[0_9px_22px_rgba(0,102,240,0.22)] transition hover:-translate-y-px disabled:cursor-wait disabled:opacity-70"
              type="button"
              disabled={status === "spinning"}
              onClick={spinRoulette}
            >
              {status === "spinning" ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  주제를 뽑고 있어요
                </>
              ) : status === "selected" ? (
                "다시 뽑기"
              ) : (
                "주제 뽑기"
              )}
            </button>

            <Link
              to="/vocabulary"
              className="mt-4 flex h-9 items-center gap-1.5 rounded-full border border-[#d5e2f3] bg-white px-4 text-xs font-bold text-[#5d6b7e] shadow-[0_2px_8px_rgba(39,92,163,0.08)] transition hover:bg-[#f3f8ff] hover:text-[#0868f5]"
            >
              📖 내 단어장 보러 가기
            </Link>
          </div>

          <div className="relative min-h-[390px]">
            <div className="rounded-xl border border-[#d4e1f2] bg-[#f8fbff] p-6 sm:p-7">
              <p className="text-sm font-bold text-[#0868f5]">상황 안내</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#182230]">
                {status === "selected"
                  ? "오늘의 주제가 도착했어요!"
                  : "어떤 주제가 나올까요?"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#5d6b7e]">
                릴을 작동해 오늘 연습할 업무 메일 주제를 확인하세요. 결과는
                랜덤으로 결정됩니다.
              </p>
            </div>

            {selectedScenario ? (
              <div className="relative mt-5 rounded-lg border border-[#efbd43] bg-linear-to-br from-[#fffbed] to-[#fff6d5] p-6 shadow-[0_10px_22px_rgba(74,91,120,0.11)]">
                <div className="absolute -top-3 right-8 h-8 w-3 rotate-[18deg] rounded-full border-2 border-[#39475b]" />
                <span className="rounded-full bg-[#0868f5] px-3 py-1 text-xs font-bold text-white">
                  선택 완료
                </span>
                <h3 className="mt-4 text-2xl font-black tracking-[-0.04em] text-[#202b3c]">
                  {selectedScenario.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#526174]">
                  {getSituationSummary(selectedScenario.situationPrompt)}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-[#e8cf88] pt-4">
                  <span className="text-sm font-bold text-[#344054]">
                    난이도
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: MAX_DIFFICULTY }).map(
                        (_, index) => (
                          <svg
                            key={index}
                            viewBox="0 0 20 20"
                            strokeWidth="1.2"
                            className={
                              index < selectedScenario.difficulty
                                ? "size-4 fill-[#f5a524] stroke-[#f5a524]"
                                : "size-4 fill-none stroke-[#d8dee8]"
                            }
                          >
                            <path d="M10 1.5l2.47 5.24 5.78.58-4.3 3.94 1.2 5.66L10 14.9l-5.15 2.02 1.2-5.66-4.3-3.94 5.78-.58L10 1.5z" />
                          </svg>
                        ),
                      )}
                    </div>
                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-extrabold"
                      style={{
                        color:
                          difficultyMeta[selectedScenario.difficulty]?.color ??
                          "#5d6b7e",
                        backgroundColor: `${
                          difficultyMeta[selectedScenario.difficulty]?.color ??
                          "#5d6b7e"
                        }1a`,
                      }}
                    >
                      {difficultyMeta[selectedScenario.difficulty]?.label ??
                        "보통"}
                    </span>
                  </div>
                </div>
                <button
                  className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0868f5] text-sm font-bold text-white transition hover:bg-[#005bd7]"
                  type="button"
                  onClick={() =>
                    navigate("/simulation/email", {
                      state: { scenario: selectedScenario },
                    })
                  }
                >
                  메일 작성 시작하기 <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <div className="mt-5 grid min-h-[240px] place-items-center rounded-xl border border-dashed border-[#bdd2ef] bg-white p-8 text-center">
                <div>
                  <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
                    ✉️
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#7b899c]">
                    선택된 주제가 여기에 표시됩니다.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};
