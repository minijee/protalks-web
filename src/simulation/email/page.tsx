import { useLocation, useNavigate } from "react-router";
import type { EmailSimulationTopic } from "../type";
import { useEffect, useRef, useState } from "react";

interface LocationState {
  topic?: EmailSimulationTopic;
}

const defaultTopic: EmailSimulationTopic = {
  id: 1,
  title: "연차 사용 신청",
  description: "연차 사용을 위해 팀장님께 메일을 작성해주세요.",
  recipient: "최성현 팀장",
  reference: "김나라 대리",
  deadline: "11월 25일(월)",
};

const tips = [
  "받는 사람 확인",
  "적절한 인사말",
  "핵심 내용 전달",
  "마무리 인사",
];

interface Contact {
  name: string;
  email: string;
}

const contacts: Contact[] = [
  { name: "최성현 팀장", email: "seonghyeon.choi@company.com" },
  { name: "김나라 대리", email: "nara.kim@company.com" },
  { name: "이민호 대리", email: "minho.lee@company.com" },
  { name: "박지민 매니저", email: "jimin.park@company.com" },
  { name: "정유진 사원", email: "yujin.jeong@company.com" },
];

const findContact = (name?: string) =>
  contacts.find((contact) => contact.name === name);

export const EmailPage = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const topic = (state as LocationState | null)?.topic || defaultTopic;

  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [recipients, setRecipients] = useState<Contact[]>(() => {
    const contact = findContact(topic.recipient);
    return contact ? [contact] : [];
  });
  const [references, setReferences] = useState<Contact[]>(() => {
    const contact = findContact(topic.reference);
    return contact ? [contact] : [];
  });
  const [hiddenReferences, setHiddenReferences] = useState<Contact[]>([]);

  const handleSubmit = () => {
    navigate("/simulation/chat/loading", {
      state: {
        email: {
          topicId: topic.id,
          recipients,
          references,
          hiddenReferences,
          subject,
          content,
        },
      },
    });
  };
  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8">
      <section className="w-full max-w-[1080px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        {/* 상단 진행 상태 */}
        <header className="flex h-14 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6">
          <h1 className="text-sm font-extrabold text-[#1769d2]">
            메일 시뮬레이션
          </h1>

          <div className="flex items-center gap-2 text-xs font-semibold text-[#59677a]">
            <span className="size-2.5 rounded-full bg-[#0868f5]" />
            <span className="h-px w-5 bg-[#8fb8f7]" />
            <span className="size-2.5 rounded-full border border-[#8fb8f7] bg-white" />
            <span className="h-px w-5 bg-[#8fb8f7]" />
            <span className="size-2.5 rounded-full border border-[#8fb8f7] bg-white" />
            <span className="ml-2">1 / 5 단계</span>
          </div>
        </header>

        <div className="grid min-h-[650px] grid-cols-1 lg:grid-cols-[230px_1fr]">
          {/* 왼쪽 안내 영역 */}
          <aside className="grid content-start gap-4 border-r border-[#d7e3f4] bg-[#fbfdff] p-5">
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-4">
              <h2 className="text-sm font-extrabold text-[#0868f5]">
                상황 안내
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#344054]">
                {topic.description}
              </p>

              <ul className="mt-4 grid gap-2 text-[13px] text-[#344054]">
                {topic.deadline && (
                  <li className="flex gap-2">
                    <span>•</span>
                    <span>
                      연차일: <strong>{topic.deadline}</strong>
                    </span>
                  </li>
                )}

                {topic.reference && (
                  <li className="flex gap-2">
                    <span>•</span>
                    <span>
                      인수인계: <strong>{topic.reference}</strong>
                    </span>
                  </li>
                )}

                <li className="flex gap-2">
                  <span>•</span>
                  <span>긴급 연락처 포함</span>
                </li>
              </ul>
            </section>

            <section className="rounded-xl border border-[#d5e2f3] bg-white p-4">
              <h2 className="text-sm font-extrabold text-[#0868f5]">
                작성 TIP
              </h2>

              <ul className="mt-4 grid gap-3">
                {tips.map((tip) => (
                  <li
                    className="flex items-center gap-2 text-[13px] text-[#344054]"
                    key={tip}
                  >
                    <span className="text-[#0868f5]">✓</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          </aside>

          {/* 오른쪽 메일 작성 영역 */}
          <section className="flex min-w-0 flex-col p-5 sm:p-7">
            <div className="grid gap-3">
              <RecipientSelect
                label="받는 사람"
                placeholder="받는 사람 검색"
                selected={recipients}
                onChange={setRecipients}
              />
              <RecipientSelect
                label="참조"
                placeholder="참조할 사람 검색"
                selected={references}
                onChange={setReferences}
              />
              <RecipientSelect
                label="숨은 참조"
                placeholder="숨은 참조 검색"
                selected={hiddenReferences}
                onChange={setHiddenReferences}
              />

              <label className="grid grid-cols-[80px_1fr] items-center gap-3">
                <span className="text-sm font-bold text-[#344054]">제목</span>

                <input
                  className="h-11 rounded-lg border border-[#cfdaea] px-4 text-sm outline-none transition placeholder:text-[#9aa8ba] focus:border-[#0868f5] focus:ring-3
                    focus:ring-[#0868f5]/10"
                  value={subject}
                  placeholder={`${topic.title} 드립니다.`}
                  onChange={(event) => setSubject(event.target.value)}
                />
              </label>
            </div>

            {/* 에디터 */}
            <div className="mt-4 overflow-hidden rounded-xl border border-[#cfdaea]">
              <div className="flex h-12 items-center gap-1 border-b border-[#dde6f2] bg-[#fbfdff] px-3">
                <ToolbarButton label="굵게">
                  <strong>B</strong>
                </ToolbarButton>

                <ToolbarButton label="기울임">
                  <em>I</em>
                </ToolbarButton>

                <ToolbarButton label="밑줄">
                  <span className="underline">U</span>
                </ToolbarButton>

                <span className="mx-2 h-5 w-px bg-[#d6e0ed]" />

                <ToolbarButton label="목록">☷</ToolbarButton>
                <ToolbarButton label="번호 목록">☰</ToolbarButton>
                <ToolbarButton label="링크">🔗</ToolbarButton>
                <ToolbarButton label="이모지">☺</ToolbarButton>

                <button
                  className="ml-auto rounded-md px-2 py-1 text-lg text-[#344054] hover:bg-[#eaf3ff]"
                  type="button"
                  aria-label="더보기"
                >
                  ···
                </button>
              </div>

              <textarea
                className="min-h-[280px] w-full resize-none p-5 text-sm leading-7 text-[#344054] outline-none placeholder:text-[#9aa8ba]"
                value={content}
                placeholder="메일 내용을 작성하세요..."
                onChange={(event) => setContent(event.target.value)}
              />
            </div>

            {/* 하단 버튼 */}
            <footer className="mt-auto flex items-center justify-between pt-5">
              <button
                className="h-11 rounded-lg border border-[#cfdaea] bg-white px-6 text-sm font-bold text-[#344054] transition hover:bg-[#f5f8fc]"
                type="button"
              >
                임시저장
              </button>

              <button
                className="flex h-11 items-center gap-3 rounded-lg bg-linear-to-r from-[#0873f9] to-[#005de9] px-8 text-sm font-bold text-white shadow-[0_8px_18px_rgba(0,102,240,0.2)]
                  transition hover:-translate-y-px"
                type="button"
                onClick={handleSubmit}
              >
                메일 보내기
                <span aria-hidden="true">→</span>
              </button>
            </footer>
          </section>
        </div>
      </section>
    </main>
  );
};

interface RecipientSelectProps {
  label: string;
  placeholder: string;
  selected: Contact[];
  onChange: (contacts: Contact[]) => void;
}

const RecipientSelect = ({
  label,
  placeholder,
  selected,
  onChange,
}: RecipientSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeDropdown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", closeDropdown);
    return () => document.removeEventListener("mousedown", closeDropdown);
  }, []);

  const filteredContacts = contacts.filter((contact) => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery =
      contact.name.toLowerCase().includes(normalizedQuery) ||
      contact.email.toLowerCase().includes(normalizedQuery);
    const isNotSelected = !selected.some(
      (selectedContact) => selectedContact.email === contact.email,
    );
    return matchesQuery && isNotSelected;
  });

  const selectContact = (contact: Contact) => {
    onChange([...selected, contact]);
    setQuery("");
  };

  const removeContact = (email: string) => {
    onChange(selected.filter((contact) => contact.email !== email));
  };

  return (
    <div className="grid grid-cols-[80px_1fr] items-start gap-3">
      <span className="pt-3 text-sm font-bold text-[#344054]">{label}</span>

      <div className="relative" ref={containerRef}>
        <div
          className={`flex min-h-11 cursor-text flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1.5 text-sm transition ${isOpen ? "border-[#0868f5] ring-3 ring-[#0868f5]/10" : "border-[#cfdaea]"}`}
          onClick={() => setIsOpen(true)}
        >
          {selected.map((contact) => (
            <span
              className="inline-flex items-center gap-1.5 rounded-md bg-[#eaf3ff] px-2.5 py-1.5 text-[13px] font-bold text-[#0868f5]"
              key={contact.email}
            >
              {contact.name}
              <button
                className="grid size-4 place-items-center rounded-full text-[#5d87c1] transition hover:bg-[#d4e7ff] hover:text-[#174f9e]"
                type="button"
                aria-label={`${contact.name} 삭제`}
                onClick={(event) => {
                  event.stopPropagation();
                  removeContact(contact.email);
                }}
              >
                ×
              </button>
            </span>
          ))}

          <input
            className="h-7 min-w-[150px] flex-1 bg-transparent px-1 text-[13px] text-[#344054] outline-none placeholder:text-[#9aa8ba]"
            value={query}
            placeholder={
              selected.length === 0 ? placeholder : "이름 또는 이메일 검색"
            }
            role="combobox"
            aria-expanded={isOpen}
            aria-label={label}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setIsOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setIsOpen(false);
                setQuery("");
              }
              if (event.key === "Enter" && filteredContacts[0]) {
                event.preventDefault();
                selectContact(filteredContacts[0]);
              }
            }}
          />
        </div>

        {isOpen && (
          <div className="absolute top-[calc(100%+6px)] right-0 left-0 z-30 overflow-hidden rounded-xl border border-[#cfdaea] bg-white shadow-[0_12px_28px_rgba(39,70,111,0.15)]">
            <div className="border-b border-[#e3eaf3] px-3 py-2 text-[11px] font-bold text-[#7b899c]">
              구성원 검색 결과
            </div>

            <ul className="max-h-52 overflow-y-auto py-1" role="listbox">
              {filteredContacts.length > 0 ? (
                filteredContacts.map((contact) => (
                  <li key={contact.email}>
                    <button
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-[#f1f7ff] focus:bg-[#f1f7ff] focus:outline-none"
                      type="button"
                      onClick={() => selectContact(contact)}
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eaf3ff] text-xs font-extrabold text-[#0868f5]">
                        {contact.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0">
                        <strong className="block text-[13px] text-[#344054]">
                          {contact.name}
                        </strong>
                        <span className="block truncate text-xs text-[#8b98aa]">
                          {contact.email}
                        </span>
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-4 py-6 text-center text-[13px] text-[#8b98aa]">
                  검색 결과가 없습니다.
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

const ToolbarButton = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => {
  return (
    <button
      className="flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-[#344054] hover:bg-[#eaf3ff]"
      type="button"
      aria-label={label}
    >
      {children}
    </button>
  );
};
