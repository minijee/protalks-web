import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Contact } from "../../type";
import { getRandomScenario, submitMail } from "../../../api/simulation";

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
        <div className="relative mx-auto grid size-24 place-items-center rounded-[26px] bg-[#eaf3ff]">
          <span className="text-4xl" aria-hidden="true">
            💬
          </span>
          <span className="absolute -right-1 -bottom-1 size-7 animate-spin rounded-full border-[3px] border-[#b7d4fa] border-t-[#0868f5]" />
        </div>

        <p className="mt-8 text-sm font-bold text-[#0868f5]">
          다음 시뮬레이션 준비 중
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#182230] sm:text-3xl">
          채팅 상황을 불러오고 있어요
        </h1>
        <p className="mt-4 text-sm leading-6 text-[#65758b]">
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
              <div className="h-full w-2/3 animate-pulse rounded-full bg-linear-to-r from-[#7fb5ff] to-[#0868f5]" />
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
