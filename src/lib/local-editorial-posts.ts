import { MEMBER_TOUCH_UP } from "@/lib/napa-botox-facts";

export type EditorialSection = {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
};

export type EditorialFaq = {
  readonly question: string;
  readonly answer: string;
};

export type LocalEditorialPost = {
  readonly slug: string;
  readonly title: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly category: string;
  readonly publishedAt: string;
  readonly modifiedAt: string;
  readonly authorName: string;
  readonly readingTime: string;
  readonly coverImage: string;
  readonly ogImage: string;
  readonly coverAlt: string;
  readonly eyebrow: string;
  readonly dek: string;
  readonly answerFirst: string;
  readonly keyFacts: readonly string[];
  readonly priceRows: readonly {
    readonly item: string;
    readonly publicPrice: string;
    readonly whatItMeans: string;
  }[];
  readonly sections: readonly EditorialSection[];
  readonly faqs: readonly EditorialFaq[];
  readonly reviewedAgainst: string;
};

/**
 * Durable, build-time editorial content.
 *
 * Sanity remains the long-term CMS. These local posts guarantee that approved,
 * high-intent education does not disappear or 404 when Sanity is not configured
 * in a preview. A local slug is reserved and takes precedence over a CMS record
 * with the same slug until an intentional migration removes it from this file.
 */
