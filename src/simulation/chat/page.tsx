import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import type { ChatTranscriptMessage, Scenario } from "../type";
import {
  getRandomScenario,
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

// 메시지 텍스트 안의 "@이름" 패턴을 파란 뱃지 스타일로 강조해서 렌더링.
// 입력창 오버레이와 채팅 말풍선 양쪽에서 재사용한다.
const renderMentionHighlights = (text: string) =>
  text.split(/(@[^\s@]+)/g).map((part, index) =>
    part.startsWith("@") && part.length > 1 ? (
      <span
        key={index}
        className="rounded bg-[#eaf3ff] px-0.5 font-bold text-[#0868f5]"
      >
        {part}
      </span>
    ) : (
      <span key={index}>{part}</span>
    ),
  );

interface ParsedCharacter {
  name: string;
  role: string;
  description: string;
}

interface ParsedMaterial {
  label: string;
  value: string;
}

interface ParsedMission {
  tag: string | null;
  instruction: string;
}

interface ParsedSituation {
  summary: string;
  characters: ParsedCharacter[];
  materials: ParsedMaterial[];
  missions: ParsedMission[];
  hasStructuredSections: boolean;
}

const missionTagStyles: Record<string, { bg: string; text: string }> = {
  이해력: { bg: "#eaf3ff", text: "#0868f5" },
  "명확도/공적 매너": { bg: "#fff3e0", text: "#c98a1f" },
  "정확도/표현력": { bg: "#eafaf0", text: "#1f9d55" },
  "형식/공적 매너": { bg: "#f3eaff", text: "#7b3fe4" },
  default: { bg: "#f1f3f6", text: "#5d6b7e" },
};

// situationPrompt를 "[등장인물 및 역할] / [기초 자료] / [미션]" 섹션 단위로 파싱.
// 실제 데이터는 줄바꿈 없이 한 줄로 이어져 있으므로, "N. " / "- 라벨:" / "[태그]" 같은
// 패턴 "앞"에서 lookahead로 끊어내는 방식으로 항목을 분리한다.
const parseSituationPrompt = (prompt: string): ParsedSituation => {
  // DB에 실제 줄바꿈 대신 리터럴 "\n"(백슬래시+n) 두 글자가 그대로 들어있는 경우까지
  // 방어적으로 공백으로 정규화 — 실제 줄바꿈 문자에는 영향 없음
  const normalized = prompt.replace(/\\n/g, " ");
  const summary = normalized.split("[")[0].trim();

  const sections: Record<string, string> = {};
  // "미션" 섹션 내부에 [이해력] 같은 태그가 또 대괄호로 들어있어서, 아무 대괄호나
  // 섹션 경계로 보면 안 됨 — 실제 상위 섹션 이름 3개만 경계로 인정한다.
  const sectionRegex =
    /\[(등장인물 및 역할|기초 자료|미션)\]\s*([\s\S]*?)(?=\[(?:등장인물 및 역할|기초 자료|미션)\]|$)/g;
  let match: RegExpExecArray | null;
  while ((match = sectionRegex.exec(normalized)) !== null) {
    sections[match[1].trim()] = match[2].trim();
  }

  const characters: ParsedCharacter[] = (sections["등장인물 및 역할"] ?? "")
    .split(/(?=\d+\.\s)/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const cleaned = item.replace(/^\d+\.\s*/, "");
      // "이름 (역할): 설명" 형태 우선 시도
      const withRole = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*:\s*(.*)$/);
      if (withRole) {
        return {
          name: withRole[1].trim(),
          role: withRole[2].trim(),
          description: withRole[3].trim(),
        };
      }
      // 역할 괄호가 없는 "이름: 설명" 형태(예: "팀원 전원: 협업 대상 동료") 대응
      const withoutRole = cleaned.match(/^(.+?)\s*:\s*(.*)$/);
      if (withoutRole) {
        return {
          name: withoutRole[1].trim(),
          role: "",
          description: withoutRole[2].trim(),
        };
      }
      return { name: cleaned, role: "", description: "" };
    });

  const materials: ParsedMaterial[] = (sections["기초 자료"] ?? "")
    // 값 안에 "->" 같은 하이픈이 섞여 있어도 새 항목으로 오인하지 않도록,
    // 라벨 부분에는 하이픈이 없다는 조건을 추가해서 경계를 더 엄격하게 판정
    .split(/(?=-\s*[^:-]+:)/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const cleaned = item.replace(/^-\s*/, "");
      const [label, ...rest] = cleaned.split(":");
      return { label: label.trim(), value: rest.join(":").trim() };
    });

  const missions: ParsedMission[] = (sections["미션"] ?? "")
    .split(/(?=\d+\.\s*\[)/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const cleaned = item.replace(/^\d+\.\s*/, "");
      const tagged = cleaned.match(/^\[([^\]]+)\]\s*(.*)$/);
      return tagged
        ? { tag: tagged[1].trim(), instruction: tagged[2].trim() }
        : { tag: null, instruction: cleaned };
    });

  return {
    summary,
    characters,
    materials,
    missions,
    hasStructuredSections: Object.keys(sections).length > 0,
  };
};

