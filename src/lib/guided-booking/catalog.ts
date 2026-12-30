import { bookingMenuSearch, type BookingCategory, type BookingIntent, type BookingLocation } from "@/lib/booking-routes";
import { NAPA_DIRECT_TREATMENTS } from "@/lib/napa-direct-treatment";
import { treatmentBookingNotes, treatmentDescription } from "./description";
import type {
  GuidedLocation,
  GuidedTreatment,
} from "./types";

export const GUIDED_LOCATIONS: readonly GuidedLocation[] = [
  {
    slug: "napa",
    displayName: "Rella Aesthetics Napa",
    streetShort: "1541 3rd St",
    addressLine: "1541 3rd St · Downtown Napa",
    phoneDisplay: "707.358.2928",
    phoneHref: "tel:+17073582928",
  },
  {
    slug: "vacaville",
    displayName: "Rella Aesthetics Vacaville",
    streetShort: "542 Main St",
    addressLine: "542 Main St · Vacaville",
    phoneDisplay: "707.358.2928",
    phoneHref: "tel:+17073582928",
  },
] as const;

export const ALLOWS_MULTI_TREATMENT = true;
export const MAX_GUIDED_TREATMENTS = 6;

const IMAGE_BY_SLUG: Record<string, { image: string; imageAlt: string }> = {
  botox: {
    image: "/images/treatments/botox-dysport.webp",
    imageAlt: "Botox and Dysport vials",
  },
  "tox-established": {
    image: "/images/treatments/botox-dysport.webp",
    imageAlt: "Botox and Dysport vials",
  },
  "dermal-fillers": {
    image: "/images/treatments/dermal-fillers.webp",
    imageAlt: "Injectable treatment near the lips",
  },
  hydrafacial: {
    image: "/images/treatments/hydrafacial.webp",
    imageAlt: "Facial treatment handpiece",
  },
  "hydrafacial-deluxe": {
    image: "/images/treatments/hydrafacial.webp",
    imageAlt: "Facial treatment handpiece",
  },
  "laser-consult": {
    image: "/images/treatments/laser-treatment.webp",
    imageAlt: "Device-based skin treatment",
  },
  "microneedling-consult": {
    image: "/images/treatments/microneedling-aftercare.webp",
    imageAlt: "Patient checking skin after treatment",
  },
  "universal-peel": {
    image: "/images/treatments/chemical-peel.webp",
    imageAlt: "In-clinic facial treatment",
  },
};

export function backendTreatments(locationSlug: BookingLocation, services: Array<{serviceSlug: string; displayName: string; category: string; description: string; durationCopy?: string; listPriceCents?: number; depositCents?: number; paymentRule?: string}>): GuidedTreatment[] {
  return services.map(s => ({
    key: `${locationSlug}/${s.serviceSlug}`, locationSlug, serviceSlug: s.serviceSlug,
    displayName: s.displayName, category: s.category, shortDescription: treatmentDescription(s.description, s.displayName),
    bookingNotes: treatmentBookingNotes(s.description),
    durationCopy: s.durationCopy, listPriceCents: s.listPriceCents, depositCents: s.depositCents,
    paymentRule: s.paymentRule === "NO_CARD" ? "no_card" : s.paymentRule === "CARD_ON_FILE_ZERO" ? "card_on_file" : s.paymentRule === "DEPOSIT_CENTS" ? "deposit" : "pending",
    isConsultation: /consult/i.test(s.displayName), onlineHandoff: true,
    ...IMAGE_BY_SLUG[s.serviceSlug],
  }));
}

export function getGuidedLocation(
  slug: BookingLocation | null | undefined,
): GuidedLocation | null {
  if (!slug) return null;
  return GUIDED_LOCATIONS.find((l) => l.slug === slug) ?? null;
}

export function resolveGuidedTreatment(
  locationSlug: BookingLocation,
  serviceSlug: string,
  catalog: readonly GuidedTreatment[] = [],
): GuidedTreatment | null {
  return catalog.find(t => t.key === `${locationSlug}/${serviceSlug}`) ?? null;
}

