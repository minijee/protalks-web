import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { ChatTranscriptMessage, Scenario } from "../type";
import {
  sendChatMessage,
  type ChatReplyResponse,
  type SimulationSubmitResponse,
} from "../../api/simulation";

interface DisplayMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  time: string;
}

interface LocationState {
  chatScenario?: Scenario;
}

// 사용자가 5번 발화하면 자동으로 대화를 마무리하고 분석을 시작함 (2026-08-25 확정)
const MAX_USER_TURNS = 5;

const nowLabel = () =>
  new Date().toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const ChatPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const scenario = (state as LocationState | null)?.chatScenario;

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [transcript, setTranscript] = useState<ChatTranscriptMessage[]>([]);
  const [message, setMessage] = useState("");
  const [isWaiting, setIsWaiting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messageId = useRef(0);
  // 가드레일에 걸려 차단됐던 사용자 발화의 transcript 인덱스 — 2026-08-27 버그 수정.
  // 이 인덱스에 해당하는 메시지는 채팅 AI 응답 생성 요청(finish:false)을 보낼 때 실제 내용 대신
  // placeholder로 치환해서 보낸다. 안 그러면 한 번 걸린 욕설이 대화 기록에 계속 남아있어서,
  // 그 이후 정상적인 메시지를 보내도 매번 다시 차단되는 문제가 있었음. 최종 저장(finish:true)
  // 시에는 원본 그대로 보내서 평가(채점 기준표의 정중성 저점 구간)에 실제로 반영되게 함.
  const [blockedIndices, setBlockedIndices] = useState<Set<number>>(new Set());

  // finish:false 호출용 — 이전에 차단됐던 사용자 발화를 placeholder로 치환한 버전
  const sanitizeForModel = (
    arr: ChatTranscriptMessage[],
  ): ChatTranscriptMessage[] =>
    arr.map((m, i) =>
      blockedIndices.has(i) && m.role === "user"
        ? { ...m, content: "(부적절한 표현이 감지되어 필터링됨)" }
        : m,
    );

  const userTurnCount = transcript.filter((m) => m.role === "user").length;

  const appendMessage = (role: "user" | "assistant", text: string) => {
    messageId.current += 1;
    setMessages((current) => [
      ...current,
      { id: messageId.current, role, text, time: nowLabel() },
    ]);
  };

  // ⚠️ 진입 시 AI가 먼저 말을 거는 로직은 없앰 — 시나리오상 사용자가 먼저 대화를 시작해야 함

  const finishSimulation = async (finalTranscript: ChatTranscriptMessage[]) => {
    if (!scenario) return;
    setIsFinishing(true);
    try {
      const res = (await sendChatMessage({
        scenarioId: scenario.scenarioId,
        transcript: finalTranscript,
        finish: true,
      })) as SimulationSubmitResponse;
      navigate("/simulation/result", { state: { result: res } });
    } catch {
      setIsFinishing(false);
      setError("결과 분석 중 문제가 발생했어요. 다시 시도해주세요.");
    }
  };

  const sendMessage = async () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage || !scenario || isWaiting || isFinishing) return;

    const nextTranscript: ChatTranscriptMessage[] = [
      ...transcript,
      { role: "user", content: trimmedMessage },
    ];
    setTranscript(nextTranscript);
    appendMessage("user", trimmedMessage);
    setMessage("");

    const isLastTurn =
      nextTranscript.filter((m) => m.role === "user").length >= MAX_USER_TURNS;

    setIsWaiting(true);
    try {
      // 이전에 차단된 발화가 있으면 placeholder로 치환한 버전을 보내서 반복 차단을 방지
      // (2026-08-27) — 최종 저장 시에는 아래 finishSimulation에서 원본(nextTranscript 계열)을 그대로 보냄.
      const res = (await sendChatMessage({
        scenarioId: scenario.scenarioId,
        transcript: sanitizeForModel(nextTranscript),
        finish: false,
        isLastTurn,
      })) as ChatReplyResponse;

      if (res.blocked) {
        // 방금 보낸 사용자 발화(nextTranscript의 마지막 인덱스)가 가드레일에 걸림 — 이후
        // 대화 컨텍스트에서 이 인덱스는 placeholder로 치환되도록 기록해둠(원본은 transcript에 그대로 유지).
        setBlockedIndices((prev) =>
          new Set(prev).add(nextTranscript.length - 1),
        );
      }

      const finalTranscript: ChatTranscriptMessage[] = [
        ...nextTranscript,
        { role: "assistant", content: res.reply },
      ];
      setTranscript(finalTranscript);
      appendMessage("assistant", res.reply);
      setIsWaiting(false);

      if (isLastTurn) {
        await finishSimulation(finalTranscript);
      }
    } catch {
      setIsWaiting(false);
      setError("메시지 전송 중 문제가 발생했어요. 다시 시도해주세요.");
    }
  };

  if (!scenario) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8 text-center">
        <p className="text-sm font-semibold text-[#65758b]">
          채팅 시나리오 정보를 찾을 수 없어요. 처음부터 다시 시작해주세요.
        </p>
      </main>
    );
  }

  const inputDisabled =
    isWaiting || isFinishing || userTurnCount >= MAX_USER_TURNS;

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8">
      <section className="w-full max-w-[1040px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="flex h-14 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6">
          <div>
            <p className="text-xs font-bold text-[#0868f5]">채팅 시뮬레이션</p>
            <h1 className="text-sm font-extrabold text-[#182230]">
              {scenario.title}
            </h1>
          </div>
          <span className="text-xs font-semibold text-[#65758b]">
            3 / 5 단계
          </span>
        </header>

        <div className="grid min-h-[650px] lg:grid-cols-[230px_1fr]">
          <aside className="border-r border-[#d7e3f4] bg-[#fbfdff] p-5">
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-4">
              <h2 className="text-sm font-extrabold text-[#0868f5]">
                상황 안내
              </h2>
              <p className="mt-3 max-h-[420px] overflow-y-auto pr-1 text-sm leading-6 whitespace-pre-line text-[#344054]">
                {scenario.situationPrompt}
              </p>
            </section>
            <div className="mt-8 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#eaf3ff] text-3xl">
                🕙
              </div>
              <p className="mt-3 text-xs font-semibold text-[#7c899a]">
                명확하고 배려 있게
                <br />
                의견을 전달해보세요.
              </p>
            </div>
          </aside>

          <section className="flex min-h-0 flex-col">
            <div className="flex items-center justify-between border-b border-[#e0e8f3] px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-[#f2ded2] text-lg">
                  👩🏻
                </span>
                <div>
                  <strong className="block text-sm text-[#26364b]">
                    {scenario.counterpartRole}
                  </strong>
                  <span className="flex items-center gap-1 text-[11px] text-[#6f7d8f]">
                    <i className="size-1.5 rounded-full bg-[#42b883]" />
                    온라인
                  </span>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-white p-5 sm:p-7">
              {messages.length === 0 && (
                <div className="grid h-full place-items-center text-center">
                  <p className="text-sm font-semibold text-[#8a98aa]">
                    먼저 메시지를 보내 대화를 시작해보세요.
                  </p>
                </div>
              )}
              {messages.map((item) => (
                <div
                  className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                  key={item.id}
                >
                  <div
                    className={`max-w-[75%] ${item.role === "user" ? "text-right" : "text-left"}`}
                  >
                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-6 ${item.role === "user" ? "rounded-br-md bg-[#0868f5] text-white shadow-[0_6px_14px_rgba(0,102,240,0.17)]" : "rounded-bl-md border border-[#d8e3f1] bg-white text-[#344054]"}`}
                    >
                      {item.text}
                    </div>
                    <p className="mt-1 text-[10px] text-[#8a98a9]">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
              {isWaiting && (
                <div className="flex justify-start">
                  <div className="inline-block rounded-2xl rounded-bl-md border border-[#d8e3f1] bg-white px-4 py-3 text-sm text-[#8a98aa]">
                    입력 중...
                  </div>
                </div>
              )}
            </div>

            <footer className="border-t border-[#e0e8f3] p-4">
              {error && (
                <p className="mb-2 text-xs font-semibold text-[#d4380d]">
                  {error}
                </p>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  className="min-h-12 flex-1 resize-none rounded-xl border border-[#cfdaea] px-4 py-3 text-sm outline-none placeholder:text-[#9aa8ba] focus:border-[#0868f5] focus:ring-3 focus:ring-[#0868f5]/10 disabled:bg-[#f5f7fa]"
                  value={message}
                  rows={1}
                  placeholder="메시지를 입력하세요..."
                  disabled={inputDisabled}
                  onChange={(event) => setMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                />
                <button
                  className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[#0868f5] text-lg text-white transition hover:bg-[#005bd7] disabled:opacity-40"
                  type="button"
                  disabled={!message.trim() || inputDisabled}
                  onClick={sendMessage}
                >
                  ➤
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-bold text-[#344054]">
                  보낸 메시지 {userTurnCount} / {MAX_USER_TURNS}회
                </span>
                <span className="font-semibold text-[#8a98aa]">
                  {isFinishing
                    ? "결과를 분석하고 있어요..."
                    : userTurnCount >= MAX_USER_TURNS
                      ? "대화가 마무리됐어요"
                      : `${MAX_USER_TURNS}번째 메시지를 보내면 자동으로 분석이 시작돼요`}
                </span>
              </div>
            </footer>
          </section>
        </div>
      </section>
    </main>
  );
};
