"use client";

import Image from "next/image";
import { priceNotes } from "@/lib/laser-pricing";
import { useRef, useState, useSyncExternalStore } from "react";
import {
  LASERS_CONCERNS,
  LASER_CITIES,
  LASER_CLINICS,
  LASER_PHONE,
  RECOVERY_CHOICES,
  clinicConcerns,
  discussionOptions,
  type Concern,
  type LaserClinic,
  type Recovery,
} from "@/lib/lasers-category";

type Step =
  | { screen: "clinic" }
  | { screen: "concern"; clinic: LaserClinic }
  | { screen: "recovery"; clinic: LaserClinic; concern: Concern }
  | {
      screen: "result";
      clinic: LaserClinic;
      concern: Concern;
      recovery: Recovery;
    };

const subscribe = () => () => {};
const linkStyle =
  "text-sm font-medium text-ink underline decoration-rule underline-offset-4";

function Choices<T extends string>({
  choices,
  choose,
}: {
  choices: readonly { id: T; label: string }[];
  choose: (id: T) => void;
}) {
  return (
    <ul className="border-t border-rule">
      {choices.map(({ id, label }) => (
        <li key={id} className="border-b border-rule">
          <button
            className="flex w-full items-baseline justify-between gap-6 py-6 text-left text-lg font-medium tracking-[-0.015em] text-ink hover:text-rose-text md:py-7 md:text-xl"
            type="button"
            onClick={() => choose(id)}
          >
            {label}
            <span aria-hidden="true" className="text-rose-text">
              →
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Options({ step }: { step: Extract<Step, { screen: "result" }> }) {
  const clinic = LASER_CLINICS[step.clinic];
  const options = discussionOptions(step.clinic, step.concern, step.recovery);
  return (
    <>
      <p className="mb-5 font-medium text-ink">
        {clinic.name} ·{" "}
        {LASERS_CONCERNS.find((c) => c.id === step.concern)?.label}
      </p>
      {options.length ? (
        <ul className="border-t border-rule">
          {options.map((option) => (
            <li key={option.id} className="border-b border-rule py-4">
              <h4 className="text-lg font-medium text-ink">{option.name}</h4>
              <p className="mt-1 text-sm leading-relaxed text-silver-dark">
                {option.job} {option.recovery}
              </p>
              <p className="mt-2 text-sm font-medium text-ink">
                {priceNotes(step.clinic, option.id).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          Resurfacing can require more recovery than you have in mind. Ask
          whether another approach or a later date would fit your plans.
        </p>
      )}
      <p className="my-6 leading-relaxed text-silver-dark">
        {step.recovery === "limited"
          ? "Tell your provider when you need to be back to your routine."
          : step.recovery === "flexible"
            ? "Ask how much time to leave before an event or travel."
            : "Ask what to expect the next day and during the following week."}{" "}
        Your provider will assess suitability in person.
      </p>
      <p className="mb-4 text-sm text-ink">
        30 minutes · $100 deposit credited toward treatment
      </p>
      <a
        className="rella-cta-rect rella-cta-rect--filled"
        href={clinic.booking}
        data-cta="service-booking"
        referrerPolicy="no-referrer"
      >
        Book your {clinic.name} laser consult
      </a>
      <a
        className="mt-5 block text-sm underline underline-offset-4"
        href={LASER_PHONE}
      >
        Call 707-358-2928
      </a>
    </>
  );
}

// No form, query string, answer-dependent assets, telemetry or persisted answers.
// The server renders the alternative routes even when scripts are unavailable.
export function LasersConcernExplorer() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [step, setStep] = useState<Step>({ screen: "clinic" });
  const heading = useRef<HTMLHeadingElement>(null);
  function go(next: Step) {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView?.({ block: "start" });
    });
  }
  const back =
    step.screen === "result"
      ? () =>
          go({ screen: "recovery", clinic: step.clinic, concern: step.concern })
      : step.screen === "recovery"
        ? () => go({ screen: "concern", clinic: step.clinic })
        : () => go({ screen: "clinic" });
  const title = {
    clinic: "1 of 3 · Choose your clinic",
    concern: "2 of 3 · What’s your main concern?",
    recovery: "3 of 3 · How much recovery time can you plan for?",
    result: "Options to discuss at your consult",
  }[step.screen];
  return (
    <section
      id="explore-by-concern"
      className="rella-site-reveal scroll-mt-28 bg-ivory py-24 md:py-32"
      aria-labelledby="lasers-concerns-heading"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-8 lg:px-12">
        <p className="rella-editorial-eyebrow mb-6">Explore by concern</p>
        <h2
          id="lasers-concerns-heading"
          className="max-w-[16ch] text-[clamp(1.85rem,4.2vw,3.25rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink"
        >
          Laser Treatment Finder
        </h2>
        <p className="mt-6 max-w-[36rem] text-base font-light leading-relaxed text-silver-dark md:text-lg">
          Your answers stay on this page. Your provider assesses skin tone,
          medications, pregnancy and medical history in person.
        </p>
        <div className="mt-12 grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-20">
          <div>
            <h3
              ref={heading}
              tabIndex={-1}
              className="mb-6 scroll-mt-32 text-2xl font-medium text-ink"
            >
              {ready ? title : "Concerns to bring to your consult"}
            </h3>
            {!ready ? (
              <ul className="divide-y divide-rule">
                {LASERS_CONCERNS.map((c) => {
                  const cities = LASER_CITIES.filter((city) =>
                    clinicConcerns(city).some(({ id }) => id === c.id),
                  );
                  if (!cities.length) return null;
                  return (
                    <li key={c.id} className="py-5">
                      {c.label}
                      {cities.length === 1 &&
                        " · " + LASER_CLINICS[cities[0]].name + " only"}
                    </li>
                  );
                })}
              </ul>
            ) : step.screen === "clinic" ? (
              <Choices
                choices={LASER_CITIES.map((id) => ({
                  id,
                  label: LASER_CLINICS[id].name,
                }))}
                choose={(clinic) => go({ screen: "concern", clinic })}
              />
            ) : step.screen === "concern" ? (
              <Choices
                choices={clinicConcerns(step.clinic)}
                choose={(concern) =>
                  go({ ...step, screen: "recovery", concern })
                }
              />
            ) : step.screen === "recovery" ? (
              <Choices
                choices={RECOVERY_CHOICES}
                choose={(recovery) =>
                  go({ ...step, screen: "result", recovery })
                }
              />
            ) : (
              <Options step={step} />
            )}
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-4">
              {step.screen !== "clinic" && (
                <button type="button" className={linkStyle} onClick={back}>
                  Back
                </button>
              )}
              {(step.screen === "result" || step.screen === "recovery") && (
                <button
                  type="button"
                  className={linkStyle}
                  onClick={() => go({ screen: "clinic" })}
                >
                  Change clinic
                </button>
              )}
              <a className={linkStyle} href="#laser-clinics">
                See both clinics and book directly
              </a>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden bg-oat md:aspect-[5/6] lg:sticky lg:top-28">
            <Image
              src="/images/treatments/laser-treatment.webp"
              alt="A Rella provider performing a device-based skin treatment"
              sizes="(min-width: 1024px) 48vw, 92vw"
              fill
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/15 to-transparent"
            />
            <p className="absolute inset-x-0 bottom-0 p-6 text-xl font-medium leading-snug text-white md:p-8 md:text-2xl">
              {step.screen === "clinic"
                ? "Napa House & Vacaville"
                : LASER_CLINICS[step.clinic].name}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
