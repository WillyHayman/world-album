"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { Notice } from "@/components/form";
import { Link } from "@/i18n/navigation";
import { inTime } from "@/lib/in-time";
import { answerQuestion, visitCard } from "./actions";
import { nextQuestion } from "./next-question";
import { usePlayer } from "./player-provider";
import { RewardList } from "./reward-list";
import { LEARNING_GOAL, type Answer, type Trouble } from "./types";

const linkButton =
  "bg-red hover:bg-red-dark inline-flex min-h-11 items-center rounded-[10px] px-5 py-2 font-semibold text-white";

/** Where the player stands with today's learning pack, and the one useful thing to do next. */
export function LearnNext({ except }: { except?: string }) {
  const { state } = usePlayer();
  const t = useTranslations("Learn");
  if (!state?.cards.length) return null;
  const next = nextQuestion(state, except);
  const packWaits = state.packs.some((pack) => pack.type === "learning");
  return (
    <div className="mt-4 grid justify-items-start gap-3">
      {state.learningPackToday ? (
        <p>
          {t("earned")}{" "}
          {next &&
            t(state.learningAnswers ? "saved" : "keepGoing", {
              count: state.learningAnswers,
              goal: LEARNING_GOAL,
            })}
        </p>
      ) : (
        <p>
          <span className="font-semibold">
            {t("goal", { count: state.learningAnswers, goal: LEARNING_GOAL })}
          </span>
          <br />
          {next ? t("goalHint", { goal: LEARNING_GOAL }) : t("answered")}
        </p>
      )}
      {packWaits ? (
        <Link href="/" className={linkButton}>
          {t("openPack")}
        </Link>
      ) : (
        next && (
          <Link href={`/cards/${next.slug}`} className={linkButton}>
            {t(except ? "next" : "start", { name: next.name })}
          </Link>
        )
      )}
    </div>
  );
}

type Props = { id: string; slug: string; question: { id: string; text: string; options: string[] } };

/** The question under the facts. Reaching it counts as having read the card. */
export function Learn({ id, slug, question }: Props) {
  const { state, refresh } = usePlayer();
  const t = useTranslations("Learn");
  const troubles = useTranslations("Trouble");
  const locale = useLocale();
  const section = useRef<HTMLElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [answer, setAnswer] = useState<Answer>();
  const [trouble, setTrouble] = useState<Trouble>();
  const [busy, start] = useTransition();

  const playing = !!state;
  const owned = !!state?.cards.some((card) => card.id === id);
  const stage = state?.stages[slug];
  const toRecord = playing && (owned ? stage !== "explored" && stage !== "mastered" : !stage);

  useEffect(() => {
    if (!toRecord || !section.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      // Nothing to tell the player if this fails. The next visit tries again.
      visitCard(slug).then(refresh, () => {});
    });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [toRecord, slug, refresh]);

  // The chosen button is no longer usable, so take keyboard users to the outcome.
  useEffect(() => {
    if (answer || trouble) result.current?.focus();
  }, [answer, trouble]);

  if (!state) return null;

  function choose(option: string) {
    start(async () => {
      setTrouble(undefined);
      try {
        const reply = await inTime(answerQuestion(question.id, option, locale));
        if (reply.trouble !== undefined) return setTrouble(reply.trouble);
        if (!reply.data.correct) setWrong((list) => [...list, option]);
        setAnswer(reply.data);
        if (reply.data.correct) await refresh();
      } catch {
        setTrouble("offline");
      }
    });
  }

  const mastered = stage === "mastered" || answer?.correct;
  return (
    <section ref={section} id="question" className="bg-panel rounded-card mt-9 scroll-mt-4 p-5">
      <h2 className="text-2xl">{t("title")}</h2>
      {!owned ? (
        <p className="mt-2">{t("notOwned")}</p>
      ) : (
        <>
          <p className="mt-2 text-lg">{question.text}</p>
          {!mastered && (
            <ul className="mt-4 grid max-w-md gap-3">
              {question.options.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    disabled={busy || wrong.includes(option)}
                    onClick={() => choose(option)}
                    className="border-line bg-ground enabled:hover:border-ink disabled:text-soft min-h-11 w-full rounded-[10px] border-2 px-4 py-2 text-start font-semibold"
                  >
                    {wrong.includes(option) ? <s>{option}</s> : option}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div ref={result} tabIndex={-1} role="status" className="mt-4 grid gap-2 outline-none">
            {trouble && <Notice tone="error">{troubles(trouble)}</Notice>}
            {answer && !answer.correct && !mastered && <p className="font-semibold">{t("wrong")}</p>}
            {answer?.correct ? (
              <Notice tone="done">{[t("right"), answer.fact].filter(Boolean).join(" ")}</Notice>
            ) : (
              mastered && <p className="font-semibold">{t("mastered")}</p>
            )}
            {answer?.correct && <RewardList rewards={answer.rewards} />}
          </div>
          {mastered && <LearnNext except={slug} />}
        </>
      )}
    </section>
  );
}
