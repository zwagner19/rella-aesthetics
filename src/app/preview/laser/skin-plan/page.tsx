import { requireLaserReview } from "@/lib/laser-pages";
export function generateMetadata() {
  requireLaserReview();
  return { title: "90-day skin plan · Draft" };
}

const steps = [
  [
    "Day one",
    "Start with a consultation",
    "Talk through your goals and your calendar. With your consent, your provider would take baseline photos and discuss whether treatment is appropriate.",
  ],
  [
    "Between visits",
    "Check in before moving forward",
    "Your provider would choose the sequence, explain aftercare and check how you are doing. The next visit could change or be postponed.",
  ],
  [
    "Midpoint",
    "Review the plan together",
    "With your permission, take a second set of photos in the same lighting. Discuss what you have noticed and whether to continue, adjust or pause.",
  ],
  [
    "Day 90",
    "Compare and decide",
    "Review day 90 photos with your provider, if you consent. Talk about what has changed and whether any further care makes sense.",
  ],
];

export default function SkinPlanDraft() {
  requireLaserReview();
  return (
    <>
      <h1 className="mb-6 text-5xl font-medium tracking-[-0.045em] text-rose-text md:text-7xl">
        Your 90-day skin plan.
      </h1>
      <p className="mb-12 max-w-[40rem] text-lg font-light leading-relaxed text-silver-dark">
        A proposed way to plan care over three months at Napa House or
        Vacaville. This draft is unavailable for purchase or booking. Results
        vary.
      </p>
      <ol className="divide-y divide-rule border-y border-rule">
        {steps.map(([when, title, text]) => (
          <li key={when} className="grid gap-4 py-9 md:grid-cols-[1fr_2fr]">
            <p className="rella-editorial-eyebrow">{when}</p>
            <div>
              <h2 className="mb-3 text-2xl font-medium text-rose-text">
                {title}
              </h2>
              <p className="leading-7 text-ink/80">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="mt-12 bg-rose-blush p-7 md:p-10">
        <h2 className="text-2xl font-medium text-rose-text">
          Terms awaiting approval
        </h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            "Price",
            "Included visits and services",
            "Eligibility",
            "End date",
          ].map((term) => (
            <div key={term}>
              <dt className="font-medium">{term}</dt>
              <dd>[Pending approval]</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
