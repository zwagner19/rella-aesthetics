"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";

/**
 * Hormone self-check: a short yes/no list that points people toward a consult.
 *
 * Privacy rules (keep them when editing):
 *  - Answers live in React state only. No network calls, no browser storage
 *    or cookies, no analytics events, no URL changes.
 *  - The questions sit inside a <form> that never submits, so the site's
 *    consent-gated click collector skips every click in this block.
 *
 * Copy rules: never diagnose, never say "you have", never show a score.
 */

export interface SelfCheckCta {
  readonly href: string;
  readonly label: string;
  readonly dataCta: string;
}

type Answer = "yes" | "no";

export const SELF_CHECK_PRIVACY_LINE = "Your answers stay on this page and aren't saved or sent.";

export const SELF_CHECK_GROUPS = [
  {
    title: "For everyone",
    questions: [
      "Have you been feeling tired or low on energy most days?",
      "Has your sleep changed, or does it feel less restful than it used to?",
      "Have you noticed changes in your mood, focus, or motivation?",
      "Has your interest in sex changed?",
    ],
  },
  {
    title: "Often asked about by men",
    questions: [
      "Have you lost strength or muscle, even though your activity is about the same?",
      "Have you noticed changes in erections?",
    ],
  },
  {
    title: "Often asked about by women",
    questions: [
      "Have your periods changed, become irregular, or stopped?",
      "Do you get hot flashes or night sweats?",
    ],
  },
] as const;

const QUESTIONS: readonly string[] = SELF_CHECK_GROUPS.flatMap((group) => [...group.questions]);

/** Each group's first question index, so every question has a stable number. */
const GROUP_OFFSETS = SELF_CHECK_GROUPS.map((_, groupIndex) =>
  SELF_CHECK_GROUPS.slice(0, groupIndex).reduce((total, group) => total + group.questions.length, 0),
);

export function HormoneSelfCheck({
  ctas,
  depositNote,
  headingId = "hormone-self-check",
}: {
  ctas: readonly SelfCheckCta[];
  depositNote: string;
  headingId?: string;
}) {
  const baseId = useId();
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [showResult, setShowResult] = useState(false);

  const anyYes = Object.values(answers).includes("yes");

  function choose(index: number, answer: Answer) {
    setAnswers((current) => ({ ...current, [index]: answer }));
  }

  function reset() {
    setAnswers({});
    setShowResult(false);
  }

  return (
    <section className="bg-white py-20 md:py-28" aria-labelledby={headingId}>
      <div className="mx-auto max-w-[1000px] px-6 md:px-8">
        <p className="mb-4 text-sm font-medium italic text-ink">Hormone self-check</p>
        <h2
          id={headingId}
          className="mb-5 break-words text-[clamp(1.75rem,8.5vw,1.875rem)] font-bold uppercase tracking-[0.035em] text-rose-text sm:text-3xl sm:tracking-[0.06em] md:text-5xl"
        >
          A quick check-in
        </h2>
        <p className="mb-3 max-w-[760px] text-lg font-light leading-relaxed text-ink/70">
          Answer the questions that apply to you. This isn&rsquo;t a test or a diagnosis. It&rsquo;s a way to
          think through what you&rsquo;ve noticed before you talk with a provider.
        </p>
        <p className="mb-9 text-sm font-medium text-ink">{SELF_CHECK_PRIVACY_LINE}</p>

        <form
          noValidate
          aria-label="Hormone self-check questions"
          onSubmit={(event) => event.preventDefault()}
          className="grid gap-8"
        >
          {SELF_CHECK_GROUPS.map((group, groupIndex) => (
            <div key={group.title}>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-rose-text">{group.title}</h3>
              <div className="grid gap-px bg-rose/35">
                {group.questions.map((question, questionInGroup) => {
                  const index = GROUP_OFFSETS[groupIndex] + questionInGroup;
                  const name = `${baseId}-q${index}`;
                  return (
                    <fieldset
                      key={question}
                      className="flex flex-col gap-4 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <legend className="sr-only">{question}</legend>
                      <span aria-hidden="true" className="text-ink">
                        {question}
                      </span>
                      <div className="flex shrink-0 gap-2">
                        {(["yes", "no"] as const).map((answer) => {
                          const id = `${name}-${answer}`;
                          const checked = answers[index] === answer;
                          return (
                            <label
                              key={answer}
                              htmlFor={id}
                              className={`relative inline-flex min-h-11 min-w-[4.5rem] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-rose px-5 text-xs font-bold uppercase tracking-[0.14em] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${
                                checked ? "bg-rose text-white" : "bg-white text-rose-text"
                              }`}
                            >
                              <input
                                id={id}
                                type="radio"
                                name={name}
                                value={answer}
                                checked={checked}
                                onChange={() => choose(index, answer)}
                                className="sr-only"
                              />
                              {answer === "yes" ? "Yes" : "No"}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" onClick={() => setShowResult(true)} disableHover>
              See my next step
            </Button>
            <Button type="button" variant="ghost" onClick={reset} disableHover>
              Clear my answers
            </Button>
          </div>

          <div aria-live="polite" aria-atomic="true">
            {showResult ? (
              <div className="border-l-4 border-rose bg-rose-blush p-7 md:p-9">
                {anyYes ? (
                  <>
                    <p className="mb-3 text-xl font-medium text-ink">Thanks for checking in.</p>
                    <p className="mb-6 max-w-[720px] leading-relaxed text-ink/80">
                      What you&rsquo;ve noticed is worth a conversation. Many things can affect how you feel,
                      and a consult and labs can help find out what&rsquo;s going on.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mb-3 text-xl font-medium text-ink">Nothing here stood out.</p>
                    <p className="mb-6 max-w-[720px] leading-relaxed text-ink/80">
                      You can still book a consult if you&rsquo;d like your levels checked.
                    </p>
                  </>
                )}
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  {ctas.map((cta) => (
                    <Button key={cta.href} href={cta.href} data-cta={cta.dataCta} disableHover className="rounded-full">
                      {cta.label}
                    </Button>
                  ))}
                </div>
                <p className="mb-3 text-sm leading-relaxed text-ink/80">{depositNote}</p>
                <p className="text-xs leading-relaxed text-silver-dark">
                  This self-check isn&rsquo;t medical advice. Only a provider can evaluate your symptoms.
                </p>
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </section>
  );
}

export const SELF_CHECK_QUESTION_COUNT = QUESTIONS.length;
