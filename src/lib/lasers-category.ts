// Staff edit the clinic rows, indications and recovery questions together.
// See docs/laser-consults/facts.md before changing availability or prices.
export const LASERS_DETAIL_HREF = "/services/laser-treatments";
export const LASER_PHONE = "tel:+17073582928";
export const LASER_CONSULT =
  "Your 30-minute Initial Laser Consult requires a $100 deposit at booking. It becomes account credit toward treatment. After you attend, the deposit is refundable if your provider finds treatment unsuitable or you decide not to proceed.";
export const LASER_CHANGES =
  "Rella may retain the deposit if you cancel or reschedule within 48 hours or miss your visit.";

export const LASERS_CONCERNS = [
  { id: "pigment", label: "Sun damage & brown spots" },
  { id: "redness", label: "Redness" },
  { id: "hair", label: "Unwanted hair" },
  { id: "texture", label: "Texture, fine lines & acne scars" },
] as const;
export const RECOVERY_CHOICES = [
  { id: "limited", label: "I have little time for recovery" },
  { id: "flexible", label: "I can plan for several days or more" },
  { id: "unsure", label: "I’m not sure yet" },
] as const;

export type Concern = (typeof LASERS_CONCERNS)[number]["id"];
export type Recovery = (typeof RECOVERY_CHOICES)[number]["id"];
type Tool = {
  id: string;
  name: string;
  job: string;
  recovery: string;
  concerns: readonly Concern[];
  needsRecoveryPlanning: boolean;
  href: string;
};
export const LASERS_TOOLS = [
  {
    id: "ipl",
    name: "IPL photofacial",
    job: "Pulsed light for brown spots, uneven tone or redness.",
    recovery: "Redness or darkening of spots can be visible for several days.",
    concerns: ["pigment", "redness"],
    needsRecoveryPlanning: false,
    href: LASERS_DETAIL_HREF,
  },
  {
    id: "lhr",
    name: "Laser hair removal",
    job: "Hair reduction on a selected area of the face or body.",
    recovery: "Redness and swelling are possible. Ask about spacing visits.",
    concerns: ["hair"],
    needsRecoveryPlanning: false,
    href: LASERS_DETAIL_HREF,
  },
  {
    id: "coolpeel",
    name: "CO2 CoolPeel",
    job: "Resurfacing for texture and fine lines.",
    recovery:
      "Allow for visible redness and roughness. Timing varies with settings.",
    concerns: ["texture"],
    needsRecoveryPlanning: true,
    href: "/services/co2-laser",
  },
  {
    id: "co2",
    name: "CO2 resurfacing",
    job: "Deeper resurfacing for texture or acne scars.",
    recovery:
      "Redness and peeling may last several days or longer. Ask about healing time.",
    concerns: ["texture"],
    needsRecoveryPlanning: true,
    href: "/services/co2-laser",
  },
  {
    id: "erbium",
    name: "Erbium resurfacing",
    job: "Resurfacing for fine lines, uneven texture or acne scars.",
    recovery:
      "Depth affects healing time. Plan around visible redness and peeling.",
    concerns: ["texture"],
    needsRecoveryPlanning: true,
    href: LASERS_DETAIL_HREF,
  },
] as const satisfies readonly Tool[];
type ToolId = (typeof LASERS_TOOLS)[number]["id"];

export const LASER_CLINICS = {
  napa: {
    name: "Napa",
    booking: "https://book.experiencerella.com/book/napa/laser-consult",
    tools: ["ipl", "lhr", "coolpeel", "co2"],
    fullFace: {},
  },
  vacaville: {
    name: "Vacaville",
    booking: "https://book.experiencerella.com/book/vacaville/laser-consult",
    tools: ["ipl", "lhr", "coolpeel", "co2", "erbium"],
    fullFace: { ipl: "$420", coolpeel: "$1,440" },
  },
} as const satisfies Record<
  "napa" | "vacaville",
  {
    name: string;
    booking: string;
    tools: readonly ToolId[];
    fullFace: Partial<Record<ToolId, string>>;
  }
>;
export type LaserClinic = keyof typeof LASER_CLINICS;
export const LASER_CITIES = Object.keys(LASER_CLINICS) as LaserClinic[];

export function clinicTools(clinic: LaserClinic) {
  const ids: readonly ToolId[] = LASER_CLINICS[clinic].tools;
  return LASERS_TOOLS.filter((tool) => ids.includes(tool.id));
}

export function discussionOptions(
  clinic: LaserClinic,
  concern: Concern,
  recovery: Recovery,
) {
  return clinicTools(clinic).filter(
    (tool: Tool) =>
      tool.concerns.includes(concern) &&
      (recovery !== "limited" || !tool.needsRecoveryPlanning),
  );
}

export const LASERS_DOWNTIME = {
  eyebrow: "Recovery",
  headline: "How much recovery time should I plan for?",
  body: "Your provider can explain what you might see the next day and how long healing may take. IPL can temporarily darken spots. Resurfacing may mean several days of redness or peeling, sometimes longer. Bring the dates of any travel or special events to your consult.",
} as const;

interface LasersFaqItem {
  question: string;
  answer: string;
}

export const LASERS_FAQ: readonly LasersFaqItem[] = [
  {
    question: "Which laser is right for me?",
    answer:
      "It depends on your skin tone, goals, and downtime tolerance. Every laser plan at Rella starts with a consultation so the team can match the concern to an appropriate treatment.",
  },
  {
    question: "Do I need a consultation before laser treatment?",
    answer:
      "Yes. Light- and laser-based care starts with a consultation so we can review your skin, history, and goals — and confirm whether a laser option is appropriate before anything is scheduled.",
  },
  {
    question: "How many sessions will I need?",
    answer:
      "It depends on the treatment being considered, the area, how your skin responds, and your goals. Some plans involve a short series; others are scoped visit by visit. Your provider explains the recommended plan without promising a fixed number of sessions or a particular result.",
  },
  {
    question: "What downtime should I expect?",
    answer:
      "Downtime varies by treatment and intensity. We provide written aftercare and realistic expectations before you book — including sun guidance when it matters for healing.",
  },
  {
    question: "Can laser treatments be done on all skin types?",
    answer:
      "Safety and suitability depend on the device, wavelength, settings, treatment goal, and your skin type. A consultation is required to identify the appropriate option.",
  },
] as const;
