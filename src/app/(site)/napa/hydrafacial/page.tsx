import { withWebsiteSeo } from "@/lib/website-seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaqAccordion, FaqSchema } from "@/components/blocks/FaqAccordion";
import { TrustStrip } from "@/components/blocks/TrustStrip";
import { BookTrigger } from "@/components/guided-booking/BookTrigger";
import { Button } from "@/components/ui/Button";
import { napaHouseIdentity, napaHouseVisuals } from "@/content/napa-house";
import { locations } from "@/lib/data";
import { NAPA } from "@/lib/napa-botox-facts";
import { localBusinessSchema } from "@/lib/schemas";

const CANONICAL = "https://experiencerella.com/napa/hydrafacial";
// Opens the in-site booking menu, which reads Napa's live Boulevard menu
// (Signature, Deluxe and Platinum HydraFacial). Without JavaScript the trigger
// falls back to the external chooser at Napa's facial category.
const BOOKING_INTENT = { location: "napa", service: "hydrafacial" } as const;
const CTA_CLASS =
  "inline-flex items-center justify-center rounded-full border-[1.5px] border-rose bg-rose px-10 py-[18px] text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white transition-colors duration-150";
const clinic = locations.napa;
const { receptionInterior } = napaHouseVisuals;

const defaultMetadata: Metadata = {
  title: "HydraFacial in Napa, CA | Napa House Med Spa",
  description:
    "Signature, Deluxe and Platinum HydraFacial at Rella's Napa House on 3rd Street in downtown Napa. Choose a tier with a licensed professional and book online.",
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: "HydraFacial at Napa House | Rella Aesthetics Napa",
    description:
      "Three HydraFacial tiers at Napa House in downtown Napa, chosen around your skin, recent treatments and the dates on your calendar.",
    url: CANONICAL,
    type: "website",
    images: [
      {
        url: "/images/service-hydrafacial.jpg",
        alt: "HydraFacial treatment at Rella Aesthetics Napa House",
      },
    ],
  },
};

// Napa-specific approval and catalog evidence: docs/napa-hydrafacial-approved-facts.md.
const tiers = [
  {
    name: "Signature",
    timing: "$240 · 45 minutes",
    body: "The core HydraFacial sequence: cleanse, exfoliate, extract and hydrate. Listed in Napa's live facial menu.",
  },
  {
    name: "Deluxe",
    timing: "$300 · 45 minutes",
    body: "Signature's cleanse, exfoliate, extract and hydrate steps, plus personalized boosters and LED light therapy.",
  },
  {
    name: "Platinum",
    timing: "$390 · 75 minutes",
    body: "Deluxe's features, including personalized boosters and LED light therapy, plus lymphatic drainage.",
  },
] as const;

const sequence = [
  {
    title: "Cleanse",
    body: "The HydraFacial handpiece and solutions begin by cleansing the skin.",
  },
  {
    title: "Exfoliate",
    body: "Exfoliation follows, as part of the tier you and your provider chose.",
  },
  {
    title: "Extract",
    body: "The handpiece's Vortex-Fusion technology is used for the extraction step.",
  },
  {
    title: "Hydrate",
    body: "Hydrating solutions finish the sequence, followed by aftercare guidance for your skin.",
  },
] as const;

const bringToVisit = [
  "Your current routine, especially retinoids, acids, or prescription skin products.",
  "Any recent laser, peel, microneedling, injectable or waxing appointments.",
  "Sensitivities, active irritation, or reactions you have had to facials before.",
  "Dates that matter: a wedding, a trip, or a weekend of wine-country plans.",
] as const;

const faqs = [
  {
    question: "What is the difference between Signature, Deluxe and Platinum?",
    answer:
      "Signature cleanses, exfoliates, extracts and hydrates. Deluxe adds personalized boosters and LED light therapy. Platinum includes those features and lymphatic drainage. At standard Napa prices, Deluxe is $60 more than Signature and Platinum is $90 more than Deluxe. Natalie can help you choose an option based on your skin, goals and other treatments. Ask which optional add-ons, if any, would cost extra.",
  },
  {
    question: "How much is a HydraFacial in Napa?",
    answer:
      "Standard Napa prices are $240 for Signature, $300 for Deluxe and $390 for Platinum. Your provider will confirm your tier and any optional add-on costs before treatment.",
  },
  {
    question: "How long is a HydraFacial appointment at Napa House?",
    answer:
      "The listed service times are 45 minutes for Signature and Deluxe, and 75 minutes for Platinum. These are service durations, not a guarantee of your total time at the clinic. Ask the team how much time to allow for your visit.",
  },
  {
    question: "Can I get a HydraFacial before a wedding or event in Napa?",
    answer:
      "Many people book HydraFacial ahead of an event, but skin can still respond with temporary redness or sensitivity. Share the date and any recent treatments when you book so the team can help with timing.",
  },
  {
    question: "Is a HydraFacial the same as a regular facial?",
    answer:
      "No. HydraFacial is a branded, device-based sequence using its own handpiece and solutions. Napa House also offers other facial services and a skin consult if you are not sure which to choose.",
  },
  {
    question: "Where is Rella's Napa House?",
    answer:
      "Rella Aesthetics Napa House is at 1541 3rd St in downtown Napa, CA 94559. The clinic is open Wednesday through Saturday, 9am–5pm, and closed Sunday through Tuesday. Street and garage parking are within one block.",
  },
] as const;

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${CANONICAL}#service`,
  name: "HydraFacial in Napa",
  serviceType: "HydraFacial skin treatment",
  description: defaultMetadata.description,
  url: CANONICAL,
  image: "https://experiencerella.com/images/service-hydrafacial.jpg",
  provider: {
    "@type": ["MedicalBusiness", "DaySpa"],
    "@id": "https://experiencerella.com/locations/napa#location",
    name: "Rella Aesthetics — Napa",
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
    name: "Napa",
    containedInPlace: { "@type": "State", name: "California" },
  },
};

