import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { EmailSimulationTopic, RouletteStatus } from "../../type";

const emailTopics: EmailSimulationTopic[] = [
  {
    id: 1,
    title: "연차 사용 신청",
    description: "연차 사용을 정중하게 요청하는 메일을 작성해보세요.",
    recipient: "최성현 팀장",
    reference: "김나라 대리",
    deadline: "11월 25일(월)",
  },
  {
    id: 2,
    title: "회의 일정 변경",
    description: "참석자에게 변경된 회의 일정을 안내해보세요.",
    recipient: "프로젝트 참여자",
    deadline: "오늘 오후 3시",
  },
  {
    id: 3,
    title: "업무 협조 요청",
    description: "다른 팀에 필요한 자료와 협조를 요청해보세요.",
    recipient: "마케팅팀",
    reference: "박지민 매니저",
  },
  {
    id: 4,
    title: "프로젝트 진행 공유",
    description: "프로젝트의 현재 상황과 다음 일정을 공유해보세요.",
    recipient: "프로젝트 관계자",
    deadline: "이번 주 금요일",
  },
  {
    id: 5,
    title: "자료 검토 요청",
    description: "작성한 자료의 검토와 피드백을 요청해보세요.",
    recipient: "김나라 대리",
    deadline: "내일 오전",
  },
  {
    id: 6,
    title: "고객 문의 답변",
    description: "고객 문의에 친절하고 명확하게 답변해보세요.",
    recipient: "이은정 고객",
  },
];

// TODO: 서버 연동 시 이 함수 내부만 API 요청으로 교체합니다.
const getEmailTopic = async () =>
  emailTopics[Math.floor(Math.random() * emailTopics.length)];

export const EmailTopicPage = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<RouletteStatus>("idle");
  const [displayIndex, setDisplayIndex] = useState(0);
  const [selectedTopic, setSelectedTopic] =
    useState<EmailSimulationTopic | null>(null);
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
    setSelectedTopic(null);

    const topic = await getEmailTopic();
    const selectedIndex = emailTopics.findIndex((item) => item.id === topic.id);

    if (reelRef.current) window.clearInterval(reelRef.current);
    reelRef.current = window.setInterval(() => {
      setDisplayIndex((current) => (current + 1) % emailTopics.length);
    }, 140);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (reelRef.current) window.clearInterval(reelRef.current);
      setDisplayIndex(selectedIndex);
      setSelectedTopic(topic);
      setStatus("selected");
    }, 2800);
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
                      (displayIndex + offset + emailTopics.length) %
                      emailTopics.length;
                    const isCenter = offset === 0;
                    return (
                      <div
                        className={`flex items-center justify-center border-[#e8eef6] px-5 text-center transition-colors duration-200 ${offset !== 1 ? "border-b" : ""} ${isCenter ? "text-xl font-extrabold tracking-[-0.04em] text-[#1769d2]" : "text-sm font-medium text-[#a2adba]"}`}
                        key={offset}
                      >
                        {emailTopics[index].title}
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

            {selectedTopic ? (
              <div className="relative mt-5 rounded-lg border border-[#efbd43] bg-linear-to-br from-[#fffbed] to-[#fff6d5] p-6 shadow-[0_10px_22px_rgba(74,91,120,0.11)]">
                <div className="absolute -top-3 right-8 h-8 w-3 rotate-[18deg] rounded-full border-2 border-[#39475b]" />
                <span className="rounded-full bg-[#0868f5] px-3 py-1 text-xs font-bold text-white">
                  선택 완료
                </span>
                <h3 className="mt-4 text-2xl font-black tracking-[-0.04em] text-[#202b3c]">
                  {selectedTopic.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#526174]">
                  {selectedTopic.description}
                </p>
                <dl className="mt-5 grid gap-2 border-t border-[#e8cf88] pt-4 text-sm">
                  <div className="flex gap-3">
                    <dt className="w-14 font-bold text-[#344054]">받는 사람</dt>
                    <dd className="text-[#59677a]">
                      {selectedTopic.recipient}
                    </dd>
                  </div>
                  {selectedTopic.reference && (
                    <div className="flex gap-3">
                      <dt className="w-14 font-bold text-[#344054]">참조</dt>
                      <dd className="text-[#59677a]">
                        {selectedTopic.reference}
                      </dd>
                    </div>
                  )}
                  {selectedTopic.deadline && (
                    <div className="flex gap-3">
                      <dt className="w-14 font-bold text-[#344054]">기한</dt>
                      <dd className="text-[#59677a]">
                        {selectedTopic.deadline}
                      </dd>
                    </div>
                  )}
                </dl>
                <button
                  className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0868f5] text-sm font-bold text-white transition hover:bg-[#005bd7]"
                  type="button"
                  onClick={() =>
                    navigate("/simulation/email", {
                      state: { topic: selectedTopic },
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
