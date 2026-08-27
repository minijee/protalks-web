import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  getPublicResult,
  type MailContact,
  type PublicResultResponse,
} from "../api/share";
import { scoreLabels, deriveType } from "../simulation/result/page";
import { RadarChart } from "../components/RadarChart";

const VOCAB_PREVIEW_COUNT = 3;

const formatContacts = (contacts: MailContact[]) =>
  contacts.map((c) => c.name || c.email).join(", ");

export const SharePage = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<PublicResultResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("잘못된 공유 링크예요.");
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await getPublicResult(token);
        if (!cancelled) setResult(res);
      } catch {
        if (!cancelled) setError("존재하지 않거나 만료된 공유 링크예요.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f9ff] p-4 text-center text-sm font-semibold text-[#8a98aa]">
        결과를 불러오는 중이에요...
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f9ff] p-4 text-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#182230]">
            {error || "결과를 찾을 수 없어요"}
          </h1>
          <button
            className="mt-6 h-11 rounded-lg bg-[#0868f5] px-6 text-sm font-bold text-white transition hover:bg-[#005bd7]"
            type="button"
            onClick={() => navigate("/login")}
          >
            ProTalks 체험하러 가기
          </button>
        </div>
      </main>
    );
  }

  const type = deriveType(result.overall.scores, result.overall.totalScore);
  const vocabList = result.overall.vocabSuggestions ?? [];
  const vocabPreview = vocabList.slice(0, VOCAB_PREVIEW_COUNT);
  const vocabRemaining = vocabList.length - vocabPreview.length;

  return (
    <main className="min-h-screen bg-[#f5f9ff] p-4 sm:p-8">
      <section className="mx-auto w-full max-w-[840px] overflow-hidden rounded-[18px] border border-[#bdd3f2] bg-white shadow-[0_20px_55px_rgba(39,92,163,0.1)]">
        <header className="border-b border-[#d7e3f4] bg-[#fbfdff] px-5 py-5 sm:px-7">
          <p className="text-xs font-bold text-[#0868f5]">공유된 결과</p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-[-0.04em] text-[#182230]">
            친구의 회사 언어 유형 리포트
          </h1>
        </header>

        <div className="grid gap-5 p-5 sm:p-7">
          {/* 총점 + 유형 + 레이더 차트 */}
          <section className="grid gap-5 rounded-xl border border-[#d5e2f3] bg-[linear-gradient(145deg,#ffffff_0%,#f5f9ff_100%)] p-6 sm:grid-cols-[0.9fr_1.1fr] sm:p-7">
            <div className="text-center sm:text-left">
              <p className="text-sm font-extrabold text-[#26364b]">
                회사 언어 점수
              </p>
              <div className="mt-3 flex items-end justify-center gap-2 sm:justify-start">
                <strong className="text-6xl leading-none font-black tracking-[-0.07em] text-[#0868f5]">
                  {result.overall.totalScore}
                </strong>
                <span className="mb-1 text-sm font-bold text-[#344054]">
                  / 100
                </span>
              </div>
              <div className="mt-5 rounded-xl bg-white/70 p-4">
                <p className="text-2xl">{type.emoji}</p>
                <p className="mt-1 text-base font-extrabold text-[#182230]">
                  {type.title}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#65758b]">
                  {type.description}
                </p>
              </div>
            </div>
            <div className="grid place-items-center">
              <div className="aspect-square w-full max-w-[280px]">
                <RadarChart
                  scores={result.overall.scores}
                  labels={scoreLabels}
                />
              </div>
            </div>
          </section>

          {/* 종합 피드백 */}
          {result.overall.feedback && (
            <section className="rounded-xl border border-[#d5e2f3] bg-[#fbfdff] p-6">
              <p className="text-sm font-extrabold text-[#26364b]">
                AI 종합 피드백
              </p>
              <p className="mt-3 text-sm leading-6 text-[#45556c]">
                {result.overall.feedback}
              </p>
            </section>
          )}

          {/* 메일 시뮬레이션 요약 */}
          {result.mailSummary && (
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-6">
              <p className="text-xs font-bold text-[#0868f5]">
                메일 시뮬레이션 · {result.mailSummary.scenarioTitle}
              </p>
              <p className="mt-1 text-sm leading-5 text-[#65758b]">
                {result.mailSummary.situationSummary}
              </p>

              {(result.mailSummary.recipients.length > 0 ||
                result.mailSummary.references.length > 0 ||
                result.mailSummary.hiddenReferences.length > 0) && (
                <div className="mt-3 grid gap-1.5 text-xs text-[#526174]">
                  {result.mailSummary.recipients.length > 0 && (
                    <p>
                      <span className="font-bold text-[#344054]">받는사람</span>{" "}
                      {formatContacts(result.mailSummary.recipients)}
                    </p>
                  )}
                  {result.mailSummary.references.length > 0 && (
                    <p>
                      <span className="font-bold text-[#344054]">참조</span>{" "}
                      {formatContacts(result.mailSummary.references)}
                    </p>
                  )}
                  {result.mailSummary.hiddenReferences.length > 0 && (
                    <p>
                      <span className="font-bold text-[#344054]">숨은참조</span>{" "}
                      {formatContacts(result.mailSummary.hiddenReferences)}
                    </p>
                  )}
                </div>
              )}

              {(result.mailSummary.mailTitle ||
                result.mailSummary.mailBody) && (
                <div className="mt-4 rounded-lg border border-[#e2eaf4] bg-[#fbfdff] p-4">
                  {result.mailSummary.mailTitle && (
                    <p className="text-sm font-bold text-[#26364b]">
                      제목: {result.mailSummary.mailTitle}
                    </p>
                  )}
                  {result.mailSummary.mailBody && (
                    <p className="mt-2 max-h-52 overflow-y-auto text-sm leading-6 whitespace-pre-wrap text-[#45556c]">
                      {result.mailSummary.mailBody}
                    </p>
                  )}
                </div>
              )}

              {(result.mail.highlights.length > 0 ||
                result.mail.improvements.length > 0) && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {result.mail.highlights.length > 0 && (
                    <div className="rounded-lg bg-[#f6fcf7] p-4">
                      <p className="text-xs font-extrabold text-[#278044]">
                        잘한 점
                      </p>
                      <ul className="mt-2 grid gap-1.5 text-xs leading-5 text-[#405849]">
                        {result.mail.highlights.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.mail.improvements.length > 0 && (
                    <div className="rounded-lg bg-[#fffaf0] p-4">
                      <p className="text-xs font-extrabold text-[#a15c00]">
                        아쉬웠던 점
                      </p>
                      <ul className="mt-2 grid gap-1.5 text-xs leading-5 text-[#6b552f]">
                        {result.mail.improvements.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 채팅 시뮬레이션 요약 */}
          {result.chatSummary && (
            <section className="rounded-xl border border-[#d5e2f3] bg-white p-6">
              <p className="text-xs font-bold text-[#0868f5]">
                채팅 시뮬레이션 · {result.chatSummary.scenarioTitle}
                {result.chatSummary.counterpartRole &&
                  ` (상대: ${result.chatSummary.counterpartRole})`}
              </p>
              <p className="mt-1 text-sm leading-5 text-[#65758b]">
                {result.chatSummary.situationSummary}
              </p>

              {result.chatSummary.transcript.length > 0 && (
                <div className="mt-4 grid max-h-72 gap-2 overflow-y-auto rounded-lg border border-[#e2eaf4] bg-[#fbfdff] p-4">
                  {result.chatSummary.transcript.map((message, i) => (
                    <div
                      key={i}
                      className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <p
                        className={`max-w-[80%] rounded-lg px-3 py-2 text-xs leading-5 ${
                          message.role === "user"
                            ? "bg-[#0868f5] text-white"
                            : "bg-white text-[#344054]"
                        }`}
                      >
                        {message.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {(result.chat.highlights.length > 0 ||
                result.chat.improvements.length > 0) && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {result.chat.highlights.length > 0 && (
                    <div className="rounded-lg bg-[#f6fcf7] p-4">
                      <p className="text-xs font-extrabold text-[#278044]">
                        잘한 점
                      </p>
                      <ul className="mt-2 grid gap-1.5 text-xs leading-5 text-[#405849]">
                        {result.chat.highlights.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.chat.improvements.length > 0 && (
                    <div className="rounded-lg bg-[#fffaf0] p-4">
                      <p className="text-xs font-extrabold text-[#a15c00]">
                        아쉬웠던 점
                      </p>
                      <ul className="mt-2 grid gap-1.5 text-xs leading-5 text-[#6b552f]">
                        {result.chat.improvements.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 시뮬레이션 속 표현 분석 — 결과 페이지와 동일한 디자인 */}
          <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0868f5]">
                  시뮬레이션 속 표현 분석
                </p>
                <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                  이렇게 말하면 더 회사답게 들려요
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#8a98aa]">
                사용한 표현을 바탕으로 분석했어요
              </span>
            </div>

            {(result.overall.expressionSuggestions?.length ?? 0) > 0 ? (
              <div className="mt-5 grid gap-3">
                {result.overall
                  .expressionSuggestions!.slice(0, 5)
                  .map((expression, index) => (
                    <article
                      className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4"
                      key={`${expression.original}-${index}`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                        <span className="rounded-md bg-[#f1f3f6] px-2.5 py-1.5 text-[#69778a] line-through decoration-[#a7b1be]">
                          {expression.original}
                        </span>
                        <span className="text-[#8a98aa]">→</span>
                        <span className="rounded-md bg-[#eaf3ff] px-2.5 py-1.5 text-[#0868f5]">
                          {expression.suggestion}
                        </span>
                      </div>
                      <p className="mt-3 text-[13px] leading-5 text-[#59677a]">
                        {expression.reason}
                      </p>
                    </article>
                  ))}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#8a98aa]">
                이번 시뮬레이션에서는 따로 제안할 표현이 없었어요. 이미 충분히
                공적인 표현을 잘 쓰셨네요!
              </p>
            )}
          </section>

          {/* 시뮬레이션 속 단어 학습 — 결과 페이지와 동일한 디자인, 미리보기 3개만 */}
          <section className="rounded-xl border border-[#d5e2f3] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0868f5]">
                  시뮬레이션 속 단어 학습
                </p>
                <h2 className="mt-1 text-lg font-extrabold tracking-[-0.035em] text-[#26364b]">
                  새로 배운 공적 단어들
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#8a98aa]">
                내 단어장에 자동으로 저장돼요
              </span>
            </div>

            {vocabPreview.length > 0 ? (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {vocabPreview.map((vocab, index) => (
                    <article
                      className="rounded-xl border border-[#dce6f3] bg-[#fbfdff] p-4"
                      key={`${vocab.suggestion}-${index}`}
                    >
                      <span className="inline-block rounded-lg bg-[#eaf3ff] px-3 py-1.5 text-base font-extrabold text-[#0868f5]">
                        {vocab.suggestion}
                      </span>
                      <p className="mt-2 text-[11px] font-semibold text-[#9aa8ba]">
                        평소 표현: {vocab.original}
                      </p>
                      <p className="mt-2 text-[13px] leading-5 font-bold text-[#344054]">
                        {vocab.definition}
                      </p>
                    </article>
                  ))}
                </div>
                {vocabRemaining > 0 && (
                  <p className="mt-4 text-center text-xs font-semibold text-[#8a98aa]">
                    +{vocabRemaining}개 단어 더 배웠어요 — 직접 체험하고 전체
                    단어장을 확인해보세요
                  </p>
                )}
              </>
            ) : (
              <p className="mt-5 text-sm text-[#8a98aa]">
                이번 시뮬레이션에서는 따로 배울 단어가 없었어요. 이미 충분히
                공적인 단어를 잘 쓰셨네요!
              </p>
            )}
          </section>
        </div>

        <footer className="border-t border-[#e0e8f3] bg-[#fbfdff] px-5 py-6 text-center sm:px-7">
          <p className="text-sm font-bold text-[#344054]">
            나도 이런 리포트를 받아볼 수 있을까요?
          </p>
          <p className="mt-1 text-xs text-[#7b899c]">
            메일·채팅 시뮬레이션을 체험하고 나만의 회사 언어 유형을
            확인해보세요.
          </p>
          <button
            className="mt-4 h-11 w-full rounded-lg bg-[#0868f5] text-sm font-bold text-white transition hover:bg-[#005bd7] sm:w-auto sm:px-8"
            type="button"
            onClick={() => navigate("/login")}
          >
            ProTalks 체험하러 가기
          </button>
        </footer>
      </section>
    </main>
  );
};
