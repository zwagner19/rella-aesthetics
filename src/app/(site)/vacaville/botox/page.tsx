import { withWebsiteSeo } from "@/lib/website-seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProviderInstagram } from "@/components/team/ProviderInstagram";
import { Button } from "@/components/ui/Button";
import { FaqAccordion, FaqSchema } from "@/components/blocks/FaqAccordion";
import { TrustStrip } from "@/components/blocks/TrustStrip";
import { resolveBookingHref } from "@/lib/booking-routes";
import { locations } from "@/lib/data";
import { PRICING } from "@/lib/napa-botox-facts";
import { additionalTeamMembers, leadershipMember, teamRoleGroups } from "@/content/team";
import { localBusinessSchema } from "@/lib/schemas";

const CANONICAL = "https://experiencerella.com/vacaville/botox";
const BOOKING_HREF = resolveBookingHref({ location: "vacaville", service: "botox" });
const clinic = locations.vacaville;

type InjectorSource = {
  readonly name: string;
  readonly role: string;
  readonly primaryLocation: string;
  readonly alsoServes: string | null;
};

const roster: readonly InjectorSource[] = [
  ...teamRoleGroups.flatMap((group) => group.members as readonly InjectorSource[]),
  ...(additionalTeamMembers as readonly InjectorSource[]),
];

function rosterMember(name: string): InjectorSource {
  const member = roster.find((entry) => entry.name === name);
  if (!member) throw new Error(`Missing approved team member: ${name}`);
  return member;
}

/**
 * Vacaville tox injectors, taken from the approved /team roster so names and
 * roles never drift from the team page. Notes restate only that roster's bios.
 */
const anna = rosterMember("Anna Johnson");
const devyn = rosterMember("Devyn Pickett");
const warda = rosterMember("Warda Harchaoui");
const marisa = rosterMember("Marisa Avalos");

const vacavilleInjectors = [
  {
    name: anna.name,
    role: anna.role,
    note: "Rella's lead injector, based at Rella Vacaville. Her focus includes neurotoxin injections (Botox and Dysport), dermal fillers, and full facial balancing.",
  },
  {
    name: warda.name,
    role: warda.role,
    note: "A physician assistant based at Rella Vacaville. She specializes in wellness care, including hormones and weight loss, and also provides the same injectable treatments as Rella's injectors.",
  },
  {
    name: devyn.name,
    role: devyn.role,
    note: "An aesthetic registered nurse based primarily in Napa who also treats patients at Rella Vacaville on some days.",
  },
  {
    name: marisa.name,
    role: marisa.role,
    note: "An aesthetic registered nurse based primarily in Napa who also treats patients at Rella Vacaville on some days.",
  },
] as const;

const ownerName = `${leadershipMember.name.replace("Dr. ", "")}, ${leadershipMember.credentials}`;

const injectorFaqAnswer = `Botox and Dysport at Rella Vacaville are provided by Rella's injector team. ${anna.name}, ${anna.role}, is Rella's lead injector and is based in Vacaville. ${warda.name}, ${warda.role}, is also based in Vacaville and provides injectables alongside her wellness care. ${devyn.name}, ${devyn.role}, and ${marisa.name}, ${marisa.role}, are based primarily in Napa and also treat patients in Vacaville on some days. Rella is physician-owned by ${ownerName}; Dr. Wagner does not perform aesthetic treatments or injections. You can choose an available professional when you book.`;

const defaultMetadata: Metadata = {
  title: "Botox in Vacaville, CA | Pricing & Visit Guide",
  description:
    "Explore current Botox and Dysport pricing, product-specific timing, and what to expect at Rella Aesthetics, 542 Main St in Vacaville.",
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: "Botox in Vacaville, CA | Rella Aesthetics",
    description:
      "Current Botox and Dysport pricing, clear visit details, and the Vacaville injectable booking chooser at Rella Aesthetics.",
    url: CANONICAL,
    type: "website",
    images: [
      {
        url: "/images/service-botox.jpg",
        alt: "Botox and Dysport consultation at Rella Aesthetics in Vacaville",
      },
    ],
  },
};

