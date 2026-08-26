import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { VocabQuizQuestion } from "../../simulation/type";
import { getVocabQuiz, submitVocabQuiz } from "../../api/vocabulary";

export const VocabularyQuizPage = () => {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<VocabQuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [emptyMessage, setEmptyMessage] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadQuiz = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setEmptyMessage(null);
    setAnswers({});
    setCurrentIndex(0);
    setIsComplete(false);
    try {
      const res = await getVocabQuiz();
      if (res.questions.length === 0) {
        setEmptyMessage(
          res.message ??
            "아직 학습할 새 단어가 없어요. 시뮬레이션을 더 진행해보세요!",
        );
        setQuestions([]);
      } else {
        setQuestions(res.questions);
      }
    } catch {
      setLoadError("퀴즈를 불러오는 중 문제가 발생했어요. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const currentQuestion = questions[currentIndex];
  const selectedAnswer = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;
  const score = questions.filter(
    (question) => answers[question.id] === question.answer,
  ).length;
  const wrongQuestions = questions.filter(
    (question) => answers[question.id] !== question.answer,
  );

  const selectAnswer = (choice: string) => {
    if (!currentQuestion) return;
    setAnswers((current) => ({ ...current, [currentQuestion.id]: choice }));
  };

  const finishQuiz = async () => {
    setIsComplete(true);
    setIsSubmitting(true);
    try {
      await submitVocabQuiz({
        results: questions.map((question) => ({
          vocabId: question.id,
          correct: answers[question.id] === question.answer,
        })),
      });
    } catch {
      // 채점 결과 저장에 실패해도 화면상 결과는 그대로 보여줌 — 다시 풀 때 재시도됨
    } finally {
      setIsSubmitting(false);
    }
  };

  const goNext = () => {
    if (!selectedAnswer) return;
    if (currentIndex === questions.length - 1) {
      finishQuiz();
      return;
    }
    setCurrentIndex((current) => current + 1);
  };

  if (isLoading) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 text-center sm:p-8">
        <p className="text-sm font-semibold text-[#8a98aa]">
          퀴즈를 준비하고 있어요...
        </p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 text-center sm:p-8">
        <div>
          <p className="text-sm font-semibold text-[#d4380d]">{loadError}</p>
          <button
            className="mt-4 h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white"
            type="button"
            onClick={loadQuiz}
          >
            다시 시도
          </button>
        </div>
      </main>
    );
  }

  if (emptyMessage) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 text-center sm:p-8">
        <div className="max-w-md">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf3ff] text-2xl">
            📚
          </div>
          <p className="mt-4 text-sm font-bold text-[#526174]">
            {emptyMessage}
          </p>
          <button
            className="mt-6 h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white"
            type="button"
            onClick={() => navigate("/vocabulary")}
          >
            단어장으로 돌아가기
          </button>
        </div>
      </main>
    );
  }

  if (!currentQuestion) return null;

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
                  {isSubmitting
                    ? "결과를 저장하고 있어요..."
                    : score >= questions.length * 0.8
                      ? "회사 언어 감각이 뛰어나요!"
                      : score >= questions.length * 0.5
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
                            내 답: {answers[question.id] ?? "-"}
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
                onClick={loadQuiz}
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
