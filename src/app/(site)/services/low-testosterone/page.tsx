import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProviderInstagram } from "@/components/team/ProviderInstagram";
import { FaqAccordion, FaqSchema } from "@/components/blocks/FaqAccordion";
import { TrustStrip } from "@/components/blocks/TrustStrip";
import { Button } from "@/components/ui/Button";
import { HormoneSelfCheck } from "@/components/blocks/HormoneSelfCheck";
import { HORMONE_LABS_LINE } from "@/lib/hormone-labs";
import { additionalTeamMembers, teamRoleGroups } from "@/content/team";
import { resolveBookingHref } from "@/lib/booking-routes";
import { locations } from "@/lib/data";
import {
  LOW_T_CLINICS,
  HORMONE_CONSULT_DEPOSIT,
  LOW_T_PRESCRIBER,
  LOW_T_VISIT_PROVIDER,
} from "@/lib/low-testosterone-facts";
import { LOCATION_ENTITY_IDS, localBusinessSchema } from "@/lib/schemas";
import { withWebsiteSeo } from "@/lib/website-seo";

/**
 * Low testosterone / TRT consult page, one page for both clinics.
 *
 * Facts live in src/lib/low-testosterone-facts.ts. Keep the compliance
 * boundaries there when editing: labs first, treatment only if labs and an
 * evaluation support it, risks discussed, no prices, and no outcome promises.
 */

const PATH = "/services/low-testosterone";
const CANONICAL = `https://experiencerella.com${PATH}`;
const PHONE_HREF = "tel:+17073582928";
const PHONE_DISPLAY = "707.358.2928";
const HERO_IMAGE = "/images/team/warda-harchaoui.jpg";

type RosterSource = { readonly name: string; readonly role: string };

const roster: readonly RosterSource[] = [
  ...teamRoleGroups.flatMap((group) => group.members as readonly RosterSource[]),
  ...(additionalTeamMembers as readonly RosterSource[]),
];

function rosterMember(name: string): RosterSource {
  const member = roster.find((entry) => entry.name === name);
  if (!member) throw new Error(`Missing approved team member: ${name}`);
  return member;
}

/** Visit provider, taken from the approved /team roster so the name and role never drift. */
const warda = rosterMember(LOW_T_VISIT_PROVIDER);
const wardaName = `${warda.name}, ${warda.role}`;

/** Each clinic's live booking menu, the same clinic-pinned path the local pages use. */
const clinics = LOW_T_CLINICS.map((slug) => ({
  slug,
  ...locations[slug],
  label: slug === "napa" ? "Rella Napa" : "Rella Vacaville",
  bookingHref: resolveBookingHref({ location: slug }),
  image:
    slug === "napa" ? "/images/clinic/napa-reception.jpg" : "/images/clinic/vacaville-lounge.jpg",
  imageAlt: slug === "napa" ? "The reception area at Rella Napa" : "The lounge at Rella Vacaville",
}));

const DESCRIPTION =
  "Low T and testosterone therapy consults at Rella in Napa and Vacaville. Labs come first, and treatment is prescribed only if your labs and evaluation support it.";

const BASE_METADATA: Metadata = {
  title: "Low T & Testosterone Therapy (TRT) in Napa & Vacaville, CA",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: "Low T & Testosterone Therapy in Napa & Vacaville | Rella Aesthetics",
    description:
      "A testosterone consult that starts with labs, with Warda Harchaoui, PA-C, under the direction of Dr. Zachary Wagner.",
    url: PATH,
    images: [{ url: HERO_IMAGE, alt: "Warda Harchaoui, PA-C" }],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo(PATH, BASE_METADATA);
}

const SYMPTOMS = [
  "Low energy or feeling worn down",
  "A lower sex drive than usual",
  "Changes in mood, motivation, or focus",
  "Sleep that doesn't feel restful",
  "Losing strength or muscle you used to have",
  "You'd rather check your levels than wonder",
];

const STEPS = [
  {
    title: "Book your consultation",
    body: `Choose Napa or Vacaville. ${HORMONE_CONSULT_DEPOSIT.amount} reserves your spot, and it goes toward treatment if you move forward.`,
  },
  {
    title: "Get your labs drawn",
    body: `Labs come first, before any treatment decision. ${HORMONE_LABS_LINE}, so your plan starts from your numbers, not a guess.`,
  },
  {
    title: "Review with Warda, PA-C",
    body: "Sit down with Warda, PA-C, to go over your results, symptoms, health history, and the risks that apply to you.",
  },
  {
    title: "Decide on a plan",
    body: `If your labs and evaluation support treatment, ${LOW_T_PRESCRIBER}, writes the prescription. If they don't, you'll hear that plainly.`,
  },
];