const faqs = [
  {
    question: "How much are Botox and Dysport at Rella Vacaville?",
    answer: `Standard Botox pricing is ${PRICING.botoxPerUnit}/unit and Dysport is ${PRICING.dysportPerUnit}/unit. The 2026 Tox Membership is ${PRICING.membershipMonthly}/month with a one-year commitment; member rates are ${PRICING.memberBotoxPerUnit}/unit for Botox and ${PRICING.memberDysportPerUnit}/unit for Dysport. Your provider reviews the proposed units and expected total before treatment.`,
  },
  {
    question: "Who performs Botox and Dysport injections at Rella Vacaville?",
    answer: injectorFaqAnswer,
  },
  {
    question: "How many units will I need?",
    answer:
      "That depends on the product, treatment area, facial movement, prior treatment, and your goals. Your provider maps the proposed units and expected total during the consultation before treatment.",
  },
  {
    question: "Is there a deposit to book a Botox consultation?",
    answer:
      "Yes. Consultations at Rella Vacaville are booked with a $100 deposit, and the full $100 goes toward any treatment you choose. If you aren't medically a good candidate, or you decide not to go ahead with treatment, the deposit is fully refunded. It simply holds your appointment time. Please give at least 48 hours' notice if you need to cancel or reschedule. Rella may retain your $100 deposit for changes within 48 hours or a no-show. Emergencies are reviewed individually.",
  },
  {
    question: "Do you take Allē or Aspire rewards in Vacaville?",
    answer:
      "Yes. Rella Vacaville accepts both Allē (Botox) and Aspire (Dysport) rewards. Bring your account login to your visit and we'll apply your points.",
  },
  {
    question: "When do Botox and Dysport results appear?",
    answer:
      "Botox softening may begin in 4–7 days, while Dysport can show results in 2–5 days. Full effect is assessed around two weeks, and individual response varies.",
  },
  {
    question: "How long do results typically last?",
    answer:
      "Results commonly last around 3–4 months, but timing varies by person, product, treatment area, dose, and treatment plan.",
  },
  {
    question: "Where is Rella Aesthetics in Vacaville?",
    answer:
      "Rella Aesthetics is at 542 Main St in downtown Vacaville, CA 95688. The clinic is open Tuesday through Friday, 9am–5pm, and Saturday, 9am–1pm; it is closed Sunday and Monday. Free street parking is available on Main St, and there is a free public lot behind the building.",
  },
  {
    question: "What happens when I select the booking button?",
    answer:
      "The button opens Rella Vacaville's live injectable category. Choose the tox service, professional, and appointment that fit your visit before confirming.",
  },
] as const;

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${CANONICAL}#service`,
  name: "Botox and Dysport in Vacaville",
  serviceType: "Neuromodulator consultation and treatment",
  description: defaultMetadata.description,
  url: CANONICAL,
  image: "https://experiencerella.com/images/service-botox.jpg",
  provider: {
    "@type": ["MedicalBusiness", "DaySpa"],
    "@id": "https://experiencerella.com/locations/vacaville#location",
    name: "Rella Aesthetics — Vacaville",
    telephone: "+17073582928",
    address: {
      "@type": "PostalAddress",
      streetAddress: clinic.address,
      addressLocality: clinic.city,
      addressRegion: clinic.state,
      postalCode: clinic.zip,
      addressCountry: "US",
    },
  },
  areaServed: {
    "@type": "City",
    name: "Vacaville",
    containedInPlace: { "@type": "State", name: "California" },
  },
  availableChannel: {
    "@type": "ServiceChannel",
    serviceUrl: BOOKING_HREF,
    servicePhone: "+17073582928",
    serviceLocation: { "@id": "https://experiencerella.com/locations/vacaville#location" },
  },
};

const pricingCards = [
  {
    value: `${PRICING.botoxPerUnit}/unit`,
    label: "Botox · standard",
    detail: "Product-specific units and total are mapped before treatment.",
  },
  {
    value: `${PRICING.dysportPerUnit}/unit`,
    label: "Dysport · standard",
    detail: "Dysport units are product-specific and not interchangeable with Botox units.",
  },
  {
    value: `${PRICING.membershipMonthly}/month`,
    label: "2026 Tox Membership",
    detail: `${PRICING.memberBotoxPerUnit}/unit Botox · ${PRICING.memberDysportPerUnit}/unit Dysport · one-year commitment.`,
  },
] as const;

