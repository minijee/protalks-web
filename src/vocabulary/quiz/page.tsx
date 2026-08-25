import { useState } from "react";
import { useNavigate } from "react-router";

interface QuizQuestion {
  id: number;
  description: string;
  example: string;
  choices: string[];
  answer: string;
  meaning: string;
}

const questions: QuizQuestion[] = [
  {
    id: 1,
    description: "‘오늘’을 뜻하는 격식 있는 회사 표현은 무엇일까요?",
    example: "___ 오후까지 자료 공유 부탁드립니다.",
    choices: ["명일", "금일", "익일", "당일"],
    answer: "금일",
    meaning: "오늘을 뜻하는 격식 있는 표현",
  },
  {
    id: 2,
    description: "받은 메일에 답장을 보내는 것을 뜻하는 표현은?",
    example: "검토 후 ___드리겠습니다.",
    choices: ["회신", "참조", "전달", "공유"],
    answer: "회신",
    meaning: "받은 메일에 답장을 보내는 것",
  },
  {
    id: 3,
    description: "업무와 관계가 있는 부서를 지칭하는 표현은?",
    example: "___와 내용을 협의하겠습니다.",
    choices: ["협력 회사", "유관 부서", "관련 사람", "담당 조직"],
    answer: "유관 부서",
    meaning: "해당 업무와 관계가 있는 부서",
  },
  {
    id: 4,
    description: "내용을 직접 확인했음을 명확히 알리는 표현은?",
    example: "전달해주신 일정 ___.",
    choices: ["알겠습니다", "확인했습니다", "이해했습니다", "봤습니다"],
    answer: "확인했습니다",
    meaning: "내용을 직접 확인했음을 알리는 표현",
  },
  {
    id: 5,
    description: "가능 여부를 가장 명확하게 전달하는 표현은?",
    example: "수요일 오전 10시 참석 ___.",
    choices: ["괜찮을 것 같아요", "될 것 같습니다", "가능합니다", "문제없어요"],
    answer: "가능합니다",
    meaning: "가능 여부를 명확하게 전달하는 표현",
  },
  {
    id: 6,
    description: "자료 전달을 정중하게 요청할 때 알맞은 표현은?",
    example: "확정된 일정을 ___.",
    choices: ["알려주세요", "보내주세요", "공유 부탁드립니다", "전달해요"],
    answer: "공유 부탁드립니다",
    meaning: "정보나 자료 전달을 정중하게 요청하는 표현",
  },
  {
    id: 7,
    description: "메일 내용을 함께 확인할 사람을 포함하는 기능은?",
    example: "담당자를 ___에 추가했습니다.",
    choices: ["회신", "전달", "참조", "첨부"],
    answer: "참조",
    meaning: "메일 내용을 함께 확인할 사람을 포함하는 것",
  },
  {
    id: 8,
    description: "최종 확인과 승인을 뜻하는 실무 표현은?",
    example: "최종 시안을 ___해 주세요.",
    choices: ["컨펌", "픽스", "홀드", "팔로업"],
    answer: "컨펌",
    meaning: "내용을 확인하고 승인하는 것",
  },
  {
    id: 9,
    description: "다음 날을 뜻하는 격식 있는 표현은?",
    example: "___ 오전 중 회신드리겠습니다.",
    choices: ["금일", "당일", "익일", "명주"],
    answer: "익일",
    meaning: "특정일의 다음 날을 뜻하는 표현",
  },
  {
    id: 10,
    description: "추후 다시 확인하거나 챙기는 것을 뜻하는 표현은?",
    example: "해당 안건은 제가 ___하겠습니다.",
    choices: ["팔로업", "컨펌", "킥오프", "홀드"],
    answer: "팔로업",
    meaning: "진행 상황을 추후 다시 확인하고 챙기는 것",
  },
];

