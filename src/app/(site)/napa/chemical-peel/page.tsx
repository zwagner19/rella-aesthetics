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
import type { NapaDirectTreatment } from "@/lib/napa-direct-treatment";
import { localBusinessSchema } from "@/lib/schemas";

const CANONICAL = "https://experiencerella.com/napa/chemical-peel";
// Opens the in-site booking menu, which reads Napa's live Boulevard menu.
// Napa's Peels category lists MicroPeel Sensitive, MicroPeel Plus 30 and
// Universal Peel (see NAPA_DIRECT_TREATMENTS). The broad CTA carries only the
// clinic, so it opens the full Napa menu instead of preselecting one peel (a
// "chemical-peels" service intent maps to Universal Peel). Each peel card
// opens its exact live treatment or fails closed.
const BOOKING_INTENT = { location: "napa" } as const;
const CTA_CLASS =
  "inline-flex items-center justify-center rounded-full border-[1.5px] border-rose bg-rose px-10 py-[18px] text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white transition-colors duration-150";
const clinic = locations.napa;
const { receptionInterior } = napaHouseVisuals;

const defaultMetadata: Metadata = {
  title: "Chemical Peels in Napa, CA | MicroPeel & Universal Peel",
  description:
    "MicroPeel Sensitive, MicroPeel Plus 30 and Universal Peel at Rella's Napa House in downtown Napa, with licensed esthetician Natalie Molina.",
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: "Chemical Peels at Napa House | Rella Aesthetics",
    description:
      "Three peel options at Rella's Napa House on 3rd Street, chosen with a licensed esthetician around your skin and your calendar.",
    url: CANONICAL,
    type: "website",
    images: [
      {
        url: "/images/service-peels.jpg",
        alt: "Chemical peel treatment at Rella Aesthetics Napa House",
      },
    ],
  },
};

const napaPeels: ReadonlyArray<{
  name: string;
  treatment: NapaDirectTreatment;
  body: string;
}> = [
  {
    name: "MicroPeel Sensitive",
    treatment: "micropeel-sensitive",
    body: "Napa House sets aside 60 minutes for this visit. Tell Natalie about any reactivity, redness or products that have irritated your skin, so she can say whether this is the right place to start.",
  },
  {
    name: "MicroPeel Plus 30",
    treatment: "micropeel-plus-30",
    body: "This Napa appointment lasts 60 minutes. Ask how it differs from MicroPeel Sensitive for your skin, what the visit involves, and what recovery to expect before you choose it.",
  },
  {
    name: "Universal Peel",
    treatment: "universal-peel",
    body: "Napa House lists a 45-minute visit. Review the formulation, whether it suits your skin and goals, and the expected recovery with Natalie before you confirm.",
  },
];

const downtime = [
  "Downtime depends on the peel you choose and on how your skin responds. There is no single answer that fits all three options.",
  "Temporary redness, tightness, sensitivity, flaking or peeling can occur after a peel. How long it lasts varies from person to person.",
  "If you have a wedding, a harvest-season event or a trip on the calendar, share the date when you book so the timing can be planned around it.",
] as const;

const prep = [
  {
    title: "Bring your routine",
    body: "List the cleansers, serums and treatments you use, especially retinoids and exfoliating acids. Some may need a pause before or after a peel.",
  },
  {
    title: "Share your history",
    body: "Mention medications, skin sensitivities, recent facials, lasers, microneedling or injectables, and how your skin has reacted to past treatments.",
  },
  {
    title: "Mind recent sun",
    body: "Recent tanning or long days outdoors can change whether a peel makes sense right now. Tell Natalie about recent and planned sun exposure.",
  },
] as const;

const aftercare = [
  "Follow the written aftercare you are given for the exact peel you had. It is specific to that product and your skin.",
  "Protect treated skin from the sun and ask when sunscreen, makeup and your regular products can go back on.",
  "Let flaking or peeling skin come off on its own rather than picking or scrubbing it.",
  "Hold off on retinoids, exfoliating acids and other active products until you are told it is time to restart them.",
  "Call Napa House if anything feels unexpected, gets worse, or does not match your aftercare instructions.",
] as const;

