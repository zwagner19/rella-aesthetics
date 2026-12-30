import { requireLaserReview } from "@/lib/laser-pages";
import {
  LASER_CITIES,
  LASER_CLINICS,
  LASER_CONSULT,
  LASER_CHANGES,
} from "@/lib/lasers-category";
import { Planner } from "./Planner";
import { steps } from "./plan";

export function generateMetadata() {
  requireLaserReview();
  return { title: "Your 90-day skin plan · Draft" };
}

export default function SkinPlanDraft() {
  requireLaserReview();
  return (
    <>
      <h1 className="mb-5 text-balance text-[clamp(2.25rem,6vw,4.35rem)] font-medium leading-[1.07] tracking-[-0.055em] print:text-3xl">
        Your 90-day skin plan
        <span aria-hidden="true" className="text-rose">
          .
        </span>
      </h1>
      <p className="mb-9 max-w-[39rem] text-base leading-7 text-ink/85 md:text-lg print:hidden">
        Choose a goal. Get a question to bring to your provider and a calendar
        for your next two check-ins.
      </p>
      <Planner />
      <noscript>
        <p>
          Turn on JavaScript to add dates, or print this outline to take with
          you.
        </p>
        {steps.map((step) => (
          <p className="my-5" key={step.day}>
            <strong>{step.name}. </strong>
            {step.text} {step.photo}
          </p>
        ))}
        <p>
          Check in with your provider between visits. Photos are optional and
          require separate written consent. These prompts do not schedule any
          visits.
        </p>
        <p className="mt-5">
          {LASER_CONSULT} {LASER_CHANGES}
        </p>
        {LASER_CITIES.map((city) => (
          <a
            key={city}
            className="my-4 block underline"
            href={LASER_CLINICS[city].booking}
            rel="noreferrer"
          >
            {LASER_CLINICS[city].name} Initial Laser Consult
          </a>
        ))}
      </noscript>
      <aside className="mt-10 border-t border-rule pt-6 text-sm leading-6 text-silver print:hidden">
        <h2 className="mb-1 font-medium text-ink">For review only</h2>
        <p>
          This guide doesn’t enroll you or book visits. The plan name, price,
          included visits and services, eligibility and end date are pending
          approval. No package is for sale.
        </p>
      </aside>
    </>
  );
}