export const VocabularyQuizPage = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isComplete, setIsComplete] = useState(false);
  const currentQuestion = questions[currentIndex];
  const selectedAnswer = answers[currentQuestion.id];
  const score = questions.filter(
    (question) => answers[question.id] === question.answer,
  ).length;
  const wrongQuestions = questions.filter(
    (question) => answers[question.id] !== question.answer,
  );

  const selectAnswer = (choice: string) => {
    setAnswers((current) => ({ ...current, [currentQuestion.id]: choice }));
  };

  const goNext = () => {
    if (!selectedAnswer) return;
    if (currentIndex === questions.length - 1) {
      setIsComplete(true);
      return;
    }
    setCurrentIndex((current) => current + 1);
  };

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8">
      <section className="w-full max-w-[900px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-4 sm:px-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#0868f5]">회사 언어 퀴즈</p>
              <h1 className="mt-0.5 text-base font-extrabold text-[#182230]">
                저장한 표현을 확인해보세요
              </h1>
            </div>
            <span className="text-sm font-extrabold text-[#344054]">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e5edf7]">
            <div
              className="h-full rounded-full bg-[#0868f5] transition-[width] duration-300"
              style={{
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
              }}
            />
          </div>
        </header>

        <div className="grid min-h-[570px] gap-8 p-6 sm:p-9 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <section>
            <p className="text-3xl font-black tracking-[-0.04em] text-[#0868f5]">
              Q{currentIndex + 1}.
            </p>
            <h2 className="mt-4 text-lg font-extrabold leading-7 tracking-[-0.03em] text-[#26364b]">
              {currentQuestion.description}
            </h2>
            <div className="mt-6 rounded-xl border border-[#d5e2f3] bg-[#f8fbff] p-5 text-center text-sm font-bold leading-6 text-[#45556c]">
              {currentQuestion.example}
            </div>
            <p className="mt-4 text-xs leading-5 text-[#7b899c]">
              가장 자연스러운 회사 표현을 하나 선택하세요.
            </p>
          </section>

          <section
            className="grid gap-3"
            role="radiogroup"
            aria-label="정답 선택"
          >
            {currentQuestion.choices.map((choice) => {
              const isSelected = selectedAnswer === choice;
              return (
                <button
                  className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 text-left text-sm font-bold transition ${isSelected ? "border-[#0868f5] bg-[#eef5ff] text-[#0868f5] ring-2 ring-[#0868f5]/10" : "border-[#d5e2f3] bg-white text-[#344054] hover:border-[#91bdf8] hover:bg-[#f8fbff]"}`}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  key={choice}
                  onClick={() => selectAnswer(choice)}
                >
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full border ${isSelected ? "border-[#0868f5] bg-[#0868f5] text-xs text-white" : "border-[#bac8d9]"}`}
                  >
                    {isSelected ? "✓" : ""}
                  </span>
                  {choice}
                </button>
              );
            })}
          </section>
        </div>

        <footer className="flex items-center justify-between border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-4 sm:px-7">
          <button
            className="h-11 rounded-lg border border-[#cfdaea] bg-white px-5 text-sm font-bold text-[#344054] disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((current) => current - 1)}
          >
            ← 이전 문제
          </button>
          <button
            className="h-11 rounded-lg bg-[#0868f5] px-7 text-sm font-bold text-white transition hover:bg-[#005bd7] disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={!selectedAnswer}
            onClick={goNext}
          >
            {currentIndex === questions.length - 1
              ? "결과 확인"
              : "다음 문제 →"}
          </button>
        </footer>
      </section>

      {isComplete && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#182230]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-result-title"
        >
          <section className="w-full max-w-[680px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_26px_75px_rgba(20,45,80,0.25)]">
            <div className="grid gap-5 p-6 sm:grid-cols-[0.85fr_1.15fr] sm:p-8">
              <div className="text-center">
                <div className="text-4xl">🎉</div>
                <h2
                  className="mt-3 text-2xl font-black tracking-[-0.04em] text-[#182230]"
                  id="quiz-result-title"
                >
                  퀴즈 완료!
                </h2>
                <p className="mt-2 text-sm text-[#65758b]">
                  총 {questions.length}문제 중
                </p>
                <p className="mt-2 text-4xl font-black text-[#0868f5]">
                  {score} / {questions.length}
                </p>
                <p className="mt-3 text-sm font-bold text-[#344054]">
                  {score >= 8
                    ? "회사 언어 감각이 뛰어나요!"
                    : score >= 5
                      ? "조금만 더 확인하면 완벽해요!"
                      : "헷갈린 표현을 다시 살펴보세요!"}
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#cfe7d5] bg-[#f4fbf5] p-3">
                    <span className="text-xs font-bold text-[#4e7559]">
                      맞힌 문제
                    </span>
                    <strong className="mt-1 block text-2xl text-[#278044]">
                      {score}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-[#f1d0cc] bg-[#fff7f6] p-3">
                    <span className="text-xs font-bold text-[#8a5b55]">
                      틀린 문제
                    </span>
                    <strong className="mt-1 block text-2xl text-[#e24232]">
                      {questions.length - score}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#e1e9f3] pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                <h3 className="text-sm font-extrabold text-[#26364b]">
                  다시 확인하면 좋은 표현
                </h3>
                <div className="mt-4 max-h-[300px] space-y-2 overflow-y-auto">
                  {wrongQuestions.length > 0 ? (
                    wrongQuestions.map((question) => (
                      <article
                        className="rounded-lg border border-[#dce6f3] bg-[#fbfdff] p-3"
                        key={question.id}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <strong className="text-sm text-[#0868f5]">
                            {question.answer}
                          </strong>
                          <span className="text-[11px] text-[#e24232]">
                            내 답: {answers[question.id]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[#65758b]">
                          {question.meaning}
                        </p>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-xl bg-[#f4fbf5] p-5 text-center text-sm font-bold text-[#278044]">
                      모든 문제를 맞혔어요! 🎊
                    </div>
                  )}
                </div>
              </div>
            </div>
            <footer className="flex gap-3 border-t border-[#e0e8f3] bg-[#fbfdff] p-4 sm:justify-end sm:px-8">
              <button
                className="h-11 flex-1 rounded-lg border border-[#cfdaea] bg-white px-5 text-sm font-bold text-[#344054] sm:flex-none"
                type="button"
                onClick={() => navigate("/vocabulary")}
              >
                단어장으로 돌아가기
              </button>
              <button
                className="h-11 flex-1 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white sm:flex-none"
                type="button"
                onClick={() => {
                  setAnswers({});
                  setCurrentIndex(0);
                  setIsComplete(false);
                }}
              >
                다시 풀기
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
};
