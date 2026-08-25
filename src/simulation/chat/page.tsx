import { useState } from "react";
import { useNavigate } from "react-router";

interface Message {
  id: number;
  sender: "manager" | "user";
  text: string;
  time: string;
}

const initialMessages: Message[] = [
  {
    id: 1,
    sender: "manager",
    text: "이번 주 팀 회의 일정 잡아야 하는데, 언제 괜찮으세요?",
    time: "오전 10:15",
  },
  {
    id: 2,
    sender: "user",
    text: "화요일 오후나 수요일 오전은 괜찮을 것 같아요. 장소는 어디가 좋을까요?",
    time: "오전 10:16",
  },
  {
    id: 3,
    sender: "manager",
    text: "그럼 수요일 오전 10시는 어떠세요?",
    time: "오전 10:17",
  },
];

export const ChatPage = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState(initialMessages);
  const [message, setMessage] = useState("");
  const userMessageCount = messages.filter(
    (item) => item.sender === "user",
  ).length;

  const sendMessage = () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    setMessages((current) => [
      ...current,
      { id: Date.now(), sender: "user", text: trimmedMessage, time: "방금" },
    ]);
    setMessage("");
  };

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8">
      <section className="w-full max-w-[1040px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="flex h-14 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6">
          <div>
            <p className="text-xs font-bold text-[#0868f5]">채팅 시뮬레이션</p>
            <h1 className="text-sm font-extrabold text-[#182230]">
              팀 회의 일정 조율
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
              <p className="mt-3 text-sm leading-6 text-[#344054]">
                팀 회의 장소와 시간을 동료들과 조율해주세요.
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
                    지민이
                  </strong>
                  <span className="flex items-center gap-1 text-[11px] text-[#6f7d8f]">
                    <i className="size-1.5 rounded-full bg-[#42b883]" />
                    온라인
                  </span>
                </div>
              </div>
              <span className="flex gap-3 text-[#91a0b2]">
                <span>‹</span>
                <span>›</span>
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-white p-5 sm:p-7">
              {messages.map((item) => (
                <div
                  className={`flex ${item.sender === "user" ? "justify-end" : "justify-start"}`}
                  key={item.id}
                >
                  <div
                    className={`max-w-[75%] ${item.sender === "user" ? "text-right" : "text-left"}`}
                  >
                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-6 ${item.sender === "user" ? "rounded-br-md bg-[#0868f5] text-white shadow-[0_6px_14px_rgba(0,102,240,0.17)]" : "rounded-bl-md border border-[#d8e3f1] bg-white text-[#344054]"}`}
                    >
                      {item.text}
                    </div>
                    <p className="mt-1 text-[10px] text-[#8a98a9]">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <footer className="border-t border-[#e0e8f3] p-4">
              <div className="flex items-end gap-2">
                <textarea
                  className="min-h-12 flex-1 resize-none rounded-xl border border-[#cfdaea] px-4 py-3 text-sm outline-none placeholder:text-[#9aa8ba] focus:border-[#0868f5] focus:ring-3 focus:ring-[#0868f5]/10"
                  value={message}
                  rows={1}
                  placeholder="메시지를 입력하세요..."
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
                  disabled={!message.trim()}
                  onClick={sendMessage}
                >
                  ➤
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-bold text-[#344054]">
                  보낸 메시지 {userMessageCount} / 5회
                </span>
                <button
                  className="rounded-lg bg-[#eaf3ff] px-4 py-2 font-bold text-[#0868f5] transition hover:bg-[#d8eaff]"
                  type="button"
                  onClick={() => navigate("/simulation/result")}
                >
                  시뮬레이션 완료
                </button>
              </div>
            </footer>
          </section>
        </div>
      </section>
    </main>
  );
};
