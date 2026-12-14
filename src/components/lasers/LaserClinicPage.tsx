import Image from "next/image";
import Link from "next/link";
import { FaqAccordion, FaqSchema } from "@/components/blocks/FaqAccordion";
import { TrustStrip } from "@/components/blocks/TrustStrip";
import { Button } from "@/components/ui/Button";
import { locations } from "@/lib/data";
import { localBusinessSchema } from "@/lib/schemas";
import { laserPrices, napaSeries, priceNotes } from "@/lib/laser-pricing";
import { laserPageCopy } from "@/lib/laser-pages";
import {
  LASER_CLINICS,
  LASER_CONSULT,
  LASER_CHANGES,
  LASER_PHONE,
  clinicTools,
  type LaserClinic,
} from "@/lib/lasers-category";

const planningFactors = [
  {
    title: "Your goal",
    body: "Point out the spot, area or texture you want to discuss.",
  },
  {
    title: "Your skin",
    body: "Your provider reviews your skin, medications, history and previous treatments.",
  },
  {
    title: "Time outdoors",
    body: "Mention recent tanning, travel or upcoming sun exposure.",
  },
  {
    title: "Recovery",
    body: "Ask about aftercare and time away from work or events.",
  },
];

export function LaserClinicPage({ city }: { city: LaserClinic }) {
  const copy = laserPageCopy[city];
  const clinic = locations[city];
  const info = LASER_CLINICS[city];
  const tools = clinicTools(city);
  const faqs = [
    ...copy.questions,
    {
      question: "How does the consultation deposit work?",
      answer: LASER_CONSULT + " " + LASER_CHANGES,
    },
    {
      question: "Can I have treatment at the consultation?",
      answer:
        "Your appointment is for an assessment. Your provider will discuss suitability and scheduling with you before any treatment.",
    },
  ];
  const business = localBusinessSchema(clinic);
  const url =
    "https://experiencerella.com/" +
    city +
    "/laser" +
    (city === "napa" ? "/" : "");
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      business,
      {
        "@type": "Service",
        "@id": url + "#service",
        url,
        name: "Laser and light treatments in " + clinic.city,
        serviceType: [
          "Initial Laser Consult",
          ...tools.map((t) => t.name),
          "DEKA Advance",
          ...(city === "napa" ? ["Phoenix CO2", "Laser spot treatment"] : []),
        ],
        provider: { "@id": business["@id"] },
        areaServed: { "@type": "City", name: clinic.city },
      },
    ],
  };
  return (
    <>
      <FaqSchema items={faqs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />

      <section className="overflow-hidden bg-paper py-16 md:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 md:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:px-12">
          <div>
            <p className="mb-5 text-[0.6875rem] font-bold uppercase tracking-[0.22em] text-rose-text">
              Laser &amp; light-based care · Downtown {clinic.name}
            </p>
            <h1 className="mb-6 text-[clamp(2.75rem,6vw,4.9rem)] font-medium leading-[0.98] tracking-[-0.06em] text-rose-text">
              {copy.headline}
            </h1>
            <p className="mb-8 max-w-[650px] text-lg font-light leading-relaxed text-silver-dark md:text-xl">
              {copy.lead}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                disableHover
                href={info.booking}
                data-cta="service-booking"
                className="rounded-full text-center"
              >
                Book your Initial Laser Consult
              </Button>
              <Button
                disableHover
                href={LASER_PHONE}
                data-cta="phone"
                variant="ghost"
                className="rounded-full bg-white/75"
              >
                Call 707.358.2928
              </Button>
            </div>
            <p className="mt-5 text-xs leading-6 text-ink/70">
              30 minutes · $100 deposit credited toward treatment. After you
              attend, it’s refundable if you’re ineligible or decide against
              treatment.{" "}
              <a className="underline underline-offset-4" href="#consult-terms">
                See deposit terms
              </a>
            </p>
          </div>

          <div className="relative aspect-square self-center overflow-hidden bg-rose-blush sm:aspect-[4/3]">
            <Image
              src={copy.image}
              alt={copy.alt}
              fill
              loading="eager"
              className="object-cover object-center"
              sizes="(min-width: 1024px) 46vw, 92vw"
            />
            <div className="absolute inset-x-0 bottom-0 border-t border-white/30 bg-white/94 p-5 md:p-6">
              <p className="mb-2 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-rose-text">
                Rella Aesthetics — {clinic.name}
              </p>
              <p className="text-lg font-medium leading-snug text-ink">
                {clinic.address} · {clinic.hours.join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <TrustStrip
        ariaLabel={"Rella " + clinic.name + " laser visit facts"}
        items={[
          "Consultation first",
          "30 minutes",
          "$100 deposit",
          "Downtown " + clinic.name,
        ]}
      />

      <section
        className="py-20 md:py-28"
        aria-labelledby={`${city}-laser-options`}
      >
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[780px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
              Laser and light options
            </p>
            <h2
              id={`${city}-laser-options`}
              className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl"
            >
              {copy.options}
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Compare what each option addresses and how much time you might
              need afterward. Your skin, the treatment area and the settings all
              affect recovery.
            </p>
            <p className="mt-4 text-sm leading-6 text-ink/70">
              Hair removal pricing depends on the area. Ask your provider to
              confirm the cost of one visit and the total for any series.
            </p>
          </div>
          <table className="w-full table-fixed border-collapse text-left text-sm leading-relaxed text-ink md:text-base">
            <caption className="sr-only">
              Laser and light treatments at Rella {clinic.name}
            </caption>
            <thead className="border-y border-rule bg-rose-blush">
              <tr>
                {["Option", "Purpose", "Recovery"].map((text) => (
                  <th scope="col" key={text} className="p-2 font-medium md:p-5">
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tools.map((tool) => (
                <tr
                  key={tool.id}
                  className="border-b border-rule align-top [overflow-wrap:anywhere]"
                >
                  <th
                    scope="row"
                    className="p-2 font-medium text-rose-text md:p-5"
                  >
                    <Link
                      href={tool.href}
                      className="underline underline-offset-4"
                    >
                      {tool.name}
                    </Link>
                    {priceNotes(city, tool.id).map((line) => (
                      <span
                        key={line}
                        className="mt-2 block text-sm font-normal leading-5 text-ink"
                      >
                        {line}
                      </span>
                    ))}
                  </th>
                  <td className="p-2 md:p-5">{tool.job}</td>
                  <td className="p-2 md:p-5">{tool.recovery}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {city === "napa" && (
            <p className="mt-6 text-sm leading-6 text-ink/80">
              Laser spot treatment is {laserPrices.spot} in Napa. Ask your
              provider which area that covers.
            </p>
          )}
          <details className="mt-6 border-y border-rule py-5">
            <summary className="cursor-pointer text-base font-medium text-ink">
              {city === "napa" ? "Treatment series and fees" : "Pricing and fees"}
            </summary>
            {city === "napa" ? (
              <>
                <p className="mb-3 mt-5 text-sm font-medium text-ink">
                  Napa series · three treatments
                </p>
                <dl className="max-w-[540px] divide-y divide-rule text-sm text-ink">
                  {napaSeries.map((rate) => (
                    <div
                      key={rate.label}
                      className="flex justify-between gap-4 py-3"
                    >
                      <dt>{rate.label}</dt>
                      <dd>{rate.amount}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-sm leading-6 text-ink/80">
                  Rella Photoglow, Rella Renewal and Rella Deep Resurfacing
                  include the face, neck, décolletage and hands. Ask your
                  provider about pricing for a different combination of areas.
                </p>
              </>
            ) : (
              <p className="mt-4 text-sm leading-6 text-ink/80">
                Bring a list of the areas you want to treat. Your Vacaville
                provider can explain which visits a package covers and any
                extra costs before you decide.
              </p>
            )}
            <p className="mt-4 text-sm leading-6 text-ink/80">
              For hair removal, ask how to prepare and when the separate{" "}
              {laserPrices.shaving} shaving fee applies.
            </p>
          </details>
          <Link
            href="/services/lasers#explore-by-concern"
            className="mt-7 inline-block text-sm font-semibold text-rose-text underline underline-offset-4"
          >
            Explore by concern with the Laser Treatment Finder
          </Link>
        </div>
      </section>

      {city === "napa" ? (
        <section
          className="bg-rose-blush py-20 md:py-24"
          aria-labelledby="napa-hair-removal"
        >
          <div className="mx-auto grid max-w-[1120px] gap-9 px-6 md:px-8 lg:grid-cols-[0.78fr_1.22fr]">
            <h2
              id="napa-hair-removal"
              className="text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl"
            >
              Laser hair removal in Napa.
            </h2>
            <div className="space-y-4 text-lg font-light leading-relaxed text-ink/80">
              <p>
                Start by naming the area you want to treat. At Napa House, your
                provider can explain whether it falls in the small, medium or
                large area category and what that means for the cost.
              </p>
              <p>
                Hair reduction often involves more than one visit. Ask when to
                return, how sun exposure affects scheduling and what to expect
                between appointments.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          className="bg-rose-blush py-20 md:py-28"
          aria-labelledby={`${city}-laser-pricing`}
        >
          <div className="mx-auto grid max-w-[1120px] gap-9 px-6 md:px-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
            <div>
              <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
                Current full-face pricing
              </p>
              <h2
                id={`${city}-laser-pricing`}
                className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl"
              >
                IPL and CoolPeel in Vacaville.
              </h2>
              <p className="text-lg font-light leading-relaxed text-ink/70">
                Compare IPL and CoolPeel with your provider. Ask how each fits
                your goals and how much recovery time to plan for.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <article className="border border-ink/12 bg-white p-7">
                <p className="mb-3 text-4xl font-medium tracking-[-0.045em] text-ink">
                  {laserPrices.ipl}
                </p>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-rose-text">
                  IPL full face
                </h3>
                <p className="text-sm leading-7 text-ink/70">
                  For a full-face IPL photofacial.
                </p>
              </article>
              <article className="border border-rose bg-white p-7">
                <p className="mb-3 text-4xl font-medium tracking-[-0.045em] text-ink">
                  {laserPrices.coolpeel}
                </p>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-rose-text">
                  CO2 CoolPeel full face
                </h3>
                <p className="text-sm leading-7 text-ink/70">
                  For full-face CoolPeel resurfacing.
                </p>
              </article>
            </div>
          </div>
        </section>
      )}
      <section
        className="bg-rose py-20 text-white md:py-28"
        aria-labelledby={`${city}-laser-plan`}
      >
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[760px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white">
              Plan the treatment and the calendar
            </p>
            <h2
              id={`${city}-laser-plan`}
              className="mb-5 text-3xl font-medium tracking-[-0.04em] md:text-5xl"
            >
              Four factors shape the recommendation.
            </h2>
            <p className="text-lg font-light leading-relaxed text-white">
              Bring your questions and any dates that matter to you.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {planningFactors.map((factor, index) => (
              <article
                key={factor.title}
                className="border border-white/15 bg-white/[0.04] p-6"
              >
                <span className="mb-8 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-rose-text">
                  {index + 1}
                </span>
                <h3 className="mb-3 text-xl font-medium">{factor.title}</h3>
                <p className="text-sm leading-7 text-white">{factor.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="py-20 md:py-28"
        aria-labelledby={`${city}-laser-consult`}
      >
        <div className="mx-auto grid max-w-[1040px] gap-8 px-6 md:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
              Your first step
            </p>
            <h2
              id={`${city}-laser-consult`}
              className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl"
            >
              What happens at your first visit?
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              {copy.visit} Your provider reviews your skin, risks and
              alternatives before you decide whether to go ahead.
            </p>
          </div>
          <div
            id="consult-terms"
            className="scroll-mt-28 border-l-4 border-rose bg-rose-blush p-7 md:p-10"
          >
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">
              Your consultation deposit
            </p>
            <p className="mb-6 text-lg leading-8 text-silver-dark">
              {LASER_CONSULT} {LASER_CHANGES}{" "}
              <Link className="underline" href="/cancellation-policy">
                Read the cancellation policy
              </Link>
            </p>
            <Button
              disableHover
              href={info.booking}
              data-cta="service-booking"
              className="rounded-full text-center"
            >
              Book your Initial Laser Consult
            </Button>
            <Link
              href="/services/laser-treatments"
              className="mt-6 block text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text"
            >
              Read the full laser-treatment guide →
            </Link>
            <Link
              href="/services/co2-laser"
              className="mt-3 block text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text"
            >
              Compare CO2 CoolPeel and CO2 resurfacing →
            </Link>
          </div>
        </div>
      </section>

      <section
        className="bg-rose-blush py-20 md:py-24"
        aria-labelledby={`visit-rella-${city}-laser`}
      >
        <div className="mx-auto grid max-w-[1000px] gap-8 px-6 md:grid-cols-[1fr_auto] md:items-center md:px-8">
          <div>
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
              Visit Rella {clinic.name}
            </p>
            <h2
              id={`visit-rella-${city}-laser`}
              className="mb-3 text-3xl font-medium tracking-[-0.035em] text-rose-text"
            >
              {clinic.address} · {clinic.city}, {clinic.state} {clinic.zip}
            </h2>
            <p className="text-ink/70">{clinic.hours.join(" · ")}</p>
            <p className="mt-2 text-ink/70">{copy.parking}</p>
          </div>
          <Button
            href={clinic.mapUrl}
            variant="ghost"
            disableHover
            className="rounded-full bg-white"
          >
            Get Directions
          </Button>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby={`${city}-laser-faq`}>
        <div className="mx-auto max-w-[900px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
            Questions, answered
          </p>
          <h2
            id={`${city}-laser-faq`}
            className="mb-8 text-3xl font-medium tracking-[-0.035em] text-rose-text md:text-5xl"
          >
            {clinic.name} laser FAQ
          </h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <section
        className="bg-rose py-20 text-center text-white"
        aria-labelledby={"visit-next-" + city}
      >
        <div className="mx-auto max-w-[720px] px-6">
          <h2
            id={"visit-next-" + city}
            className="mb-4 text-3xl font-medium tracking-[-0.035em] md:text-5xl"
          >
            Start with your questions.
          </h2>
          <p className="mb-8 text-lg font-light leading-relaxed text-white">
            Choose an available time for your Initial Laser Consult in{" "}
            {clinic.name}.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              disableHover
              href={info.booking}
              data-cta="service-booking"
              className="rounded-full bg-white !text-rose-text"
            >
              Book your Initial Laser Consult
            </Button>
            <Button
              disableHover
              href={LASER_PHONE}
              data-cta="phone"
              variant="ghost"
            >
              Call Rella
            </Button>
          </div>
          <p className="mt-6 text-xs leading-6 text-white">
            Individual results vary. Laser and light-based treatment
            eligibility, device selection, settings, treatment area, and timing
            require an individualized assessment.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-white">
            <Link
              href="/cancellation-policy"
              className="underline underline-offset-4 hover:text-white"
            >
              Cancellation policy
            </Link>
            <Link
              href={"/locations/" + city}
              className="underline underline-offset-4 hover:text-white"
            >
              {clinic.name} clinic details
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