export default function VacavilleBotoxPage() {
  return (
    <>
      <FaqSchema items={faqs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceSchema).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessSchema(clinic)).replace(/</g, "\\u003c"),
        }}
      />

      <section className="overflow-hidden bg-paper py-16 md:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 md:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:px-12">
          <div>
            <p className="mb-5 text-[0.6875rem] font-bold uppercase tracking-[0.22em] text-rose-text">
              Injectables · Downtown Vacaville
            </p>
            <h1 className="mb-6 text-[clamp(2.75rem,6vw,4.9rem)] font-medium leading-[0.98] tracking-[-0.06em] text-rose-text">
              Botox &amp; Dysport in Vacaville.
            </h1>
            <p className="mb-8 max-w-[650px] text-lg font-light leading-relaxed text-silver-dark md:text-xl">
              Current per-unit pricing, product-specific timing, and a consultation-led plan at Rella Aesthetics on Main Street.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button disableHover href={BOOKING_HREF} data-cta="service-booking" className="rounded-full">
                Browse Injectable Booking
              </Button>
              <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="rounded-full bg-white/75">
                Call 707.358.2928
              </Button>
            </div>
            <p className="mt-5 text-xs leading-6 text-ink/70">
              Opens Rella Vacaville&apos;s live injectable category. No service, professional, or appointment is selected for you.
            </p>
          </div>

          <div className="relative aspect-square self-center overflow-hidden bg-rose-blush sm:aspect-[4/3]">
            <Image
              src="/images/service-botox.jpg"
              alt="A provider administering an injectable treatment to a patient's forehead"
              fill
              preload
              className="object-cover object-center"
              sizes="(min-width: 1024px) 46vw, 92vw"
            />
            <div className="absolute inset-x-0 bottom-0 border-t border-white/30 bg-white/94 p-5 md:p-6">
              <p className="mb-2 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-rose-text">Rella Aesthetics — Vacaville</p>
              <p className="text-lg font-medium leading-snug text-ink">542 Main St · Tuesday–Friday, 9am–5pm · Saturday, 9am–1pm · Sunday–Monday: Closed</p>
            </div>
          </div>
        </div>
      </section>

      <TrustStrip
        ariaLabel="Rella Vacaville Botox visit facts"
        items={["Consultation first", "Current public pricing", "Downtown Vacaville", "Plan before treatment"]}
      />

      <section className="py-20 md:py-28" aria-labelledby="vacaville-botox-pricing">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[760px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Pricing first</p>
            <h2 id="vacaville-botox-pricing" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              Know the rate before you choose the plan.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Botox and Dysport use different, non-interchangeable units. Your provider reviews the proposed product, units, and expected total before treatment.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {pricingCards.map((card, index) => (
              <article key={card.label} className="border border-ink/12 bg-white p-7">
                <span className="mb-8 block text-xs font-bold tracking-[0.18em] text-rose-text">0{index + 1}</span>
                <p className="mb-2 text-3xl font-medium tracking-[-0.035em] text-ink">{card.value}</p>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-silver-dark">{card.label}</h3>
                <p className="text-sm leading-7 text-ink/70">{card.detail}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 border-l-4 border-rose bg-rose-blush p-7 md:flex-row md:items-center md:p-9">
            <p className="max-w-[700px] text-sm leading-7 text-silver-dark">
              Membership pricing has a one-year commitment. Compare every injectable plan, included benefit, and current member rate before enrolling.
            </p>
            <Link href="/membership" className="shrink-0 text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text">
              Compare memberships →
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-rose py-20 text-white md:py-28" aria-labelledby="vacaville-botox-visit">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-6 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white">Your visit</p>
            <h2 id="vacaville-botox-visit" className="mb-5 text-3xl font-medium tracking-[-0.04em] md:text-5xl">
              Consultation first. Product second.
            </h2>
            <p className="text-lg font-light leading-relaxed text-white">
              The responsible plan starts with facial movement, goals, treatment history, and a clear explanation of product-specific dosing.
            </p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {[
              "Review your goals, health history, prior neuromodulator treatment, and facial movement.",
              "Discuss Botox and Dysport as distinct products with non-interchangeable units.",
              "Map the proposed areas, units, per-unit rate, and expected total before treatment.",
              "Review product-specific onset, the two-week assessment point, aftercare, and an appropriate follow-up plan.",
            ].map((step, index) => (
              <li key={step} className="border border-white/15 bg-white/[0.04] p-6">
                <span className="mb-7 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-rose-text">{index + 1}</span>
                <p className="text-sm leading-7 text-white">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="vacaville-botox-providers">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[760px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Who treats you</p>
            <h2 id="vacaville-botox-providers" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              Your injectors on Main Street.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Botox and Dysport at Rella Vacaville are provided by Rella&apos;s injector team of registered nurses and a physician assistant. Rella is physician-owned by {ownerName}, who does not perform aesthetic treatments or injections.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {vacavilleInjectors.map((injector) => (
              <article key={injector.name} className="border border-ink/12 bg-white p-7">
                <h3 className="mb-1 text-2xl font-medium tracking-[-0.03em] text-ink">{injector.name}</h3>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-rose-text">{injector.role}</p>
                <p className="text-sm leading-7 text-ink/70">{injector.note}</p>
                <ProviderInstagram name={injector.name} />
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            <Link href="/team" className="text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text">
              Meet the full Rella team →
            </Link>
            <Link href="/locations/vacaville" className="text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text">
              Rella Vacaville clinic details →
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="vacaville-botox-timing">
        <div className="mx-auto grid max-w-[1040px] gap-8 px-6 md:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Timing &amp; expectations</p>
            <h2 id="vacaville-botox-timing" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              Temporary improvement, assessed over time.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Botox softening may begin in 4–7 days, while Dysport can show results in 2–5 days. Full effect is assessed around two weeks. Results commonly last around 3–4 months, and individual response varies.
            </p>
          </div>
          <div className="border-l-4 border-rose bg-rose-blush p-7 md:p-10">
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">Important distinction</p>
            <p className="mb-6 text-lg leading-8 text-silver-dark">
              A lower per-unit number does not make Dysport directly cheaper than Botox because the products use different dosing units.
            </p>
            <Link href="/services/botox" className="text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text">
              Read the full Botox &amp; Dysport guide →
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-rose-blush py-20 md:py-24" aria-labelledby="visit-rella-vacaville">
        <div className="mx-auto grid max-w-[1000px] gap-8 px-6 md:grid-cols-[1fr_auto] md:items-center md:px-8">
          <div>
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Visit Rella Vacaville</p>
            <h2 id="visit-rella-vacaville" className="mb-3 text-3xl font-medium tracking-[-0.035em] text-rose-text">
              542 Main St · Vacaville, CA 95688
            </h2>
            <p className="text-ink/70">Tuesday–Friday: 9am–5pm · Saturday: 9am–1pm · Sunday–Monday: Closed</p>
          </div>
          <div className="flex flex-col gap-3">
            <Button href={BOOKING_HREF} data-cta="service-booking" disableHover className="rounded-full">Browse Injectable Booking</Button>
            <Button href={clinic.mapUrl} variant="ghost" disableHover className="rounded-full bg-white">Get Directions</Button>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="vacaville-botox-faq">
        <div className="mx-auto max-w-[900px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Questions, answered</p>
          <h2 id="vacaville-botox-faq" className="mb-8 text-3xl font-medium tracking-[-0.035em] text-rose-text md:text-5xl">
            Vacaville Botox FAQ
          </h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <section className="bg-rose py-20 text-center text-white" aria-labelledby="vacaville-botox-next-step">
        <div className="mx-auto max-w-[720px] px-6">
          <h2 id="vacaville-botox-next-step" className="mb-4 text-3xl font-medium tracking-[-0.035em] md:text-5xl">
            Ready for a clear Vacaville next step?
          </h2>
          <p className="mb-8 text-lg font-light leading-relaxed text-white">
            Open the live Vacaville injectable chooser, review the service details and booking terms, or call Rella before choosing a visit.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button disableHover href={BOOKING_HREF} data-cta="service-booking" className="rounded-full bg-white !text-rose-text">
              Browse Injectable Booking
            </Button>
            <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost">
              Call Rella
            </Button>
          </div>
          <p className="mt-6 text-xs leading-6 text-white">
            Individual results vary. Treatment eligibility, product, dose, placement, and timing require an individualized assessment.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-white">
            <Link href="/cancellation-policy" className="underline underline-offset-4 hover:text-white">Cancellation policy</Link>
            <Link href="/locations/vacaville" className="underline underline-offset-4 hover:text-white">Vacaville clinic details</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo("/vacaville/botox", defaultMetadata);
}