const faqs = [
  {
    question: "Which chemical peels does Rella offer in Napa?",
    answer:
      "Napa House offers MicroPeel Sensitive, MicroPeel Plus 30 and Universal Peel. They are performed by Natalie Molina, Rella's licensed esthetician, who can help you choose between them based on your skin, concerns, recent treatments and expected recovery.",
  },
  {
    question: "How do I know which Napa peel is right for me?",
    answer:
      "Ask Natalie how the three peels differ for your skin, what each visit involves and how much recovery time to allow. Tell her about your skin sensitivities, current products, recent treatments and sun exposure. You can call 707.358.2928 before choosing a peel.",
  },
  {
    question: "How much does a chemical peel cost at Rella Napa?",
    answer:
      "Find your treatment by name under Peels in the Napa menu or call 707.358.2928 for the current price. Ask what one visit includes. If you’re considering a series, ask for the number of visits and total cost.",
  },
  {
    question: "How much downtime should I plan for after a peel?",
    answer:
      "It varies by peel and by person. Temporary redness, sensitivity, flaking or peeling can occur. Ask about the expected recovery for the specific peel before scheduling it close to an event or trip.",
  },
  {
    question: "Can I wear makeup or use my regular skin care afterward?",
    answer:
      "Follow the aftercare for the exact peel and your skin's response. Ask when makeup, retinoids, exfoliating acids and other active products can be resumed.",
  },
  {
    question: "Where is Rella's Napa chemical peel clinic?",
    answer:
      "Rella Aesthetics Napa House is at 1541 3rd St in downtown Napa, CA 94559. The clinic is open Wednesday through Saturday, 9am–5pm, and closed Sunday through Tuesday. Street and garage parking are within one block.",
  },
] as const;

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${CANONICAL}#service`,
  name: "Chemical Peels in Napa",
  serviceType: "Chemical peel treatment",
  description: defaultMetadata.description,
  url: CANONICAL,
  image: "https://experiencerella.com/images/service-peels.jpg",
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Napa House chemical peels",
    itemListElement: napaPeels.map((peel) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: peel.name },
    })),
  },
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

