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
import {
  VACAVILLE_IV_ADD_ONS,
  VACAVILLE_IV_DRIPS,
  VACAVILLE_IV_INJECTIONS,
  type IvMenuItem,
} from "@/lib/vacaville-iv-facts";
import { additionalTeamMembers, leadershipMember, teamRoleGroups } from "@/content/team";
import { localBusinessSchema } from "@/lib/schemas";

const CANONICAL = "https://experiencerella.com/vacaville/iv-therapy";
const LOCATION_ID = "https://experiencerella.com/locations/vacaville#location";
// Same booking path as /services/iv-hydration: the clinic-pinned live menu,
// with no category or appointment preselected and no deposit on record.
const BOOKING_INTENT = { location: "vacaville", service: "iv-hydration" } as const;
const BOOKING_HREF = resolveBookingHref(BOOKING_INTENT);
const clinic = locations.vacaville;

type RosterSource = {
  readonly name: string;
  readonly role: string;
  readonly primaryLocation: string;
  readonly alsoServes: string | null;
};

const roster: readonly RosterSource[] = [
  ...teamRoleGroups.flatMap((group) => group.members as readonly RosterSource[]),
  ...(additionalTeamMembers as readonly RosterSource[]),
];

function rosterMember(name: string): RosterSource {
  const member = roster.find((entry) => entry.name === name);
  if (!member) throw new Error(`Missing approved team member: ${name}`);
  return member;
}

/** IV clinicians, taken from the approved /team roster so names and roles never drift. */
const warda = rosterMember("Warda Harchaoui");
const anna = rosterMember("Anna Johnson");

const ivClinicians = [
  {
    name: warda.name,
    role: warda.role,
    note: "A physician assistant based at Rella Vacaville whose wellness work includes IV therapy and vitamin injections.",
  },
  {
    name: anna.name,
    role: anna.role,
    note: "Rella's lead nurse, based at Rella Vacaville.",
  },
  {
    name: "Registered nurses",
    role: "Rella RN team",
    note: "Rella's registered nurses also place IVs in Vacaville, including nurses based in Napa who work Main Street shifts on some days.",
  },
] as const;

const ownerName = `${leadershipMember.name.replace("Dr. ", "")}, ${leadershipMember.credentials}`;

function menuSentence(items: readonly IvMenuItem[]) {
  return items.map((item) => `${item.name} ${item.price}`).join(", ");
}

const defaultMetadata: Metadata = {
  title: "IV Therapy in Vacaville, CA | Drip Menu & Pricing",
  description:
    "See Rella Vacaville's IV drip and vitamin injection menu with prices, who places your IV, and visit details for 542 Main St. A health screening comes first.",
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: "IV Therapy in Vacaville, CA | Rella Aesthetics",
    description:
      "The Vacaville IV drip and injection menu with prices, health screening first, at Rella Aesthetics on Main Street.",
    url: CANONICAL,
    type: "website",
    images: [
      {
        url: "/images/treatments/iv-hydration.webp",
        alt: "A Rella-branded IV bag prepared in the clinic",
      },
    ],
  },
};

