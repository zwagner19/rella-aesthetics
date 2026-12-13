import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LASER_CLINICS, type LaserClinic } from "./lasers-category";

// The public edge currently owns /napa/laser/ and Next has a legacy redirect.
// Keep both unchanged. These are build-scoped routes, never a request override.
export const LASER_REVIEW =
  process.env.VERCEL_ENV === "preview" ||
  (!process.env.VERCEL_ENV && process.env.NODE_ENV === "development");

export function requireLaserReview() {
  if (!LASER_REVIEW) notFound();
}

export const NAPA_LASER_HREF = LASER_REVIEW
  ? "/preview/napa/laser"
  : "/napa/laser/";

export const laserPageCopy = {
  napa: {
    title: "Laser Hair Removal, CO2 & IPL in Napa",
    headline: "Laser treatments in Napa.",
    lead: "Planning hair removal or looking into sun spots? Bring your questions to Napa House on 3rd Street. Start with a consultation before choosing a treatment.",
    image: "/images/clinic/napa-reception.jpg",
    alt: "The reception area at Rella’s Napa House",
    options: "Hair removal, pulsed light and resurfacing at Napa House.",
    visit:
      "Tell us which area you have in mind and what your next few weeks look like. Your provider can explain how repeat visits might fit around travel and time outdoors.",
    parking: "Street and garage parking are available within one block.",
    questions: [
      {
        question: "How do I start laser hair removal in Napa?",
        answer:
          "Book your Initial Laser Consult at Napa House. We’ll review small, medium and large treatment areas, discuss your goals and explain how visits may be spaced.",
      },
      {
        question: "Can I plan around a trip to Napa?",
        answer:
          "Bring your travel dates. Recent tanning, upcoming time in the sun and recovery can affect timing. Your provider may suggest waiting.",
      },
      {
        question: "What will my treatment cost?",
        answer:
          "The deposit goes toward treatment. Your provider will explain the cost for your selected area and plan before you decide.",
      },
    ],
  },
  vacaville: {
    title: "Laser Treatments in Vacaville | IPL, CO2 & Erbium",
    headline: "Laser treatments in Vacaville.",
    lead: "For brown spots, redness, unwanted hair or changes in texture, start with a consultation on Main Street. Compare options and plan around your recovery.",
    image: "/images/service-laser.jpg",
    alt: "A provider performing a device-based facial treatment at Rella",
    options: "Compare IPL, hair removal and three resurfacing options.",
    visit:
      "Ask how IPL differs from resurfacing. If texture is your priority, your provider can explain how Erbium and CO2 options differ in depth, aftercare and healing.",
    parking:
      "Free parking is available on Main St and in the public lot behind the building.",
    questions: [
      {
        question: "Can I book IPL directly in Vacaville?",
        answer:
          "Start with the Initial Laser Consult. Bring questions about brown spots or redness and tell your provider about recent sun exposure before deciding on IPL.",
      },
      {
        question: "Is Erbium the same as CoolPeel?",
        answer:
          "They are different resurfacing options. CoolPeel uses CO2. Ask your provider to compare recovery and risks for your particular treatment area.",
      },
      {
        question: "Can I come in on Saturday?",
        answer:
          "The Main Street clinic is open Saturday mornings. Check the Vacaville calendar for available consultations.",
      },
    ],
  },
} as const;

export function laserMetadata(city: LaserClinic): Metadata {
  const copy = laserPageCopy[city];
  const canonical = city === "napa" ? "/napa/laser/" : "/vacaville/laser";
  const description = `Compare laser hair removal, IPL and resurfacing at Rella ${LASER_CLINICS[city].name}. See recovery considerations and book a 30-minute Initial Laser Consult.`;
  return {
    title: copy.title,
    description,
    alternates: { canonical: "https://experiencerella.com" + canonical },
    ...(city === "napa" ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: copy.title,
      description,
      type: "website",
      url: canonical,
      images: [{ url: copy.image, alt: copy.alt }],
    },
  };
}
