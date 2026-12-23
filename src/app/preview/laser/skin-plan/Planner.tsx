"use client";

import { useRef, useState } from "react";
import { RestoreGuide } from "./RestoreGuide";
import { returnCode } from "./return-code";
import styles from "./plan.module.css";
import { Button } from "@/components/ui/Button";
import {
  clinicConcerns,
  LASER_CITIES,
  LASER_CLINICS,
  LASER_CONSULT,
  LASER_CHANGES,
  type LaserClinic,
} from "@/lib/lasers-category";
import {
  calendar,
  displayDate,
  pacificToday,
  questions,
  remainingCheckIns,
  shiftDate,
  steps,
  type Topic,
} from "./plan";

type Settings = {
  clinic: LaserClinic | null;
  topic: Topic;
  date: string;
  photos: boolean;
};

const initial: Settings = {
  clinic: null,
  topic: "open",
  date: "",
  photos: false,
};
const linkStyle =
  "min-h-11 underline decoration-1 underline-offset-4 text-sm font-medium";
const control =
  "w-full min-w-0 min-h-12 bg-paper px-3 py-3 text-base text-ink border border-taupe";
const check = "size-5 shrink-0 accent-ink";

export function Planner() {
  const [options, setOptions] = useState(initial);
  const [built, setBuilt] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [today, setToday] = useState("");
  const clinicField = useRef<HTMLInputElement>(null);
  const dateField = useRef<HTMLInputElement>(null);
  const consult = useRef<HTMLElement>(null);
  const keep = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { clinic, topic, date, photos } = options;
  const topics = clinic ? clinicConcerns(clinic) : [];
  const choice =
    topics.find((t) => t.id === topic)?.label || "Finding a starting point";
  const dates = built && !paused ? remainingCheckIns(date, done, today) : [];
  const upcoming = steps.find((s) => !done.includes(s.day));
  const consultDone = done.includes(0);

  function showGuide(next: boolean) {
    setBuilt(next);
    if (next) setToday(pacificToday());
    requestAnimationFrame(() => heading.current?.focus());
  }

  function reset() {
    setOptions(initial);
    setDone([]);
    setPaused(false);
    showGuide(false);
  }

  function updateDate(value: string) {
    if (date !== value) setDone([]);
    setOptions({ ...options, date: value });
  }

  return (
    <section
      aria-labelledby="plan-heading"
      className={styles.planner + " border-t border-rule pt-6 print:pt-2"}
    >
      {!built && (
        <RestoreGuide
          onRestore={({ clinic, topic, photos, date, done, paused }) => {
            setOptions({ clinic, topic, photos, date });
            setDone(done);
            setPaused(paused);
            showGuide(true);
          }}
        />
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 print:mb-2">
        <h2
          id="plan-heading"
          ref={heading}
          tabIndex={-1}
          className="scroll-mt-6 text-2xl font-medium tracking-tight focus:outline-none focus:shadow-none print:text-xl"
        >
          {built && clinic
            ? LASER_CLINICS[clinic].name + " · " + choice
            : "Plan your first conversation"}
        </h2>
        {built && (
          <div className="flex flex-wrap gap-x-5 print:hidden">
            <button
              type="button"
              className={linkStyle}
              onClick={() => showGuide(false)}
            >
              Edit guide
            </button>
            <button
              type="button"
              className={linkStyle}
              onClick={() => keep.current?.focus()}
            >
              Save guide
            </button>
            {!paused && !consultDone && (
              <button
                type="button"
                className={linkStyle}
                onClick={() => consult.current?.focus()}
              >
                Consult details
              </button>
            )}
          </div>
        )}
      </div>

      {!built || !clinic ? (
        <div className="grid min-w-0 gap-6 md:grid-cols-[1.2fr_1fr] md:gap-12">
          <div className="min-w-0 space-y-6">
            <fieldset>
              <legend className="mb-2 font-medium">Which clinic?</legend>
              <div className="grid grid-cols-2 gap-3">
                {LASER_CITIES.map((city) => (
                  <label
                    key={city}
                    className="flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-taupe text-sm has-checked:border-ink has-checked:bg-rose-blush has-checked:font-medium"
                  >
                    <input
                      type="radio"
                      ref={city === LASER_CITIES[0] ? clinicField : undefined}
                      autoComplete="off"
                      required
                      name="clinic"
                      value={city}
                      checked={clinic === city}
                      onChange={() => {
                        setOptions({
                          ...options,
                          clinic: city,
                          topic: "open",
                          photos: false,
                        });
                        setDone([]);
                        setPaused(false);
                      }}
                      className="size-4 accent-ink"
                    />
                    {LASER_CLINICS[city].name}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block font-medium">
              What’s on your mind?
              <select
                className={control + " mt-2 font-normal"}
                disabled={!clinic}
                value={topic}
                onChange={(e) =>
                  setOptions({ ...options, topic: e.target.value as Topic })
                }
              >
                <option value="open">
                  {clinic ? "I’m not sure yet" : "Choose a clinic first"}
                </option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <label htmlFor="plan-date" className="font-medium">
                  Consult date{" "}
                  <span className="text-sm font-normal">(optional)</span>
                </label>
                <button
                  type="button"
                  className={linkStyle}
                  onClick={() => updateDate(pacificToday())}
                >
                  Use today
                </button>
              </div>
              <input
                className={control + " max-w-full appearance-none"}
                type="date"
                ref={dateField}
                autoComplete="off"
                id="plan-date"
                aria-describedby="date-help"
                min="1900-01-01"
                max="9998-12-31"
                value={date}
                onChange={(e) => updateDate(e.target.value)}
              />
              <p id="date-help" className="mt-2 text-sm leading-6 text-silver">
                Pick a possible date or enter your original date to revisit a
                plan. Leave blank for an undated guide.
              </p>
              {date && (
                <button
                  type="button"
                  className={linkStyle}
                  onClick={() => updateDate("")}
                >
                  Clear date
                </button>
              )}
            </div>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
              <input
                className={check + " mt-0.5"}
                type="checkbox"
                autoComplete="off"
                checked={photos}
                onChange={(e) =>
                  setOptions({ ...options, photos: e.target.checked })
                }
              />
              <span>
                <span className="block font-medium">
                  Ask about progress photos
                </span>
                Optional. This adds questions to your guide. It doesn’t give
                consent.
              </span>
            </label>
            <Button
              type="button"
              onClick={() => {
                if (!clinic) {
                  clinicField.current?.reportValidity();
                  return;
                }
                if (dateField.current?.reportValidity()) showGuide(true);
              }}
              variant="dark"
              className="w-full"
            >
              Build my guide
            </Button>
            <p className="text-sm leading-6 text-silver">
              Your answers stay in this tab. Save a copy before closing or
              refreshing it. No booking or payment here.
            </p>
          </div>
          <aside className="self-start bg-ivory p-6 md:p-8">
            <h3 className="rella-editorial-eyebrow">Your 90 days</h3>
            <ol className="mt-5 divide-y divide-rule">
              {steps.map((s) => (
                <li key={s.day} className="py-5 first:pt-1">
                  <p className="mb-1 text-sm text-taupe">{s.name}</p>
                  <p className="text-lg font-medium tracking-tight">
                    {s.title}
                  </p>
                </li>
              ))}
            </ol>
            <p className="text-sm leading-6">
              These are suggested times to check in. Your provider chooses the
              order and timing of any care with you.
            </p>
          </aside>
        </div>
      ) : (
        <>
          <div className="border-l-4 border-rose bg-rose-blush px-5 py-5 print:py-2">
            <h3 className="mb-2 text-sm font-medium">A question to bring</h3>
            <p className="text-xl leading-relaxed tracking-tight print:text-base">
              “{questions[topic]}”
            </p>
          </div>
          <p className="my-5 leading-7 print:my-2 print:text-sm">
            These are personal reminders. No visits are booked. Between visits,
            check in with your provider about aftercare and any concerns before
            deciding what’s next.
          </p>
          {photos && (
            <p className="mb-5 text-sm leading-6 print:mb-2">
              Photos are optional. Ask how the clinic stores them. Each session
              requires separate written consent. You can skip photos at any
              time.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-rule py-2">
            <p role="status" className="text-sm font-medium">
              {paused
                ? "Paused · Check with your provider before continuing."
                : upcoming
                  ? "Next check-in · " + upcoming.name + "."
                  : "All three check-ins reviewed."}{" "}
              {done.length} of 3 marked.
            </p>
            <button
              type="button"
              className={linkStyle + " print:hidden"}
              onClick={() => {
                setPaused(!paused);
                setToday(pacificToday());
              }}
            >
              {paused ? "Resume guide" : "Pause guide"}
            </button>
          </div>
          <ol className="divide-y divide-rule border-y border-rule">
            {steps.map((s) => {
              const when = date && shiftDate(date, s.day);
              const checked = done.includes(s.day);
              return (
                <li
                  key={s.day}
                  className="grid break-inside-avoid gap-3 py-6 md:grid-cols-[1fr_2.1fr] print:grid-cols-[1fr_3fr] print:py-3"
                >
                  <div>
                    <p className="rella-editorial-eyebrow">{s.name}</p>
                    {when && (
                      <time className="mt-1 block font-medium" dateTime={when}>
                        {displayDate(when)}
                      </time>
                    )}
                    <label className="flex min-h-11 items-center gap-2 text-sm print:min-h-5">
                      <input
                        type="checkbox"
                        autoComplete="off"
                        aria-label={s.name + " reviewed"}
                        disabled={paused}
                        checked={checked}
                        className={check + " print:hidden"}
                        onChange={() => {
                          setToday(pacificToday());
                          setDone(
                            checked
                              ? done.filter((day) => day !== s.day)
                              : [...done, s.day],
                          );
                        }}
                      />
                      <span className="print:hidden">Reviewed</span>
                      <span className="hidden print:inline">
                        {checked ? "Reviewed" : "□ Review"}
                      </span>
                    </label>
                  </div>
                  <div>
                    <h3 className="mb-1 text-xl font-medium tracking-tight print:text-base">
                      {s.title}
                    </h3>
                    <p className="leading-7 print:text-sm">
                      {s.text} {photos ? s.photo : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="hidden print:block">
            <h3 className="mt-4 text-base font-medium">Notes from my visit</h3>
            {[
              "What we decided",
              "What I want to ask next",
              "When to check back",
            ].map((prompt) => (
              <p
                className="mt-3 border-b border-rule pb-5 text-xs"
                key={prompt}
              >
                {prompt}
              </p>
            ))}
          </div>
          <section
            ref={keep}
            tabIndex={-1}
            className="my-6 scroll-mt-6 print:my-2"
            aria-label="Keep your guide"
          >
            <div className="mb-5 border-b border-rule pb-5 print:mb-0 print:pb-1">
              <p className="text-base font-medium print:text-sm">
                Guide code &nbsp;
                <code className="select-all tracking-wider">
                  {returnCode({ clinic, topic, photos, date, done, paused })}
                </code>
              </p>
              <p className="mt-1 max-w-xl text-sm leading-6 print:text-xs">
                Enter this code under “Returning with a code?” to reopen your
                guide. Save a new copy after changes. Anyone with the code can
                see these choices, so keep it private.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 print:hidden">
              <Button
                variant="dark"
                type="button"
                onClick={() => window.print()}
              >
                Print / save PDF
              </Button>
              {dates.length > 0 && (
                <a
                  className={linkStyle + " inline-flex items-center"}
                  download="personal-check-ins.ics"
                  href={
                    "data:text/calendar;charset=utf-8," +
                    encodeURIComponent(calendar(dates))
                  }
                >
                  Save {dates.length} calendar{" "}
                  {dates.length === 1 ? "reminder" : "reminders"}
                </a>
              )}
              <button type="button" onClick={reset} className={linkStyle}>
                Start over
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-silver print:hidden">
              This page clears on refresh.{" "}
              {paused
                ? "Previously saved calendar reminders must be changed in your calendar."
                : !date
                  ? "Add a date in Edit guide to create personal calendar reminders."
                  : dates.length
                    ? "Only upcoming, unchecked day 45 and day 90 prompts are included. These all-day reminders won’t reserve any time. Edit saved reminders in your calendar."
                    : "No upcoming reminders left."}
            </p>
          </section>
          {!paused && !consultDone && (
            <section
              ref={consult}
              tabIndex={-1}
              aria-label="Consult details"
              className="mt-8 scroll-mt-6 bg-ivory p-6 md:p-8 print:hidden"
            >
              <h3 className="mb-3 text-2xl font-medium tracking-tight">
                Need a consultation in {LASER_CLINICS[clinic].name}?
              </h3>
              <p className="mb-4 leading-7">{LASER_CONSULT}</p>
              <details className="mb-5 text-sm leading-6">
                <summary className="cursor-pointer py-2 underline underline-offset-4">
                  Rescheduling and cancellations
                </summary>
                {LASER_CHANGES}
              </details>
              <a
                href={LASER_CLINICS[clinic].booking}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 py-4 text-center text-sm font-medium text-white"
              >
                See {LASER_CLINICS[clinic].name} consult times
              </a>
              <p className="mt-3 text-sm text-silver">
                Opens the live clinic calendar in a new tab. Choose a time there
                only if you want to book an Initial Laser Consult.
              </p>
            </section>
          )}
        </>
      )}
    </section>
  );
}