export const LOCAL_EDITORIAL_POSTS: readonly LocalEditorialPost[] = [
  {
    slug: "microneedling-or-chemical-peel-napa",
    title: "Microneedling or a Chemical Peel in Napa? A Consultation Guide",
    seoTitle: "Microneedling vs Chemical Peels in Napa",
    seoDescription:
      "Comparing microneedling and chemical peels in Napa? Prepare questions about your skin goals, recovery, timing, and cost before choosing a treatment.",
    excerpt:
      "Compare the questions that matter before choosing microneedling or a chemical peel in Napa, from your skin goals to recovery, timing, and cost.",
    category: "Skin Care",
    publishedAt: "2026-12-18T12:29:00-08:00",
    modifiedAt: "2026-12-18T12:29:00-08:00",
    authorName: "Rella Aesthetics",
    readingTime: "4 minute read",
    coverImage: "/images/clinic/napa-treatment-room.jpg",
    ogImage: "/images/clinic/napa-treatment-room.jpg",
    coverAlt:
      "Treatment room with a reclining chair and aesthetic devices at Napa House",
    eyebrow: "Napa skin consultation guide",
    dek:
      "Questions to help you compare the actual treatment plans before choosing an appointment.",
    answerFirst:
      "Start with your skin goal, then discuss suitability, recovery, timing, and the full plan with your treating clinician.",
    keyFacts: [],
    priceRows: [],
    sections: [],
    faqs: [],
    reviewedAgainst:
      "General American Academy of Dermatology references checked December 18, 2026. No clinician review credit is asserted.",
  },
  {
    slug: "botox-cost-napa",
    title: "Botox in Napa: 2026 Pricing, Membership, and What to Expect",
    seoTitle: "Botox Cost in Napa: Prices & Membership",
    seoDescription:
      "Compare Rella Napa's Botox and Dysport pricing, membership savings and rewards. Learn what affects your treatment total and which questions to ask before booking.",
    excerpt:
      "A transparent guide to Rella Napa's Botox, Dysport, membership, and booking-deposit pricing—plus the questions that determine your actual treatment total.",
    category: "Injectables",
    publishedAt: "2026-08-03T12:00:00-07:00",
    modifiedAt: "2026-11-02T12:00:00-08:00",
    authorName: "Rella Aesthetics",
    readingTime: "7 minute read",
    coverImage: "/images/treatments/botox-dysport.webp",
    ogImage: "/images/og-botox-cost-napa.png",
    coverAlt: "A Rella Aesthetics team member holding Botox and Dysport vials",
    eyebrow: "Napa Botox pricing guide",
    dek:
      "The per-unit number matters, but it is not the whole quote. Here is the current Rella Napa pricing and the practical math to review before you book.",
    answerFirst:
      "Rella's current published Napa price is $18 per unit for Botox® and $6 per unit for Dysport. The 2026 Tox Membership is $30 per month with a one-year commitment; members pay $13 per unit for Botox and $4.33 per unit for Dysport. A $100 booking deposit is charged when a new-patient tox appointment is confirmed and is applied to the completed treatment.",
    keyFacts: [
      "Downtown Napa: 1541 3rd St, Napa, CA 94559",
      "Clinic hours: Wednesday–Saturday, 9am–5pm; Sunday–Tuesday: Closed",
      "New-patient tox visit: 30 minutes",
      "Consultation and treatment in one visit when clinically appropriate",
      "Allē rewards work with member Botox pricing; Aspire rewards work with member Dysport pricing",
      "Your provider reviews the proposed units and total before treatment",
    ],
    priceRows: [
      {
        item: "Botox®",
        publicPrice: "$18/unit",
        whatItMeans: "Standard, non-member treatment price",
      },
      {
        item: "Dysport",
        publicPrice: "$6/unit",
        whatItMeans: "Standard, non-member treatment price",
      },
      {
        item: "2026 Tox Membership",
        publicPrice: "$30/month",
        whatItMeans: "One-year membership commitment",
      },
      {
        item: "Member Botox®",
        publicPrice: "$13/unit",
        whatItMeans: "$5 less per unit than the standard price",
      },
      {
        item: "Member Dysport",
        publicPrice: "$4.33/unit",
        whatItMeans: "$1.67 less per unit than the standard price",
      },
      {
        item: "New-patient booking deposit",
        publicPrice: "$100",
        whatItMeans: "Charged at confirmation and applied to completed treatment",
      },
    ],
    sections: [
      {
        id: "per-unit-versus-total",
        heading: "Why the per-unit price is not your final total",
        paragraphs: [
          "Your provider reviews your goals, medical history and facial anatomy before recommending a treatment plan. They explain the proposed product, treatment areas, expected cost, risks and aftercare before you decide whether to proceed.",
          "That is why this guide does not publish a one-size-fits-all package total or promise a particular unit count. At Rella Napa, the provider maps the proposed plan and explains the expected treatment total before anything is treated.",
        ],
        bullets: [
          "Which areas you want evaluated",
          "How much movement you want to preserve",
          "Your facial anatomy and muscle activity",
          "Whether Botox® or Dysport is the better fit for the plan",
          "Whether this is a first visit, maintenance visit, or follow-up",
        ],
      },
      {
        id: "botox-versus-dysport",
        heading: "Botox vs. Dysport: do not compare the unit prices alone",
        paragraphs: [
          "Botox and Dysport units are not interchangeable. Compare the complete treatment plan and total cost rather than the price of one unit. Results and duration vary from person to person.",
          "The useful comparison is the complete proposed plan: product, unit count, treatment areas, and total. Your provider can explain why one product may be recommended and show the math before treatment.",
        ],
      },
      {
        id: "booking-deposit",
        heading: "How the $100 booking deposit works",
        paragraphs: [
          "A card is required to book the 30-minute new-patient tox visit. A $100 deposit is charged when the appointment is confirmed and is applied to the completed treatment. Card details are handled by the secure booking provider and are not stored on Rella's servers.",
          "Your provider still reviews the product, proposed unit count, and full treatment total with you before treatment. If you need to cancel or reschedule, review the current 48-hour cancellation policy.",
        ],
      },
      {
        id: "membership-math",
        heading: "The 2026 Tox Membership math",
        paragraphs: [
          "The membership is $30 per month with a one-year commitment, which is $360 in dues over twelve months. The current member price is $13 per Botox unit instead of $18, a difference of $5 per unit. On price difference alone, 72 Botox units across the year equals $360 in per-unit savings.",
          "For Dysport, the member price is $4.33 instead of $6, a difference of $1.67 per unit. On that price difference alone, 216 Dysport units across the year saves $360.72, just exceeding the $360 annual dues. This is transparent arithmetic, not a treatment recommendation: actual product choice, unit use, timing, and eligibility vary. Review the complete membership terms before enrolling.",
        ],
      },
      {
        id: "new-patient-visit",
        heading: "What happens at a new-patient tox visit",
        paragraphs: [
          "The Napa new-patient appointment is scheduled for 30 minutes. The visit starts with a consultation, a review of goals and relevant history, and an assessment of facial movement and anatomy. If treatment is appropriate and you want to proceed, the consultation and treatment can happen in the same appointment.",
          "Results and duration vary from person to person.",
          MEMBER_TOUCH_UP.answer,
        ],
      },
      {
        id: "compare-practices",
        heading: "Questions worth asking before you compare prices",
        paragraphs: [
          "A low unit price is not useful if the clinic will not explain the plan, total, follow-up, or who is treating you. A clear consultation should make the decision easier, not pressure you into a package.",
        ],
        bullets: [
          "Who will perform the assessment and treatment?",
          "Will I see the proposed unit count and total first?",
          "What is the current deposit and cancellation policy?",
          "What follow-up is included if the result needs reassessment?",
          "Can I use Allē for Botox® or Aspire for Dysport?",
          "What are the complete membership terms and commitment?",
        ],
      },
      {
        id: "visit-napa",
        heading: "Booking Botox in downtown Napa",
        paragraphs: [
          "Rella Aesthetics Napa is at 1541 3rd St, Napa, CA 94559. The clinic is open Wednesday through Saturday, 9am to 5pm, and closed Sunday through Tuesday. Online booking is available at any time, even when the clinic is closed.",
          "If you already know you want a new-patient tox visit, use the Napa-specific booking path. If you still have a pricing or membership question, call Rella at (707) 358-2928 before confirming.",
        ],
      },
    ],
    faqs: [
      { question: MEMBER_TOUCH_UP.question, answer: MEMBER_TOUCH_UP.answer },
      {
        question: "How much is Botox per unit in Napa?",
        answer:
          "Rella's current standard Napa price is $18 per unit for Botox®. Tox members pay $13 per unit under the 2026 membership terms.",
      },
      {
        question: "How much is Dysport per unit at Rella Napa?",
        answer:
          "The current standard price is $6 per Dysport unit. Tox members pay $4.33 per unit. Botox and Dysport units are measured differently, so compare the full proposed plan rather than the unit prices alone.",
      },
      {
        question: "How much will my Botox appointment cost in total?",
        answer:
          "The total depends on the product, areas, anatomy, goals, and proposed unit count. Your provider reviews the plan and expected total before treatment.",
      },
      {
        question: "Is the $100 deposit applied to my Botox or Dysport treatment?",
        answer:
          "Yes. It is charged when the new-patient appointment is confirmed in Rella's secure booking experience and is applied to the completed treatment. Your provider reviews the proposed unit count and remaining total before treatment.",
      },
      {
        question: "Is the Rella Tox Membership month-to-month?",
        answer:
          "The current 2026 Tox Membership is $30 per month with a one-year commitment. Review the complete terms before enrolling.",
      },
      {
        question: "Does Rella Napa accept Botox and Dysport rewards?",
        answer:
          "Yes. Allē rewards can be used with member Botox pricing, and Aspire rewards can be used with member Dysport pricing. Bring your account information to the visit so the team can help apply available rewards.",
      },
    ],
    reviewedAgainst:
      "Pricing, membership, rewards and visit details confirmed by Rella on November 2, 2026.",
  },
] as const;

export function getLocalEditorialPost(
  slug: string,
): LocalEditorialPost | undefined {
  return LOCAL_EDITORIAL_POSTS.find((post) => post.slug === slug);
}
