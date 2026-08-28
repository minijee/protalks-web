import { useLocation, useNavigate } from "react-router";
import type { Contact, Scenario } from "../type";
import { useEffect, useRef, useState } from "react";

interface LocationState {
  scenario?: Scenario;
}

// 룰렛 페이지를 거치지 않고 직접 들어온 경우를 대비한 안전장치용 폴백
const fallbackScenario: Scenario = {
  scenarioId: "",
  title: "연차 사용 신청",
  situationPrompt: "연차 사용을 위해 팀장님께 메일을 작성해주세요.",
  counterpartRole: "팀장",
  difficulty: 2,
  contacts: [],
};

const tips = [
  "받는 사람 확인",
  "적절한 인사말",
  "핵심 내용 전달",
  "마무리 인사",
];

const missionTagStyles: Record<
  string,
  { bar: string; bg: string; text: string }
> = {
  이해력: { bar: "#0868f5", bg: "#eaf3ff", text: "#0868f5" },
  "명확도/공적 매너": { bar: "#c98a1f", bg: "#fff3e0", text: "#c98a1f" },
  "정확도/표현력": { bar: "#1f9d55", bg: "#eafaf0", text: "#1f9d55" },
  "형식/공적 매너": { bar: "#7b3fe4", bg: "#f3eaff", text: "#7b3fe4" },
  default: { bar: "#8b98aa", bg: "#f1f3f6", text: "#5d6b7e" },
};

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

export const EmailPage = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const scenario =
    (state as LocationState | null)?.scenario || fallbackScenario;
  const contacts = scenario.contacts ?? [];
  const situation = parseSituationPrompt(scenario.situationPrompt);

  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  // ⚠️ 정답 수신자/참조는 서버가 절대 내려주지 않으므로 자동 선택하지 않고
  //    사용자가 contacts 목록에서 직접 골라야 함
  const [recipients, setRecipients] = useState<Contact[]>([]);
  const [references, setReferences] = useState<Contact[]>([]);
  const [hiddenReferences, setHiddenReferences] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!subject.trim() || !content.trim()) {
      setError("제목과 본문을 모두 작성해주세요.");
      return;
    }
    if (recipients.length === 0) {
      setError("받는 사람을 한 명 이상 선택해주세요.");
      return;
    }
    setError(null);

    navigate("/simulation/chat/loading", {
      state: {
        mailScenarioId: scenario.scenarioId,
        mailTitle: subject,
        mailBody: content,
        recipients,
        references,
        hiddenReferences,
      },
    });
  };
  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#f5f9ff] p-4 sm:p-8">
      <section className="w-full max-w-[1140px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        {/* 상단 헤더 */}
        <header className="flex h-14 items-center justify-between border-b border-[#d7e3f4] bg-[#fbfdff] px-6">
          <h1 className="text-sm font-extrabold text-[#1769d2]">
            메일 시뮬레이션
          </h1>

          <span className="rounded-full bg-[#eaf3ff] px-3 py-1 text-xs font-bold text-[#0868f5]">
            {scenario.title}
          </span>
        </header>

        {/* 상황 안내 - 요약 + 등장인물 + 기초 자료 */}
        <section className="border-b border-[#e3ebf6] p-5 sm:px-7 sm:py-6">
          <h2 className="text-sm font-extrabold text-[#0868f5]">상황 안내</h2>

          <p className="mt-2 text-sm leading-6 text-[#344054]">
            {situation.summary}
          </p>

          {situation.hasStructuredSections &&
            (situation.characters.length > 0 ||
              situation.materials.length > 0) && (
              <div className="mt-4 grid gap-3 border-t border-[#eef2f8] pt-4 sm:grid-cols-2 sm:gap-5">
                {situation.characters.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-[#8b98aa]">
                      등장인물 및 역할
                    </h3>
                    <ul className="mt-1.5 grid gap-1">
                      {situation.characters.map((character, index) => (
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

                {situation.materials.length > 0 && (
                  <div className="sm:border-l sm:border-[#eef2f8] sm:pl-5">
                    <h3 className="text-xs font-bold text-[#8b98aa]">
                      기초 자료
                    </h3>
                    <dl className="mt-1.5 grid gap-1">
                      {situation.materials.map((material, index) => (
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
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr]">
          {/* 왼쪽 미션 영역 */}
          <aside className="border-r border-[#d7e3f4] bg-[#fbfdff] p-5">
            <h2 className="text-sm font-extrabold text-[#0868f5]">
              {situation.missions.length > 0 ? "🎯 미션" : "작성 TIP"}
            </h2>

            {situation.missions.length > 0 ? (
              <ol className="mt-3 grid gap-2.5">
                {situation.missions.map((mission, index) => {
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
              <ul className="mt-3 grid gap-2.5">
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
            )}
          </aside>

          {/* 오른쪽 메일 작성 영역 */}
          <section className="flex min-w-0 flex-col p-5 sm:p-7">
            <div className="grid gap-3">
              <RecipientSelect
                label="받는 사람"
                placeholder="받는 사람 검색"
                contacts={contacts}
                selected={recipients}
                onChange={setRecipients}
              />
              <RecipientSelect
                label="참조"
                placeholder="참조할 사람 검색"
                contacts={contacts}
                selected={references}
                onChange={setReferences}
              />
              <RecipientSelect
                label="숨은 참조"
                placeholder="숨은 참조 검색"
                contacts={contacts}
                selected={hiddenReferences}
                onChange={setHiddenReferences}
              />

              <label className="grid grid-cols-[80px_1fr] items-center gap-3">
                <span className="text-sm font-bold text-[#344054]">제목</span>

                <input
                  className="h-11 rounded-lg border border-[#cfdaea] px-4 text-base outline-none transition placeholder:text-[#9aa8ba] focus:border-[#0868f5] focus:ring-3
                    focus:ring-[#0868f5]/10 sm:text-sm"
                  value={subject}
                  placeholder={`${scenario.title} 관련 메일 제목을 입력하세요`}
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
                  className="ml-auto cursor-default rounded-md px-2 py-1 text-lg text-[#a7b2c2]"
                  type="button"
                  tabIndex={-1}
                  disabled
                  aria-label="더보기"
                  aria-disabled="true"
                >
                  ···
                </button>
              </div>

              <textarea
                className="min-h-[260px] w-full resize-none p-5 text-base leading-7 text-[#344054] outline-none placeholder:text-[#9aa8ba] sm:text-sm"
                value={content}
                placeholder="메일 내용을 작성하세요..."
                onChange={(event) => setContent(event.target.value)}
              />
            </div>

            {error && (
              <p className="mt-3 text-xs font-semibold text-[#d4380d]">
                {error}
              </p>
            )}

            {/* 하단 버튼 */}
            <footer className="mt-auto flex items-center justify-end pt-5">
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
  contacts: Contact[];
  selected: Contact[];
  onChange: (contacts: Contact[]) => void;
}

const RecipientSelect = ({
  label,
  placeholder,
  contacts,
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
            className="h-7 min-w-[150px] flex-1 bg-transparent px-1 text-base text-[#344054] outline-none placeholder:text-[#9aa8ba] sm:text-[13px]"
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
                          {contact.role ? ` · ${contact.role}` : ""}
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
      className="flex cursor-default items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-[#a7b2c2]"
      type="button"
      tabIndex={-1}
      disabled
      aria-label={label}
      aria-disabled="true"
    >
      {children}
    </button>
  );
};