const FAQS = [
  {
    question: "Do I need labs before testosterone therapy?",
    answer:
      `Yes. Labs come first, before any treatment decision. ${HORMONE_LABS_LINE}. Warda, PA-C, reviews your results together with your symptoms and health history.`,
  },
  {
    question: "Will I definitely get a prescription?",
    answer: `No. Testosterone therapy is prescribed only if your labs and evaluation support it. If it isn't the right fit, you'll hear that clearly, and your ${HORMONE_CONSULT_DEPOSIT.amount} deposit is refundable.`,
  },
  {
    question: "Who will I see?",
    answer: `Your face-to-face visit is with ${wardaName}, under the direction of ${LOW_T_PRESCRIBER}. If treatment is right for you, the prescription comes from Dr. Wagner.`,
  },
  {
    question: `How does the ${HORMONE_CONSULT_DEPOSIT.amount} deposit work?`,
    answer: HORMONE_CONSULT_DEPOSIT.summary,
  },
  {
    question: "Are there risks with testosterone therapy?",
    answer:
      "Yes. Testosterone therapy has risks and isn't right for everyone. Your provider will talk through the risks that apply to you, along with any questions you have, before you decide anything.",
  },
  {
    question: "How much does treatment cost?",
    answer:
      "Treatment prices aren't listed online because your plan depends on your labs and evaluation. Costs are reviewed with you before you commit to anything.",
  },
  {
    question: "Which clinic can I visit?",
    answer:
      "Either one. Low T consultations are offered at Rella Napa (1541 3rd St) and Rella Vacaville (542 Main St). Pick the clinic that's easier for you when you book.",
  },
];

const SERVICE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": ["Service", "MedicalTherapy"],
  "@id": `${CANONICAL}#service`,
  name: "Low testosterone (TRT) consultation and testosterone therapy",
  alternateName: ["Low T treatment", "Testosterone replacement therapy"],
  serviceType: "Testosterone therapy",
  description: DESCRIPTION,
  url: CANONICAL,
  image: `https://experiencerella.com${HERO_IMAGE}`,
  provider: {
    "@type": "Organization",
    "@id": "https://experiencerella.com/#organization",
    name: "Rella Aesthetics",
    telephone: "+17073582928",
  },
  areaServed: clinics.map((clinic) => ({
    "@type": "City",
    name: clinic.city,
    containedInPlace: { "@type": "State", name: "California" },
  })),
  availableChannel: clinics.map((clinic) => ({
    "@type": "ServiceChannel",
    serviceUrl: clinic.bookingHref,
    servicePhone: "+17073582928",
    serviceLocation: { "@id": LOCATION_ENTITY_IDS[clinic.slug] },
  })),
};

const headingClass =
  "break-words text-[clamp(1.75rem,8.5vw,1.875rem)] font-bold uppercase tracking-[0.035em] sm:text-3xl sm:tracking-[0.06em] md:text-5xl";

const linkClass =
  "text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text";

