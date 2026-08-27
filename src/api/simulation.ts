// 시뮬레이션 관련 API 호출 모음 (2026-08-25 백엔드 연동)
import { http } from "./client";
import type {
  Contact,
  Evaluation,
  Scenario,
  ChatTranscriptMessage,
} from "../simulation/type";

// GET /scenarios/random?type=MAIL|CHAT
export const getRandomScenario = (type: "MAIL" | "CHAT") =>
  http.get<Scenario>(`/scenarios/random?type=${type}`);

// POST /simulation/mail/submit
export interface MailSubmitPayload {
  scenarioId: string;
  mailTitle: string;
  mailBody: string;
  recipients: Contact[];
  references: Contact[];
  hiddenReferences: Contact[];
}

export interface SimulationSubmitResponse {
  attemptId: string;
  paired: boolean;
  message?: string;
  evaluation?: Evaluation;
  shareToken?: string;
}

export const submitMail = (payload: MailSubmitPayload) =>
  http.post<SimulationSubmitResponse, MailSubmitPayload>(
    "/simulation/mail/submit",
    payload,
  );

// POST /simulation/chat/message
export interface ChatMessagePayload {
  scenarioId: string;
  transcript: ChatTranscriptMessage[];
  finish: boolean;
  // finish:false일 때만 의미 있음 — 사용자의 5번째(마지막) 발화에 대한 응답 요청
  isLastTurn?: boolean;
}

export interface ChatReplyResponse {
  reply: string;
  // Bedrock Guardrails(2026-08-27) — 이번 사용자 발화가 가드레일에 걸려 차단됐는지 여부.
  // true면 프론트가 이후 대화 컨텍스트에서 해당 발화를 placeholder로 치환해 반복 차단을 방지한다.
  blocked?: boolean;
}

// finish:false → ChatReplyResponse, finish:true → SimulationSubmitResponse
export const sendChatMessage = (
  payload: ChatMessagePayload,
): Promise<ChatReplyResponse | SimulationSubmitResponse> =>
  http.post<ChatReplyResponse | SimulationSubmitResponse, ChatMessagePayload>(
    "/simulation/chat/message",
    payload,
  );

// GET /public/results/{share_token} — 인증 불필요, 공유 링크에서 사용
export interface PublicResult {
  evaluationId: string;
  mail: Evaluation["mail"];
  chat: Evaluation["chat"];
  overall: Evaluation["overall"];
  impactPoints: { original: string; suggested: string }[];
}

export const getPublicResult = (shareToken: string) =>
  http.get<PublicResult>(`/public/results/${shareToken}`);