export default function NapaHydraFacialPage() {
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
              Skin care · {napaHouseIdentity.placeName}
            </p>
            <h1 className="mb-6 text-[clamp(2.75rem,6vw,4.9rem)] font-medium leading-[0.98] tracking-[-0.06em] text-rose-text">
              HydraFacial at Napa House
            </h1>
            <p className="mb-8 max-w-[650px] text-lg font-light leading-relaxed text-silver-dark md:text-xl">
              Signature, Deluxe and Platinum HydraFacial on 3rd Street in downtown Napa. Pick the tier that fits your skin and your week, with <Link href="/team#team-location-napa" className="underline underline-offset-4">Natalie</Link>, Napa&apos;s esthetician, to help you choose.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <BookTrigger intent={BOOKING_INTENT} data-cta="service-booking" className={`${CTA_CLASS} whitespace-nowrap`}>
                Book a Napa HydraFacial
              </BookTrigger>
              <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="whitespace-nowrap rounded-full bg-white/75">
                Call 707.358.2928
              </Button>
            </div>
            <p className="mt-5 text-xs leading-6 text-ink/70">
              Opens Rella Napa&apos;s live booking menu at HydraFacial. You choose the tier, professional and appointment.
            </p>
          </div>

          <div className="relative aspect-square self-center overflow-hidden bg-rose-blush sm:aspect-[4/3]">
            <Image
              src="/images/service-hydrafacial.jpg"
              alt="A handheld HydraFacial device applied near a patient's cheek"
              fill
              preload
              className="object-cover object-center"
              sizes="(min-width: 1024px) 46vw, 92vw"
            />
            <div className="absolute inset-x-0 bottom-0 border-t border-white/30 bg-white/94 p-5 md:p-6">
              <p className="mb-2 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-rose-text">
                Rella Aesthetics — {napaHouseIdentity.placeName}
              </p>
              <p className="text-lg font-medium leading-snug text-ink">
                {clinic.address} · {clinic.hours.join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <TrustStrip
        ariaLabel="Rella Napa HydraFacial visit facts"
        items={["Signature, Deluxe & Platinum", "Licensed professionals", "Book online", "Downtown Napa"]}
      />

      <section className="py-20 md:py-28" aria-labelledby="napa-hydrafacial-tiers">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[790px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
              The Napa tiers
            </p>
            <h2 id="napa-hydrafacial-tiers" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              One sequence, three levels.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Every HydraFacial tier is built on the same cleanse, exfoliate, extract and hydrate steps. Compare what each tier includes in the live menu, and ask the team if you are torn between two.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {tiers.map((tier, index) => (
              <article
                key={tier.name}
                className={`border p-7 ${index === 0 ? "border-rose bg-rose-blush" : "border-ink/12 bg-white"}`}
              >
                <h3 className="mb-2 text-2xl font-medium tracking-[-0.025em] text-rose-text">{tier.name} HydraFacial</h3>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-rose-text">{tier.timing}</p>
                <p className="text-sm leading-7 text-ink/70">{tier.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-rose py-20 text-white md:py-28" aria-labelledby="napa-hydrafacial-sequence">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-6 md:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="relative mx-auto aspect-[2/3] w-full max-w-[340px] overflow-hidden bg-white/10">
            <Image
              src={receptionInterior.src}
              alt={receptionInterior.alt}
              fill
              className="object-cover object-center"
              sizes="(min-width: 1024px) 340px, 80vw"
            />
          </div>
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white">In the treatment room</p>
            <h2 id="napa-hydrafacial-sequence" className="mb-5 text-3xl font-medium tracking-[-0.04em] md:text-5xl">
              Cleanse, exfoliate, extract, hydrate.
            </h2>
            <p className="mb-10 text-lg font-light leading-relaxed text-white">
              HydraFacial is a branded, device-based facial. Your provider confirms the tier and any add-ons with you before the handpiece comes out.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {sequence.map((step, index) => (
                <article key={step.title} className="border border-white/15 bg-white/[0.04] p-6">
                  <span className="mb-6 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-rose-text">{index + 1}</span>
                  <h3 className="mb-3 text-xl font-medium">{step.title}</h3>
                  <p className="text-sm leading-7 text-white">{step.body}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="napa-hydrafacial-prepare">
        <div className="mx-auto grid max-w-[1040px] gap-10 px-6 md:px-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Before you book</p>
            <h2 id="napa-hydrafacial-prepare" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              What to tell the Napa team.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              HydraFacial is not right for every skin on every day. A few details help your provider choose the tier and the timing.
            </p>
          </div>
          <ul className="divide-y divide-ink/12 border-y border-ink/12">
            {bringToVisit.map((item) => (
              <li key={item} className="py-5 text-base leading-7 text-ink/80">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-rose-blush py-20 md:py-24" aria-labelledby="napa-hydrafacial-membership">
        <div className="mx-auto grid max-w-[1000px] gap-8 px-6 md:grid-cols-[1fr_auto] md:items-center md:px-8">
          <div>
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Already a member?</p>
            <h2 id="napa-hydrafacial-membership" className="mb-3 text-3xl font-medium tracking-[-0.035em] text-rose-text">
              Some memberships include a HydraFacial.
            </h2>
            <p className="max-w-[700px] text-ink/70">
              Rella&apos;s injectable memberships each include one complimentary HydraFacial at a specified tier, subject to the membership terms. Review the one-year terms before enrolling.
            </p>
          </div>
          <Button href="/membership" variant="ghost" disableHover className="rounded-full bg-white">Compare Memberships</Button>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="napa-hydrafacial-visit">
        <div className="mx-auto max-w-[1040px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Visiting {napaHouseIdentity.placeName}</p>
          <h2 id="napa-hydrafacial-visit" className="mb-10 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
            Find us on 3rd Street.
          </h2>
          <dl className="grid gap-px border border-ink/12 bg-ink/12 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white p-6">
              <dt className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">Address</dt>
              <dd className="text-base leading-7 text-ink">
                {clinic.address}
                <br />
                {clinic.city}, {clinic.state} {clinic.zip}
              </dd>
            </div>
            <div className="bg-white p-6">
              <dt className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">Hours</dt>
              <dd className="text-base leading-7 text-ink">
                {clinic.hours.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))}
              </dd>
            </div>
            <div className="bg-white p-6">
              <dt className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">Parking</dt>
              <dd className="text-base leading-7 text-ink">{NAPA.parkingCopy}</dd>
            </div>
            <div className="bg-white p-6">
              <dt className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text">Phone</dt>
              <dd className="text-base leading-7 text-ink">
                <a href="tel:+17073582928" data-cta="phone" className="underline decoration-rose-light underline-offset-4">
                  {clinic.phone}
                </a>
              </dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-rose-text">
            <a href={clinic.mapUrl} className="underline decoration-rose-light underline-offset-4">Get directions →</a>
            <Link href="/locations/napa" className="underline decoration-rose-light underline-offset-4">Napa House clinic details →</Link>
            <Link href="/napa/facials" className="underline decoration-rose-light underline-offset-4">All facials in Napa →</Link>
            <Link href="/napa/microneedling" className="underline decoration-rose-light underline-offset-4">Microneedling in Napa →</Link>
          </div>
        </div>
      </section>

      <section className="bg-paper py-20 md:py-28" aria-labelledby="napa-hydrafacial-faq">
        <div className="mx-auto max-w-[900px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Questions, answered</p>
          <h2 id="napa-hydrafacial-faq" className="mb-8 text-3xl font-medium tracking-[-0.035em] text-rose-text md:text-5xl">
            Napa HydraFacial FAQ
          </h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <section className="bg-rose py-20 text-center text-white" aria-labelledby="napa-hydrafacial-next-step">
        <div className="mx-auto max-w-[740px] px-6">
          <h2 id="napa-hydrafacial-next-step" className="mb-4 text-3xl font-medium tracking-[-0.035em] md:text-5xl">
            Your HydraFacial, at Napa House.
          </h2>
          <p className="mb-8 text-lg font-light leading-relaxed text-white">
            Open the live Napa booking menu to compare Signature, Deluxe and Platinum, or call the team if you want help choosing a tier.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <BookTrigger intent={BOOKING_INTENT} data-cta="service-booking" className={`${CTA_CLASS} !border-white !bg-white !text-rose-text`}>
              Book a Napa HydraFacial
            </BookTrigger>
            <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="!border-white !bg-white !text-rose-text">
              Call Rella
            </Button>
          </div>
          <p className="mt-6 text-xs leading-6 text-white">
            Individual results and skin response vary. Tier, add-ons and suitability should be reviewed with the treating provider, especially after recent procedures or with active skin concerns.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-white">
            <Link href="/services/hydrafacial" className="underline underline-offset-4 hover:text-white">Full HydraFacial guide</Link>
            <Link href="/cancellation-policy" className="underline underline-offset-4 hover:text-white">Cancellation policy</Link>
            <Link href="/locations/napa" className="underline underline-offset-4 hover:text-white">Napa clinic details</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo("/napa/hydrafacial", defaultMetadata);
}