export function listTreatmentsForLocation(
  locationSlug: BookingLocation,
  catalog: readonly GuidedTreatment[] = [],
): GuidedTreatment[] {
  return catalog.filter((t) => t.locationSlug === locationSlug);
}

export function isConsultationSearch(search: string): boolean {
  return /^(consult|consults|consultation|consultations)$/i.test(search.trim());
}

// Maps labels describe visits, not packages. Match only the clinic's live
// category and (where applicable) the actual appointment name.
const SERVICE_SEARCHES = [
  { query: /^b[ -]?12(?: injections?)?$/, category: "Injectables", name: /^B-12 Injection$/i },
  { query: /^(?:botox|dysport) treatments?$/, category: "Injectables", name: /^Botox\/Dysport (?:- (?:new|established) client|AND Filler)$/i },
  { query: /^sculptra treatments?$/, category: "Injectables", name: /^Sculptra$/i },
  { query: /^chemical peels?$/, category: "Peels" },
  { query: /^iv therapy$/, category: "IV Hydration" },
  { query: /^body contouring$/, category: "Laser", name: /^BodySculp['’]? Contouring\s*1x treatment$/i },
  { query: /^(?:co[2₂] laser(?: treatments?)?|ipl photo ?facials?)$/, category: "Laser", name: /^Initial Laser Consult$/i },
  { query: /^(?:weight loss injections?|glp[ -]?1s?)$/, category: "Weight Loss", name: /^Weight Loss Phone Consultation$/i },
];

export function patientSearch(value: string) {
  const query = value.trim().toLowerCase().replace(/\s+/g, " ").replace(/[‐‑–]/g, "-");
  if (/^(?:labs?|lab draws?|lab ?work|lab tests?|blood ?work|blood draws?|blood tests?)$/.test(query)) return "lab";
  if (/^(?:lips?|lip[ -]?fillers?|dermal fillers?)$/.test(query)) return "lip-filler";
  if (/^(?:(?:christmas|holiday) )?(?:e[- ]?)?gift(?:[ -]?cards?| certificates?)?$|^(?:christmas|rellachristmas)$/.test(query)) return "gift";
  return SERVICE_SEARCHES.find(service => service.query.test(query)) ?? null;
}

// On broader searches keep returning clients' choices, but show the first visit first.
function firstVisitName(query: string) {
  if (query === "laser hair removal" || query === "ipl" || query === "co2") return "Initial Laser Consult";
  if (query === "microneedling") return "Initial Microneedling Consult";
  return null;
}

const NAPA_AESTHETIC_CONSULT_CATEGORIES = new Set(["Injectables", "Laser", "Microneedling", "Facials"]);

export function treatmentsByCategory(
  locationSlug: BookingLocation,
  search = "",
  catalog: readonly GuidedTreatment[] = [],
): { category: string; label: string; treatments: GuidedTreatment[] }[] {
  const q = search.trim().toLowerCase().replace(/\s+/g, " ");
  const intent = patientSearch(q);
  const firstVisit = firstVisitName(q);
  const consultationsOnly = locationSlug === "napa" && isConsultationSearch(q);
  const treatments = listTreatmentsForLocation(locationSlug, catalog).filter((t) => {
    if (!q) return true;
    if (intent === "gift") return false;
    if (intent === "lab") return /^lab draw$/i.test(t.displayName.trim());
    if (intent === "lip-filler") return t.serviceSlug === "dermal-fillers" || /^(lip|dermal) fillers?$/i.test(t.displayName.trim());
    if (intent) return t.category === intent.category && (!intent.name || intent.name.test(t.displayName.trim()));
    if (consultationsOnly) return t.isConsultation && !/\bafter\s+consult/i.test(t.displayName);
    return (
      t.displayName === firstVisit ||
      t.displayName.toLowerCase().includes(q) ||
      t.shortDescription.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  });

  if (q && !consultationsOnly) {
    const rank = (t: GuidedTreatment) => {
      if (t.displayName === firstVisit) return -1;
      return t.displayName.toLowerCase().includes(q) ? 0 : 1;
    };
    treatments.sort((a, b) => rank(a) - rank(b));
  }
  const categories = [...new Set(treatments.map(t => t.category))];
  if (consultationsOnly) {
    categories.sort((a, b) =>
      Number(NAPA_AESTHETIC_CONSULT_CATEGORIES.has(b)) - Number(NAPA_AESTHETIC_CONSULT_CATEGORIES.has(a)));
  }

  return categories.map((category) => ({
    category,
    label: category,
    treatments: treatments.filter((t) => t.category === category),
  })).filter((group) => group.treatments.length > 0);
}

/**
 * Map website CTA intent onto a catalog treatment when the mapping is known.
 * Unknown services fail closed (null) — never invent a booking target.
 */
export function mapIntentToTreatmentKey(input: BookingIntent & {
  treatments?: readonly GuidedTreatment[];
}): string | null {
  const location = input.location;
  if (!location || input.showConsultations) return null;

  if (input.napaDirectTreatment) {
    if (location !== "napa") return null;
    const { category, name } = NAPA_DIRECT_TREATMENTS[input.napaDirectTreatment];
    const matches = input.treatments?.filter(treatment =>
      treatment.locationSlug === "napa" && treatment.onlineHandoff &&
      treatment.category === category && treatment.displayName.trim().toLowerCase() === name.toLowerCase());
    return matches?.length === 1 ? matches[0].key : null;
  }

  const service = (input.service ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");

  if (bookingMenuSearch(service)) return null;

  if (service) {
    const aliases: Record<string, string> = {
      botox: "botox",
      tox: "botox",
      "new-patient-tox": "botox",
      "new-patient-botox": "botox",
      "napa-botox": "botox",
      filler: "dermal-fillers",
      "dermal-fillers": "dermal-fillers",
      peels: "universal-peel",
      peel: "universal-peel",
      "chemical-peels": "universal-peel",
      "universal-peel": "universal-peel",
      "skin-health-consult": "skin-health-consult",
      "laser-consult": "laser-consult",
      laser: "laser-consult",
      "laser-treatments": "laser-consult",
      microneedling: "microneedling-consult",
      "microneedling-consult": "microneedling-consult",
      hyperhidrosis: "hyperhidrosis-consult",
      "hyperhidrosis-consult": "hyperhidrosis-consult",
      "tox-established": "tox-established",
      "hydrafacial-deluxe": "hydrafacial-deluxe",
      facial: "skin-health-consult",
    };

    const mapped = aliases[service] ?? service;
    const treatment = resolveGuidedTreatment(location, mapped, input.treatments);
    return treatment?.key ?? null;
  }

  if (input.category) {
    const consultByCategory: Partial<Record<BookingCategory, string>> = {
      injectables: "botox",
      laser: "laser-consult",
      microneedling: "microneedling-consult",
      peels: "universal-peel",
    };
    const slug = consultByCategory[input.category];
    if (!slug) return null;
    return resolveGuidedTreatment(location, slug, input.treatments)?.key ?? null;
  }

  return null;
}

export function formatDeposit(cents: number | undefined): string | null {
  if (cents == null || !Number.isFinite(cents) || cents < 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatListPrice(cents: number | undefined): string | null {
  if (cents == null || !Number.isFinite(cents) || cents <= 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function paymentRuleLabel(treatment: GuidedTreatment): string {
  switch (treatment.paymentRule) {
    case "pending": return "Amount confirmed by Boulevard before payment";
    case "deposit": {
      const amount = formatDeposit(treatment.depositCents);
      if (amount) {
        return `${amount} booking deposit (charged when confirmed)`;
      }
      if (treatment.onlineHandoff) {
        return "Booking deposit required at confirmation";
      }
      return "Amount confirmed by Boulevard before payment";
    }
    case "card_on_file":
      return "Card on file required · $0 charged at booking";
    case "no_card":
      return "No card required for this consult";
    default: {
      const _exhaustive: never = treatment.paymentRule;
      return _exhaustive;
    }
  }
}