export const ChatPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const initialScenario = (state as LocationState | null)?.chatScenario;

  const [scenario, setScenario] = useState<Scenario | undefined>(
    initialScenario,
  );
  const situation = scenario
    ? parseSituationPrompt(scenario.situationPrompt)
    : null;

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [transcript, setTranscript] = useState<ChatTranscriptMessage[]>([]);
  const [message, setMessage] = useState("");
  const [isWaiting, setIsWaiting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isSwitchingScenario, setIsSwitchingScenario] = useState(false);
  const [showCompletionBadge, setShowCompletionBadge] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const messageId = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  // 가드레일에 걸려 차단됐던 사용자 발화의 transcript 인덱스 — 2026-08-27 버그 수정.
  // 이 인덱스에 해당하는 메시지는 채팅 AI 응답 생성 요청(finish:false)을 보낼 때 실제 내용 대신
  // placeholder로 치환해서 보낸다. 안 그러면 한 번 걸린 욕설이 대화 기록에 계속 남아있어서,
  // 그 이후 정상적인 메시지를 보내도 매번 다시 차단되는 문제가 있었음. 최종 저장(finish:true)
  // 시에는 원본 그대로 보내서 평가(채점 기준표의 정중성 저점 구간)에 실제로 반영되게 함.
  const [blockedIndices, setBlockedIndices] = useState<Set<number>>(new Set());

  const userTurnCount = transcript.filter((m) => m.role === "user").length;
  const inputDisabled =
    isWaiting || isFinishing || userTurnCount >= MAX_USER_TURNS;

  // situationPrompt의 등장인물 목록에서 역할이 counterpartRole과 일치하는 인물을 찾아
  // 실제 이름(예: Sarah Johnson)을 표시 — 못 찾으면 역할 텍스트로 대체
  const counterpartName =
    situation?.characters.find((c) => c.role === scenario?.counterpartRole)
      ?.name ?? scenario?.counterpartRole;

  // 메시지를 보내고 응답을 받아 다시 입력 가능해질 때마다 입력창에 자동으로 커서를 둠
  useEffect(() => {
    if (!inputDisabled) {
      textareaRef.current?.focus();
    }
  }, [inputDisabled]);

  // 새 메시지가 오갈 때마다 항상 마지막 메시지가 보이도록 자동 스크롤.
  // scrollIntoView는 필요하다고 판단되면 바깥 페이지 스크롤까지 같이 움직여서,
  // 페이지 전체에 이미 스크롤이 생긴 상태에서는 메시지를 주고받을 때마다
  // 화면 전체가 출렁이는 원인이 됐음 — 채팅 목록 컨테이너의 scrollTop만
  // 직접 조작해서 바깥 페이지는 건드리지 않도록 함.
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, isWaiting]);

  const mentionNames = situation
    ? Array.from(
        new Set(situation.characters.map((c) => c.name).filter(Boolean)),
      )
    : [];
  const mentionCandidates =
    mentionQuery === null
      ? []
      : mentionNames
          .filter((name) =>
            name.toLowerCase().includes(mentionQuery.toLowerCase()),
          )
          .slice(0, 5);

  // finish:false 호출용 — 이전에 차단됐던 사용자 발화를 placeholder로 치환한 버전
  const sanitizeForModel = (
    arr: ChatTranscriptMessage[],
  ): ChatTranscriptMessage[] =>
    arr.map((m, i) =>
      blockedIndices.has(i) && m.role === "user"
        ? { ...m, content: "(부적절한 표현이 감지되어 필터링됨)" }
        : m,
    );

  const appendMessage = (role: "user" | "assistant", text: string) => {
    messageId.current += 1;
    setMessages((current) => [
      ...current,
      { id: messageId.current, role, text, time: nowLabel() },
    ]);
  };

  // @이름 자동완성에서 항목을 선택했을 때, 입력창의 "@검색어" 부분을 "@이름 "으로 치환
  const insertMention = (name: string) => {
    const textarea = textareaRef.current;
    const cursor = textarea?.selectionStart ?? message.length;
    const before = message.slice(0, cursor);
    const after = message.slice(cursor);
    const match = before.match(/(?:^|\s)@([^\s@]*)$/);
    if (!match) return;

    const hasLeadingWhitespace = /^\s/.test(match[0]);
    const mentionStart =
      before.length - match[0].length + (hasLeadingWhitespace ? 1 : 0);
    const newBefore = `${before.slice(0, mentionStart)}@${name} `;
    const newMessage = newBefore + after;

    setMessage(newMessage);
    setMentionQuery(null);

    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(newBefore.length, newBefore.length);
    });
  };

  const handleMessageChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setMessage(value);

    const cursor = event.target.selectionStart ?? value.length;
    const before = value.slice(0, cursor);
    const mentionMatch = before.match(/(?:^|\s)@([^\s@]*)$/);
    setMentionQuery(mentionMatch ? mentionMatch[1] : null);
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
    setMentionQuery(null);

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
        // 바로 분석 오버레이로 덮지 않고, 마지막 답변을 읽고 "대화 마무리" 배지를 볼 시간을 충분히 준 뒤 넘어감
        setShowCompletionBadge(true);
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        await finishSimulation(finalTranscript);
      }
    } catch {
      setIsWaiting(false);
      setError("메시지 전송 중 문제가 발생했어요. 다시 시도해주세요.");
    }
  };

  // 사용자가 맘에 들지 않는 주제를 다시 뽑을 수 있도록 하는 버튼용 핸들러.
  // 대화가 이미 시작됐으면(userTurnCount > 0) 버튼 자체를 비활성화해서 호출되지 않음.
  const handleSwitchScenario = async () => {
    setIsSwitchingScenario(true);
    setError(null);
    try {
      const nextScenario = await getRandomScenario("CHAT");
      setScenario(nextScenario);
      setTranscript([]);
      setMessages([]);
      setBlockedIndices(new Set());
      setMessage("");
      setMentionQuery(null);
      setShowCompletionBadge(false);
    } catch {
      setError("다른 상황을 불러오는 중 문제가 발생했어요. 다시 시도해주세요.");
    } finally {
      setIsSwitchingScenario(false);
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

  return (
    <main className="min-h-[calc(100dvh-4rem)] bg-[#f5f9ff] p-4 sm:grid sm:place-items-center sm:p-8">
      <section className="relative w-full max-w-[1040px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        {isFinishing && (
          <div className="absolute inset-0 z-30 grid place-items-center bg-white/75 backdrop-blur-md">
            <div className="flex flex-col items-center gap-5 rounded-2xl bg-white/95 px-12 py-10 shadow-[0_24px_60px_rgba(39,92,163,0.16)]">
              <div className="relative size-12">
                <span className="absolute inset-0 rounded-full border-[3px] border-[#e4edf9]" />
                <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#0868f5] border-r-[#0868f5]" />
              </div>
              <div className="text-center">
                <p className="text-base font-extrabold tracking-[-0.02em] text-[#182230]">
                  대화 내용을 분석하고 있어요
                </p>
                <p className="mt-1.5 text-xs font-semibold text-[#8a98aa]">
                  평가 결과를 준비하는 중이에요. 잠시만 기다려주세요.
                </p>
              </div>
            </div>
          </div>
        )}

        <header className="flex h-14 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6">
          <h1 className="text-sm font-extrabold text-[#1769d2]">
            채팅 시뮬레이션
          </h1>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#eaf3ff] px-3 py-1 text-xs font-bold text-[#0868f5]">
              {scenario.title}
            </span>
            <button
              type="button"
              className="flex h-7 items-center gap-1 rounded-md border border-[#cfdaea] bg-white px-2.5 text-[11px] font-extrabold text-[#5d6b7e] transition hover:border-[#0868f5]/40 hover:text-[#0868f5] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={isSwitchingScenario || userTurnCount > 0}
              title={
                userTurnCount > 0
                  ? "대화를 시작한 후에는 상황을 변경할 수 없어요"
                  : "다른 상황을 뽑아요"
              }
              onClick={handleSwitchScenario}
            >
              🔄 {isSwitchingScenario ? "불러오는 중" : "다른 상황"}
            </button>
          </div>
        </header>

        {/* 상황 안내 - 채팅방 상단 */}
        <section className="border-b border-[#e3ebf6] p-5 sm:px-7 sm:py-6">
          <h2 className="text-sm font-extrabold text-[#0868f5]">상황 안내</h2>

          <p className="mt-2 text-sm leading-6 text-[#344054]">
            {situation!.summary}
          </p>

          {situation!.hasStructuredSections &&
            (situation!.characters.length > 0 ||
              situation!.materials.length > 0) && (
              <div className="mt-4 grid gap-3 border-t border-[#eef2f8] pt-4 sm:grid-cols-2 sm:gap-5">
                {situation!.characters.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-[#8b98aa]">
                      등장인물 및 역할
                    </h3>
                    <ul className="mt-1.5 grid gap-1">
                      {situation!.characters.map((character, index) => (
                        <li
                          className="text-[12.5px] leading-[1.45] text-[#344054]"
                          key={index}
                        >
                          <span className="font-bold text-[#101828]">
                            {character.name}
                          </span>
                          {character.role && (
                            <span className="text-[#5d6b7e]">
                              {" "}
                              · {character.role}
                            </span>
                          )}
                          {character.description && (
                            <span className="text-[#8b98aa]">
                              {" "}
                              — {character.description}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {situation!.materials.length > 0 && (
                  <div className="sm:border-l sm:border-[#eef2f8] sm:pl-5">
                    <h3 className="text-xs font-bold text-[#8b98aa]">
                      기초 자료
                    </h3>
                    <dl className="mt-1.5 grid gap-1">
                      {situation!.materials.map((material, index) => (
                        <div
                          className="text-[12.5px] leading-[1.45]"
                          key={index}
                        >
                          <dt className="inline font-bold text-[#101828]">
                            {material.label}
                          </dt>
                          <dd className="inline text-[#8b98aa]">
                            {" "}
                            — {material.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

          {!situation!.hasStructuredSections && (
            <p className="mt-3 text-xs font-semibold text-[#7c899a]">
              🕙 명확하고 배려 있게 의견을 전달해보세요.
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr]">
          {/* 왼쪽 미션 영역 */}
          <aside className="border-r border-[#d7e3f4] bg-[#fbfdff] p-5">
            <h2 className="text-sm font-extrabold text-[#0868f5]">
              {situation!.missions.length > 0 ? "🎯 미션" : "채팅 TIP"}
            </h2>

            {situation!.missions.length > 0 ? (
              <ol className="mt-3 grid gap-2.5">
                {situation!.missions.map((mission, index) => {
                  const style = mission.tag
                    ? (missionTagStyles[mission.tag] ??
                      missionTagStyles.default)
                    : missionTagStyles.default;
                  return (
                    <li
                      className="rounded-lg border border-[#e3ebf6] bg-white p-2.5 shadow-[0_1px_3px_rgba(39,70,111,0.06)]"
                      key={index}
                    >
                      {mission.tag && (
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: style.bg,
                            color: style.text,
                          }}
                        >
                          {mission.tag}
                        </span>
                      )}
                      <p className="mt-1 text-[12.5px] leading-[1.45] text-[#344054]">
                        {mission.instruction}
                      </p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-xs font-semibold text-[#7c899a]">
                🕙 명확하고 배려 있게 의견을 전달해보세요.
              </p>
            )}
          </aside>

          {/* 오른쪽 채팅 영역 */}
          <section className="flex h-[560px] flex-col">
            <div className="flex items-center justify-between border-b border-[#e0e8f3] px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-[#f2ded2] text-lg">
                  👩🏻
                </span>
                <div>
                  <strong className="block text-sm text-[#26364b]">
                    {counterpartName}
                  </strong>
                  <span className="flex items-center gap-1 text-[11px] text-[#6f7d8f]">
                    <i className="size-1.5 rounded-full bg-[#42b883]" />
                    {scenario.counterpartRole} · 온라인
                  </span>
                </div>
              </div>

              {/* 남은 발화 기회 표시 — 5등분 진행률 바 */}
              <div className="flex items-center gap-2">
                <div className="flex w-28 items-center gap-1 sm:w-36">
                  {Array.from({ length: MAX_USER_TURNS }).map((_, index) => (
                    <div
                      key={index}
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e4edf9]"
                    >
                      <div
                        className={`h-full rounded-full bg-linear-to-r from-[#7fb5ff] to-[#0868f5] transition-all duration-500 ease-out ${
                          index === userTurnCount && isWaiting
                            ? "animate-pulse"
                            : ""
                        }`}
                        style={{
                          width:
                            index < userTurnCount
                              ? "100%"
                              : index === userTurnCount && isWaiting
                                ? "60%"
                                : "0%",
                        }}
                      />
                    </div>
                  ))}
                </div>
                <span className="text-[11px] font-bold whitespace-nowrap text-[#5d6b7e]">
                  {isFinishing
                    ? "분석 중..."
                    : userTurnCount >= MAX_USER_TURNS
                      ? "대화 마무리"
                      : userTurnCount === MAX_USER_TURNS - 1
                        ? "마지막 메시지예요!"
                        : `${MAX_USER_TURNS - userTurnCount}번 남음`}
                </span>
              </div>
            </div>

            <div
              ref={messagesContainerRef}
              className="flex-1 space-y-4 overflow-y-auto bg-white p-5 sm:p-7"
            >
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
                      {renderMentionHighlights(item.text)}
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
              {showCompletionBadge && (
                <div className="flex justify-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eafaf0] px-4 py-2 text-xs font-bold text-[#1f9d55]">
                    ✅ 대화가 마무리됐어요 · 결과를 분석할게요
                  </span>
                </div>
              )}
            </div>

            <footer className="border-t border-[#e0e8f3] p-4">
              {error && (
                <p className="mb-2 text-xs font-semibold text-[#d4380d]">
                  {error}
                </p>
              )}
              <p className="mb-2 text-[11px] font-semibold text-[#8a98aa]">
                💡 @이름을 입력하면 자동완성으로 인물을 태그할 수 있어요.
              </p>
              <div className="flex items-end gap-2">
                <div className="relative flex-1">
                  <div
                    ref={overlayRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl border border-transparent px-4 py-3 text-base leading-6 whitespace-pre-wrap break-words text-[#344054] sm:text-sm"
                  >
                    {message ? renderMentionHighlights(message) : null}
                  </div>
                  <textarea
                    ref={textareaRef}
                    className="min-h-12 w-full resize-none rounded-xl border border-[#cfdaea] bg-transparent px-4 py-3 text-base leading-6 text-transparent caret-[#182230] outline-none placeholder:text-[#9aa8ba] focus:border-[#0868f5] focus:ring-3 focus:ring-[#0868f5]/10 disabled:bg-[#f5f7fa] sm:text-sm"
                    value={message}
                    rows={1}
                    placeholder="메시지를 입력하세요... (@이름으로 태그 가능)"
                    disabled={inputDisabled}
                    onChange={handleMessageChange}
                    onScroll={(event) => {
                      if (overlayRef.current) {
                        overlayRef.current.scrollTop =
                          event.currentTarget.scrollTop;
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        mentionQuery !== null &&
                        mentionCandidates.length > 0
                      ) {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          insertMention(mentionCandidates[0]);
                          return;
                        }
                        if (event.key === "Escape") {
                          setMentionQuery(null);
                          return;
                        }
                      }
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        sendMessage();
                      }
                    }}
                  />

                  {mentionQuery !== null && mentionCandidates.length > 0 && (
                    <div className="absolute bottom-full left-0 z-20 mb-2 w-56 overflow-hidden rounded-xl border border-[#cfdaea] bg-white shadow-[0_12px_28px_rgba(39,70,111,0.15)]">
                      <div className="border-b border-[#e3eaf3] px-3 py-2 text-[11px] font-bold text-[#7b899c]">
                        인물 태그
                      </div>
                      <ul className="max-h-40 overflow-y-auto py-1">
                        {mentionCandidates.map((name) => (
                          <li key={name}>
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-semibold text-[#344054] transition hover:bg-[#f1f7ff]"
                              onMouseDown={(event) => {
                                event.preventDefault();
                                insertMention(name);
                              }}
                            >
                              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#eaf3ff] text-[11px] font-extrabold text-[#0868f5]">
                                {name.slice(0, 1)}
                              </span>
                              @{name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <button
                  className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[#0868f5] text-lg text-white transition hover:bg-[#005bd7] disabled:opacity-40"
                  type="button"
                  disabled={!message.trim() || inputDisabled}
                  onClick={sendMessage}
                >
                  ➤
                </button>
              </div>
            </footer>
          </section>
        </div>
      </section>
    </main>
  );
};