const faqs = [
  {
    question: "What is on the IV drip menu at Rella Vacaville, and what does it cost?",
    answer: `The Vacaville drip menu is ${menuSentence(VACAVILLE_IV_DRIPS)}. A ${VACAVILLE_IV_ADD_ONS[0].name} add-on is ${VACAVILLE_IV_ADD_ONS[0].price}. Your clinician confirms the drip and the total with you before anything starts.`,
  },
  {
    question: "Do I need a health screening before an IV drip?",
    answer:
      "Yes. A health screening happens before any drip, covering your health history, medications, allergies and how you are feeling that day. Not everyone is a candidate, and if IV therapy is not a good fit for you, your clinician will tell you.",
  },
  {
    question: "Do the drip names describe what a drip will do?",
    answer:
      "No. Names like Hangover Cure or Immunity Blend are Rella's menu names, not promises of a result. Experiences vary from person to person, and your clinician will talk through what is in a drip and whether it is appropriate for you.",
  },
  {
    question: "Who places IVs at Rella Vacaville?",
    answer: `IVs in Vacaville are placed by ${warda.name}, ${warda.role}, and Rella's registered nurses, including ${anna.name}, ${anna.role}, who is based in Vacaville. Rella is physician-owned by ${ownerName}, and IV care is provided under physician oversight.`,
  },
  {
    question: "Can I get a vitamin injection instead of a full drip?",
    answer: `Yes. The Vacaville injection menu is ${menuSentence(VACAVILLE_IV_INJECTIONS)}. Injections also start with a health screening.`,
  },
  {
    question: "How do I book IV therapy in Vacaville?",
    answer:
      "The booking button opens Rella Vacaville's live booking menu, where you choose the service and time that work for you. You can also call 707.358.2928 if you would like help choosing.",
  },
  {
    question: "Where is Rella Vacaville, and where do I park?",
    answer:
      "Rella Aesthetics is at 542 Main St in downtown Vacaville, CA 95688. The clinic is open Tuesday through Friday, 9am–5pm, and Saturday, 9am–1pm; it is closed Sunday and Monday. Free street parking is available on Main St, and there is a free public lot behind the building.",
  },
] as const;

function offer(item: IvMenuItem, category: string) {
  return {
    "@type": "Offer",
    name: item.name,
    category,
    price: item.price.replace("$", ""),
    priceCurrency: "USD",
  };
}

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${CANONICAL}#service`,
  name: "IV therapy in Vacaville",
  serviceType: "IV therapy and vitamin injections",
  description: defaultMetadata.description,
  url: CANONICAL,
  image: "https://experiencerella.com/images/treatments/iv-hydration.webp",
  provider: {
    "@type": ["MedicalBusiness", "DaySpa"],
    "@id": LOCATION_ID,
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
    serviceLocation: { "@id": LOCATION_ID },
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Rella Vacaville IV menu",
    itemListElement: [
      ...VACAVILLE_IV_DRIPS.map((item) => offer(item, "IV drip")),
      ...VACAVILLE_IV_ADD_ONS.map((item) => offer(item, "IV add-on")),
      ...VACAVILLE_IV_INJECTIONS.map((item) => offer(item, "Injection")),
    ],
  },
};

const linkClass =
  "text-sm font-semibold text-rose-text underline decoration-rose-light underline-offset-4 hover:text-rose-text";