export default function LowTestosteronePage() {
  return (
    <>
      <FaqSchema items={FAQS} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(SERVICE_SCHEMA).replace(/</g, "\\u003c"),
        }}
      />
      {clinics.map((clinic) => (
        <script
          key={clinic.slug}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessSchema(clinic)).replace(/</g, "\\u003c"),
          }}
        />
      ))}

      {/* Hero */}
      <section className="bg-white py-16 md:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 md:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:px-12">
          <div>
            <p className="mb-5 text-sm font-medium italic tracking-[0.04em] text-ink">
              Low T &amp; TRT <br className="sm:hidden" />Napa &amp; Vacaville
            </p>
            <h1 className="mb-6 break-words text-[clamp(1.9rem,9vw,2.25rem)] font-bold uppercase leading-[1.04] tracking-[0.04em] text-rose-text sm:text-4xl sm:tracking-[0.08em] md:text-6xl">
              Low T &amp; testosterone therapy in Napa &amp; Vacaville
            </h1>
            <p className="mb-6 max-w-[600px] text-lg font-light leading-relaxed text-ink/70">
              If you&rsquo;ve been wondering whether low testosterone is behind how you feel, start with a
              consultation and labs. You&rsquo;ll see {wardaName}, under the direction of{" "}
              {LOW_T_PRESCRIBER}.
            </p>
            <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-rose bg-rose-blush px-5 py-2.5 text-sm font-medium text-ink">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose" />
              Labs first, before any treatment decision
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button href="#clinics" data-cta="low-t-clinics" className="whitespace-nowrap" disableHover>
                Book a consultation
              </Button>
              <Button href={PHONE_HREF} data-cta="phone" variant="ghost" className="whitespace-nowrap" disableHover>
                Call {PHONE_DISPLAY}
              </Button>
            </div>
            <p className="mt-5 max-w-[560px] text-xs font-light leading-relaxed text-silver">
              Treatment is prescribed only if your labs and evaluation support it. Risks are discussed with
              you before you decide. Individual results vary.
            </p>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-[1.5rem] bg-rose-blush">
            <Image
              src={HERO_IMAGE}
              alt="Warda Harchaoui, PA-C, who sees patients for low T consultations"
              fill
              loading="eager"
              className="object-cover object-top"
              sizes="(min-width: 1024px) 40vw, 100vw"
            />
            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 px-5 py-4 shadow-[0_12px_40px_rgba(26,26,26,0.12)]">
              <p className="text-base font-medium text-ink">{wardaName}</p>
              <p className="text-sm font-light text-silver">Low T consultations &middot; Napa &amp; Vacaville</p>
              <ProviderInstagram name={warda.name} />
            </div>
          </div>
        </div>
      </section>

      <TrustStrip
        ariaLabel="How Rella approaches testosterone therapy"
        items={[
          "Labs before any decision",
          "Physician-directed care",
          "Risks discussed up front",
          "Napa & Vacaville clinics",
        ]}
      />

      {/* Who it's for */}
      <section className="bg-white py-20 md:py-28" aria-labelledby="low-t-who">
        <div className="mx-auto max-w-[1000px] px-6 md:px-8">
          <p className="mb-4 text-sm font-medium italic text-ink">Who it&rsquo;s for</p>
          <h2 id="low-t-who" className={`${headingClass} mb-5 text-rose-text`}>
            Things people ask us about
          </h2>
          <p className="mb-9 max-w-[760px] text-lg font-light leading-relaxed text-ink/70">
            These are common reasons people book a low T consultation. They can have many causes, and low
            testosterone is only one possibility. Your labs and evaluation help sort out what&rsquo;s going on.
          </p>
          <ul className="grid gap-px bg-rose/35 sm:grid-cols-2">
            {SYMPTOMS.map((item) => (
              <li key={item} className="flex gap-4 bg-white p-6 text-ink">
                <span aria-hidden="true" className="font-bold text-ink">&#10003;</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-rose py-20 md:py-28" aria-labelledby="low-t-how">
        <div className="mx-auto max-w-[1100px] px-6 md:px-8">
          <p className="mb-4 text-sm font-medium italic text-white">How it works</p>
          <h2 id="low-t-how" className={`${headingClass} mb-10 text-white`}>
            Consult, labs, review, plan
          </h2>
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-4 border border-white/35 bg-rose p-6 text-white">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-rose-text">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-lg font-medium">{step.title}</span>
                <span className="leading-relaxed">{step.body}</span>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-[760px] leading-relaxed text-white">
            Testosterone therapy has risks and isn&rsquo;t right for everyone. Your provider will talk through
            the risks that apply to you before you decide anything.
          </p>
        </div>
      </section>

      {/* Who you see */}
      <section className="bg-rose-blush py-20 md:py-28" aria-labelledby="low-t-provider">
        <div className="mx-auto grid max-w-[1100px] gap-10 px-6 md:px-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-center">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[300px] overflow-hidden rounded-[1.5rem] bg-white">
            <Image
              src={HERO_IMAGE}
              alt="Warda Harchaoui, PA-C"
              fill
              className="object-cover object-top"
              sizes="(min-width: 1024px) 300px, 80vw"
            />
          </div>
          <div>
            <p className="mb-4 text-sm font-medium italic text-ink">Who you see</p>
            <h2 id="low-t-provider" className={`${headingClass} mb-6 text-ink`}>
              Warda, PA-C, with Dr. Wagner directing your care
            </h2>
            <p className="mb-5 text-lg font-light leading-relaxed text-ink/80">
              Your face-to-face visit is with {wardaName}. She reviews your symptoms, history, and labs with
              you and answers your questions.
            </p>
            <p className="mb-6 text-base font-light leading-relaxed text-ink/70">
              Warda, PA-C, works under the direction of {LOW_T_PRESCRIBER}, Rella&rsquo;s owner and physician. If
              treatment is right for you, the prescription ultimately comes from Dr. Wagner.
            </p>
            <Link href="/team" className={linkClass}>
              Meet the full Rella team →
            </Link>
          </div>
        </div>
      </section>

      {/* Deposit */}
      <section className="bg-white pb-4 pt-20 md:pb-8 md:pt-24" aria-labelledby="low-t-deposit">
        <div className="mx-auto max-w-[1000px] px-6 md:px-8">
          <div className="border-l-4 border-rose bg-rose-blush p-7 md:p-10">
            <p className="mb-4 text-sm font-medium italic text-ink">Reserving your consultation</p>
            <h2 id="low-t-deposit" className={`${headingClass} mb-5 text-rose-text`}>
              The {HORMONE_CONSULT_DEPOSIT.amount} deposit
            </h2>
            <p className="max-w-[760px] text-lg font-light leading-relaxed text-ink/80">{HORMONE_CONSULT_DEPOSIT.summary}</p>
          </div>
        </div>
      </section>

      <HormoneSelfCheck
        headingId="low-t-self-check"
        depositNote={HORMONE_CONSULT_DEPOSIT.summary}
        ctas={clinics.map((clinic) => ({
          href: clinic.bookingHref,
          label: `Book a consultation in ${clinic.name}`,
          dataCta: "service-booking",
        }))}
      />

      {/* Clinics with booking */}
      <section id="clinics" className="scroll-mt-24 bg-paper py-20 md:py-28" aria-labelledby="low-t-clinics">
        <div className="mx-auto max-w-[1100px] px-6 md:px-8">
          <p className="mb-4 text-sm font-medium italic text-ink">Two clinics</p>
          <h2 id="low-t-clinics" className={`${headingClass} mb-5 text-rose-text`}>
            Book in Napa or Vacaville
          </h2>
          <p className="mb-10 max-w-[760px] text-lg font-light leading-relaxed text-ink/70">
            Low T consultations are offered at both Rella clinics. Each button opens that clinic&rsquo;s live
            booking menu.
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {clinics.map((clinic) => (
              <article key={clinic.slug} className="flex flex-col overflow-hidden rounded-[1.25rem] border border-rose/40 bg-white">
                <div className="relative aspect-[16/9] w-full bg-rose-blush">
                  <Image
                    src={clinic.image}
                    alt={clinic.imageAlt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 768px) 50vw, 100vw"
                  />
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <h3 className="mb-2 text-2xl font-medium text-ink">{clinic.label}</h3>
                  <p className="mb-3 text-ink/80">
                    {clinic.address}, {clinic.city}, {clinic.state} {clinic.zip}
                  </p>
                  <ul className="mb-6 text-sm leading-6 text-ink/70">
                    {clinic.hours.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Button href={clinic.bookingHref} data-cta="service-booking" disableHover className="rounded-full">
                      Book in {clinic.name}
                    </Button>
                    <Button href={clinic.mapUrl} variant="ghost" disableHover className="rounded-full bg-white">
                      Get Directions
                    </Button>
                  </div>
                  <Link href={`/locations/${clinic.slug}`} className={`mt-5 ${linkClass}`}>
                    {clinic.label} clinic details →
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-8 text-base font-light text-ink/70">
            Prefer to talk first?{" "}
            <a className="font-medium text-ink underline" href={PHONE_HREF} data-cta="phone">
              Call {PHONE_DISPLAY}
            </a>
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-rose/25 bg-white py-20 md:py-28" aria-labelledby="low-t-faq">
        <div className="mx-auto max-w-[1000px] px-6 md:px-8">
          <h2 id="low-t-faq" className={`${headingClass} mb-10 text-rose-text`}>
            Low T &amp; TRT FAQ
          </h2>
          <FaqAccordion items={FAQS} />
          <div className="mt-10 border-l-2 border-rose pl-5">
            <p className="text-base font-light leading-relaxed text-ink/70">
              Looking at women&rsquo;s hormone care or peptide therapy too?{" "}
              <Link href="/services/hormone-peptide-therapy" className={linkClass}>
                See hormone &amp; peptide therapy →
              </Link>
            </p>
          </div>
          <p className="mt-10 text-xs font-light leading-relaxed text-silver">
            Testosterone therapy is prescribed only after labs and an evaluation, and only when they support
            it. Risks are discussed with you before you decide. Individual results vary.
          </p>
        </div>
      </section>
    </>
  );
}
