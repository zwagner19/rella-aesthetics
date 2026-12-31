import { requireLaserReview } from "@/lib/laser-pages";
import {
  LASER_CITIES,
  LASER_CLINICS,
  LASER_CONSULT,
  LASER_CHANGES,
} from "@/lib/lasers-category";

export function generateMetadata() {
  requireLaserReview();
  return { title: "Different concerns, different tools · Draft" };
}
const questions = [
  [
    "Brown spots or redness",
    "Why might my provider discuss IPL?",
    "IPL uses pulses of light. A clinician first looks at what is causing the color change. For some spots or redness, IPL may be worth discussing. Ask about temporary darkening and your plans for time outdoors.",
  ],
  [
    "Texture, fine lines or acne scars",
    "How much healing time can I allow?",
    "CoolPeel and deeper CO2 resurfacing differ in intensity and recovery. Redness and peeling may last several days or longer. Both clinics offer DEKA Advance. At Napa House, you can also ask about Phoenix CO2. Erbium resurfacing is available only in Vacaville. Bring the date of any important event.",
  ],
  [
    "Unwanted hair",
    "What would a series of visits involve?",
    "Hair reduction often takes repeat visits. Ask how the area affects the schedule and how recent tanning could change the timing. Ask what one visit costs for your area and what a package includes.",
  ],
];

export default function DifferentToolsDraft() {
  requireLaserReview();
  return (
    <>
      <h1 className="mb-7 text-5xl font-medium tracking-[-0.045em] text-rose-text md:text-7xl">
        Different concerns, different tools.
      </h1>
      <p className="max-w-[42rem] text-xl font-light leading-relaxed text-silver-dark">
        Two people can point to the same part of their face and have different
        priorities. One wants to talk about a brown spot. The other notices the
        texture around it. Here’s how to start that conversation.
      </p>
      <div className="mt-12 divide-y divide-rule border-y border-rule">
        {questions.map(([topic, question, text]) => (
          <section
            key={topic}
            className="grid gap-4 py-10 md:grid-cols-[1fr_2fr]"
          >
            <p className="rella-editorial-eyebrow">{topic}</p>
            <div>
              <h2 className="mb-4 text-2xl font-medium text-rose-text">
                {question}
              </h2>
              <p className="leading-7 text-ink/80">{text}</p>
            </div>
          </section>
        ))}
      </div>
      <section className="mt-12 bg-rose-blush p-7 md:p-10">
        <h2 className="text-3xl font-medium tracking-[-0.035em] text-rose-text">
          What to bring to your consult
        </h2>
        <p className="my-5 leading-7">
          Share your goals, recent sun exposure, medications and previous
          treatments with your provider in person. Ask about risks, aftercare,
          alternatives and the option to wait.
        </p>
        <p className="text-sm leading-6">
          {LASER_CONSULT} {LASER_CHANGES}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {LASER_CITIES.map((city) => (
            <a
              key={city}
              href={LASER_CLINICS[city].booking}
              referrerPolicy="no-referrer"
              className="rella-cta-rect rella-cta-rect--filled"
            >
              Book in {LASER_CLINICS[city].name}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