export default function NapaChemicalPeelPage() {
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
              Skin treatment · {napaHouseIdentity.placeName}
            </p>
            <h1 className="mb-6 text-[clamp(2.75rem,6vw,4.9rem)] font-medium leading-[0.98] tracking-[-0.06em] text-rose-text">
              Chemical Peels in Downtown Napa
            </h1>
            <p className="mb-8 max-w-[650px] text-lg font-light leading-relaxed text-silver-dark md:text-xl">
              Three peels, one esthetician, and a plan that fits your skin and your calendar. At Napa House, <Link href="/team#team-location-napa" className="underline decoration-rose-light underline-offset-4">Natalie Molina</Link>, our licensed esthetician, offers MicroPeel Sensitive, MicroPeel Plus 30 and Universal Peel.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <BookTrigger intent={BOOKING_INTENT} data-cta="service-booking" className={`${CTA_CLASS} whitespace-nowrap`}>
                Book a Napa Peel
              </BookTrigger>
              <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="whitespace-nowrap rounded-full bg-white/75">
                Call 707.358.2928
              </Button>
            </div>
            <p className="mt-5 text-xs leading-6 text-ink/70">
              Opens Rella Napa&apos;s live booking menu, where all three peels are listed under Peels. You choose the peel, professional and appointment.
            </p>
          </div>

          <div className="relative aspect-square self-center overflow-hidden bg-rose-blush sm:aspect-[4/3]">
            <Image
              src="/images/service-peels.jpg"
              alt="A provider applying a facial peel treatment with a brush"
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
        ariaLabel="Rella Napa chemical peel visit facts"
        items={["MicroPeel & Universal Peel", "Licensed esthetician", "Recovery planned first", "Downtown Napa"]}
      />

      <section className="py-20 md:py-28" aria-labelledby="napa-peel-options">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[790px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">
              The Napa House peel menu
            </p>
            <h2 id="napa-peel-options" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              Three peels to choose from.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Each peel has its own listing. Unsure which to choose? Call us first. Tell us what you’d like to address and whether you have an event or trip coming up.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {napaPeels.map((peel, index) => (
              <article key={peel.name} className="flex flex-col border border-ink/12 bg-white p-7 md:p-8">
                <div className="mb-7 flex items-center justify-between gap-4">
                  <span className="text-xs font-bold tracking-[0.18em] text-rose-text">0{index + 1}</span>
                  <span className="h-px flex-1 bg-rose-light/70" aria-hidden="true" />
                </div>
                <h3 className="mb-3 text-2xl font-medium tracking-[-0.025em] text-rose-text">{peel.name}</h3>
                <p className="mb-6 flex-1 text-sm leading-7 text-ink/70">{peel.body}</p>
                <BookTrigger
                  intent={{ location: "napa", napaDirectTreatment: peel.treatment }}
                  data-cta="service-booking"
                  data-location="napa"
                  className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-rose-text underline decoration-rose-light underline-offset-4"
                >
                  Book {peel.name}
                </BookTrigger>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-rose py-20 text-white md:py-28" aria-labelledby="napa-peel-downtime">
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
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white">Downtime</p>
            <h2 id="napa-peel-downtime" className="mb-5 text-3xl font-medium tracking-[-0.04em] md:text-5xl">
              Plan your peel around your plans.
            </h2>
            <p className="mb-8 text-lg font-light leading-relaxed text-white">
              Peels are not suitable for everyone, and no cosmetic result is guaranteed. What you can plan for is timing.
            </p>
            <ul className="divide-y divide-white/20 border-y border-white/20">
              {downtime.map((item) => (
                <li key={item} className="py-5 text-base leading-7 text-white">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="napa-peel-prep">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[790px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Before your visit</p>
            <h2 id="napa-peel-prep" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              How to prepare.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              A few details make the conversation at Napa House faster and the peel choice clearer.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {prep.map((item, index) => (
              <article key={item.title} className="border border-ink/12 bg-white p-6">
                <span className="mb-6 inline-flex h-9 w-9 items-center justify-center rounded-full bg-rose text-xs font-bold text-white">{index + 1}</span>
                <h3 className="mb-3 text-xl font-medium text-rose-text">{item.title}</h3>
                <p className="text-sm leading-7 text-ink/70">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-rose-blush py-20 md:py-28" aria-labelledby="napa-peel-aftercare">
        <div className="mx-auto grid max-w-[1040px] gap-10 px-6 md:px-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Aftercare</p>
            <h2 id="napa-peel-aftercare" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              The days after matter, too.
            </h2>
            <p className="text-lg font-light leading-relaxed text-silver-dark">
              You leave with aftercare for the exact peel you had. These are the basics it usually covers.
            </p>
          </div>
          <ul className="divide-y divide-ink/12 border-y border-ink/12">
            {aftercare.map((item) => (
              <li key={item} className="py-5 text-base leading-7 text-ink/80">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="napa-peel-visit">
        <div className="mx-auto max-w-[1040px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Visiting {napaHouseIdentity.placeName}</p>
          <h2 id="napa-peel-visit" className="mb-10 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
            On 3rd Street in downtown Napa.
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
            <Link href="/napa/facials" className="underline decoration-rose-light underline-offset-4">Facials in Napa →</Link>
            <Link href="/blog/microneedling-or-chemical-peel-napa" className="underline decoration-rose-light underline-offset-4">Compare microneedling and chemical peels →</Link>
            <Link href="/napa/microneedling" className="underline decoration-rose-light underline-offset-4">Microneedling in Napa →</Link>
          </div>
        </div>
      </section>

      <section className="bg-paper py-20 md:py-28" aria-labelledby="napa-peel-faq">
        <div className="mx-auto max-w-[900px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Questions, answered</p>
          <h2 id="napa-peel-faq" className="mb-8 text-3xl font-medium tracking-[-0.035em] text-rose-text md:text-5xl">
            Napa chemical peel FAQ
          </h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <section className="bg-rose py-20 text-center text-white" aria-labelledby="napa-peel-next-step">
        <div className="mx-auto max-w-[740px] px-6">
          <h2 id="napa-peel-next-step" className="mb-4 text-3xl font-medium tracking-[-0.035em] md:text-5xl">
            Book your peel at Napa House.
          </h2>
          <p className="mb-8 text-lg font-light leading-relaxed text-white">
            Open the live Napa menu to see current peel options, times and totals, or call the team if you would like help choosing first.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <BookTrigger intent={BOOKING_INTENT} data-cta="service-booking" className={`${CTA_CLASS} !border-white !bg-white !text-rose-text`}>
              Book a Napa Peel
            </BookTrigger>
            <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="!border-white !bg-white !text-rose-text">
              Call Rella
            </Button>
          </div>
          <p className="mt-6 text-xs leading-6 text-white">
            Individual response and recovery vary. Suitability, peel choice, preparation and aftercare are reviewed for each person.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-white">
            <Link href="/services/chemical-peels" className="underline underline-offset-4 hover:text-white">Full chemical peel guide</Link>
            <Link href="/cancellation-policy" className="underline underline-offset-4 hover:text-white">Cancellation policy</Link>
            <Link href="/locations/napa" className="underline underline-offset-4 hover:text-white">Napa clinic details</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo("/napa/chemical-peel", defaultMetadata);
}