export default function VacavilleIvTherapyPage() {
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
              IV Therapy · Downtown Vacaville
            </p>
            <h1 className="mb-6 text-[clamp(2.75rem,6vw,4.9rem)] font-medium leading-[0.98] tracking-[-0.06em] text-rose-text">
              IV therapy on Main Street, Vacaville.
            </h1>
            <p className="mb-8 max-w-[650px] text-lg font-light leading-relaxed text-silver-dark md:text-xl">
              The full Vacaville drip and injection menu with prices, who places your IV, and how a visit at 542 Main St works. A health screening always comes first.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button disableHover bookingIntent={BOOKING_INTENT} data-cta="service-booking" className="rounded-full">
                Book IV Therapy in Vacaville
              </Button>
              <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost" className="rounded-full bg-white/75">
                Call 707.358.2928
              </Button>
            </div>
            <p className="mt-5 text-xs leading-6 text-ink/70">
              Opens Rella Vacaville&apos;s live booking menu. No service or appointment is selected for you.
            </p>
          </div>

          <div className="relative aspect-square self-center overflow-hidden bg-rose-blush sm:aspect-[4/3]">
            <Image
              src="/images/treatments/iv-hydration.webp"
              alt="A Rella-branded IV bag prepared in the clinic"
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
        ariaLabel="Rella Vacaville IV visit facts"
        items={["Health screening first", "Prices listed up front", "Physician oversight", "Free parking on Main St"]}
      />

      <section className="py-20 md:py-28" aria-labelledby="vacaville-iv-menu">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[760px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Drip menu</p>
            <h2 id="vacaville-iv-menu" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              The Vacaville drip menu.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              These are Rella&apos;s menu names, not promises of a result. Your clinician reviews your health history and goals, then confirms which drip, if any, is appropriate and what the total will be before anything starts.
            </p>
          </div>

          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="list">
            {VACAVILLE_IV_DRIPS.map((drip) => (
              <li key={drip.name} className="flex items-baseline justify-between gap-4 border border-ink/12 bg-white p-7">
                <h3 className="text-xl font-medium tracking-[-0.02em] text-ink">{drip.name}</h3>
                <p className="shrink-0 text-2xl font-medium tracking-[-0.03em] text-rose-text">{drip.price}</p>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-col gap-2 border border-dashed border-ink/20 bg-paper p-6 sm:flex-row sm:items-baseline sm:justify-between">
            {VACAVILLE_IV_ADD_ONS.map((addOn) => (
              <p key={addOn.name} className="text-base text-ink">
                <span className="mr-3 text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-silver-dark">Add-on</span>
                <span>{addOn.name}</span>
                <span className="ml-3 font-semibold text-rose-text">{addOn.price}</span>
              </p>
            ))}
            <p className="text-sm text-ink/70">Added to a drip only when your clinician considers it appropriate.</p>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 border-l-4 border-rose bg-rose-blush p-7 md:flex-row md:items-center md:p-9">
            <p className="max-w-[700px] text-sm leading-7 text-silver-dark">
              A health screening happens before any drip. Not everyone is a candidate: some health conditions, medications or symptoms mean IV therapy isn&apos;t the right choice, and your clinician will tell you if that applies.
            </p>
            <Link href="/services/iv-hydration" className={`shrink-0 ${linkClass}`}>
              Read the general IV guide →
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-paper py-20 md:py-24" aria-labelledby="vacaville-iv-injections">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-6 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Quick injections</p>
            <h2 id="vacaville-iv-injections" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-4xl">
              Short on time? Ask about an injection.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Vitamin and NAD+ injections are a shorter visit than a drip. They start with the same health screening.
            </p>
          </div>
          <ul className="grid border-t border-ink/12 sm:grid-cols-2 sm:gap-x-10" role="list">
            {VACAVILLE_IV_INJECTIONS.map((injection) => (
              <li key={injection.name} className="flex items-baseline justify-between gap-4 border-b border-ink/12 py-4">
                <span className="text-base text-ink">{injection.name}</span>
                <span className="font-semibold text-rose-text">{injection.price}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-rose py-20 text-white md:py-28" aria-labelledby="vacaville-iv-visit">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-6 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-white">Your visit</p>
            <h2 id="vacaville-iv-visit" className="mb-5 text-3xl font-medium tracking-[-0.04em] md:text-5xl">
              Screening first. Drip second.
            </h2>
            <p className="text-lg font-light leading-relaxed text-white">
              Visit length depends on your screening and the drip you choose. Tell the team if you need to be back on the road by a certain time.
            </p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {[
              "Park free on Main St or in the public lot behind the building, then check in at 542 Main St.",
              "Your clinician reviews your health history, medications, allergies and how you're feeling today.",
              "If a drip is appropriate, a small IV catheter is placed and you're monitored throughout the infusion.",
              "Before you leave, you get aftercare guidance and a chance to ask questions.",
            ].map((step, index) => (
              <li key={step} className="border border-white/15 bg-white/[0.04] p-6">
                <span className="mb-7 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-rose-text">{index + 1}</span>
                <p className="text-sm leading-7 text-white">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="vacaville-iv-providers">
        <div className="mx-auto max-w-[1120px] px-6 md:px-8">
          <div className="mb-12 max-w-[760px]">
            <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Who places your IV</p>
            <h2 id="vacaville-iv-providers" className="mb-5 text-3xl font-medium tracking-[-0.04em] text-rose-text md:text-5xl">
              A PA and registered nurses on Main Street.
            </h2>
            <p className="text-lg font-light leading-relaxed text-ink/70">
              Rella is physician-owned by {ownerName}, and IV care is provided under physician oversight.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {ivClinicians.map((clinician) => (
              <article key={clinician.name} className="border border-ink/12 bg-white p-7">
                <h3 className="mb-1 text-2xl font-medium tracking-[-0.03em] text-ink">{clinician.name}</h3>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-rose-text">{clinician.role}</p>
                <p className="text-sm leading-7 text-ink/70">{clinician.note}</p>
                <ProviderInstagram name={clinician.name} />
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            <Link href="/team" className={linkClass}>
              Meet the full Rella team →
            </Link>
            <Link href="/locations/vacaville" className={linkClass}>
              Rella Vacaville clinic details →
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-rose-blush py-20 md:py-24" aria-labelledby="visit-rella-vacaville-iv">
        <div className="mx-auto grid max-w-[1000px] gap-8 px-6 md:grid-cols-[1fr_auto] md:items-center md:px-8">
          <div>
            <p className="mb-3 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Visit Rella Vacaville</p>
            <h2 id="visit-rella-vacaville-iv" className="mb-3 text-3xl font-medium tracking-[-0.035em] text-rose-text">
              542 Main St · Vacaville, CA 95688
            </h2>
            <p className="text-ink/70">Tuesday–Friday: 9am–5pm · Saturday: 9am–1pm · Sunday–Monday: Closed</p>
            <p className="mt-2 text-ink/70">Free street parking on Main St and a free public lot behind the building.</p>
          </div>
          <div className="flex flex-col gap-3">
            <Button bookingIntent={BOOKING_INTENT} data-cta="service-booking" disableHover className="rounded-full">Book IV Therapy</Button>
            <Button href={clinic.mapUrl} variant="ghost" disableHover className="rounded-full bg-white">Get Directions</Button>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28" aria-labelledby="vacaville-iv-faq">
        <div className="mx-auto max-w-[900px] px-6 md:px-8">
          <p className="mb-4 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">Questions, answered</p>
          <h2 id="vacaville-iv-faq" className="mb-8 text-3xl font-medium tracking-[-0.035em] text-rose-text md:text-5xl">
            Vacaville IV therapy FAQ
          </h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <section className="bg-rose py-20 text-center text-white" aria-labelledby="vacaville-iv-next-step">
        <div className="mx-auto max-w-[720px] px-6">
          <h2 id="vacaville-iv-next-step" className="mb-4 text-3xl font-medium tracking-[-0.035em] md:text-5xl">
            Planning an IV visit in Vacaville?
          </h2>
          <p className="mb-8 text-lg font-light leading-relaxed text-white">
            Open the live Vacaville booking menu, or call Rella if you&apos;d like help choosing between a drip and an injection.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button disableHover bookingIntent={BOOKING_INTENT} data-cta="service-booking" className="rounded-full bg-white !text-rose-text">
              Book IV Therapy in Vacaville
            </Button>
            <Button disableHover href="tel:+17073582928" data-cta="phone" variant="ghost">
              Call Rella
            </Button>
          </div>
          <p className="mt-6 text-xs leading-6 text-white">
            Individual experiences vary. IV therapy and injections require a health screening, and not everyone is a candidate.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-white">
            <Link href="/services/iv-hydration" className="underline underline-offset-4 hover:text-white">General IV guide</Link>
            <Link href="/locations/vacaville" className="underline underline-offset-4 hover:text-white">Vacaville clinic details</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo("/vacaville/iv-therapy", defaultMetadata);
}
