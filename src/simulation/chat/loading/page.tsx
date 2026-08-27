import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Contact } from "../../type";
import { getRandomScenario, submitMail } from "../../../api/simulation";
import protalksLogoLarge from "../../../assets/logo-large.png";

interface MailLoadingState {
  mailScenarioId?: string;
  mailTitle?: string;
  mailBody?: string;
  recipients?: Contact[];
  references?: Contact[];
  hiddenReferences?: Contact[];
}

export const ChatLoadingPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const hasRun = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 실제 API 진행률은 알 수 없으므로, 92%까지는 점점 느려지며 서서히 차오르다가
    // 요청이 실제로 끝나면 100%로 바로 채워지는 "가짜 진행률" 패턴
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 92 ? prev : prev + (92 - prev) * 0.12));
    }, 150);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    // React StrictMode 등으로 effect가 두 번 실행되는 것 방지 —
    // POST /simulation/mail/submit이 중복 호출되면 attempt가 2건 쌓이므로 반드시 1회만 실행돼야 함
    if (hasRun.current) return;
    hasRun.current = true;

    const mailState = (state as MailLoadingState | null) || {};

    const run = async () => {
      const startedAt = Date.now();

      try {
        if (mailState.mailScenarioId) {
          await submitMail({
            scenarioId: mailState.mailScenarioId,
            mailTitle: mailState.mailTitle || "",
            mailBody: mailState.mailBody || "",
            recipients: mailState.recipients || [],
            references: mailState.references || [],
            hiddenReferences: mailState.hiddenReferences || [],
          });
        }

        const chatScenario = await getRandomScenario("CHAT");

        // 연출용 최소 노출 시간 — API가 너무 빨리 끝나도 로딩 화면이 순간적으로 스치듯 지나가지 않도록
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, 1600 - elapsed);

        setProgress(100);

        window.setTimeout(() => {
          navigate("/simulation/chat", {
            replace: true,
            state: { chatScenario },
          });
        }, remaining);
      } catch {
        setErrorMessage(
          "메일 저장 또는 다음 상황을 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.",
        );
      }
    };

    run();
  }, [navigate, state]);

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[linear-gradient(135deg,#fbfdff_0%,#f4f8fe_100%)] p-4 sm:p-8">
      <section className="w-full max-w-[620px] rounded-[20px] border border-[#c7d9f6] bg-white px-8 py-14 text-center shadow-[0_20px_55px_rgba(39,92,163,0.11)] sm:px-14">
        <div className="relative mx-auto flex h-28 w-full max-w-[340px] items-center justify-center sm:h-32">
          <span className="absolute size-28 animate-pulse rounded-full bg-[#0868f5]/15 blur-2xl sm:size-32" />

          <img
            src={protalksLogoLarge}
            alt="ProTalks"
            className="relative h-14 w-auto animate-[bounce_2.4s_ease-in-out_infinite] select-none sm:h-16"
            draggable={false}
          />

          <span
            className="absolute top-1 right-4 size-2.5 animate-bounce rounded-full bg-[#8fc1ff] shadow-[0_1px_3px_rgba(39,92,163,0.25)]"
            style={{ animationDelay: "0.15s" }}
          />
          <span
            className="absolute bottom-2 left-6 size-2 animate-bounce rounded-full bg-[#b7d4fa] shadow-[0_1px_3px_rgba(39,92,163,0.25)]"
            style={{ animationDelay: "0.4s" }}
          />
          <span
            className="absolute top-3 left-2 size-1.5 animate-bounce rounded-full bg-[#0868f5]/70"
            style={{ animationDelay: "0.65s" }}
          />
        </div>

        <p className="mt-8 text-sm font-bold text-[#0868f5]">
          다음 시뮬레이션 준비 중
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.04em] text-[#182230] sm:text-3xl">
          채팅 상황을 불러오고 있어요
        </h1>
        <p className="mt-5 text-sm leading-7 text-[#65758b]">
          작성한 메일을 저장하고 다음 업무 상황을 준비하고 있습니다.
          <br className="hidden sm:block" /> 잠시만 기다려주세요.
        </p>

        {errorMessage ? (
          <p className="mt-8 text-sm font-semibold text-[#d4380d]">
            {errorMessage}
          </p>
        ) : (
          <>
            <div className="mx-auto mt-8 h-1.5 w-full max-w-[360px] overflow-hidden rounded-full bg-[#e4edf9]">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#7fb5ff] to-[#0868f5] transition-[width] duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-7 flex items-center justify-center gap-2 text-xs font-semibold text-[#8a98aa]">
              <span className="size-2 rounded-full bg-[#9fc5f7]" />
              메일 작성 완료
              <span className="mx-1 h-px w-5 bg-[#c9d9ec]" />
              <span className="size-2 animate-pulse rounded-full bg-[#0868f5]" />
              채팅 준비
            </div>
          </>
        )}
      </section>
    </main>
  );
};
