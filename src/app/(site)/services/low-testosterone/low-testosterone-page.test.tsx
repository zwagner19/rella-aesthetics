import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { additionalTeamMembers, teamRoleGroups } from "@/content/team";
import { resolveBookingHref } from "@/lib/booking-routes";
import { HORMONE_LABS_LINE } from "@/lib/hormone-labs";
import { HORMONE_CONSULT_DEPOSIT } from "@/lib/low-testosterone-facts";
import { SELF_CHECK_PRIVACY_LINE } from "@/components/blocks/HormoneSelfCheck";
import catalog from "@/lib/website-seo-catalog.json";
import sitemapConfig from "../../../../../next-sitemap.config.js";
import HormonePeptideTherapyPage from "../hormone-peptide-therapy/page";
import LowTestosteronePage, { generateMetadata } from "./page";

const html = renderToStaticMarkup(<LowTestosteronePage />);
const source = readFileSync("src/app/(site)/services/low-testosterone/page.tsx", "utf8");
const PATH = "/services/low-testosterone";
const CANONICAL = `https://experiencerella.com${PATH}`;
const NAPA_ID = "https://experiencerella.com/locations/napa#location";
const VACAVILLE_ID = "https://experiencerella.com/locations/vacaville#location";

type JsonLd = Record<string, unknown> & { "@type": string | string[] };

const jsonLd: JsonLd[] = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
  (match) => JSON.parse(match[1]) as JsonLd,
);

function schemasOfType(type: string) {
  return jsonLd.filter((entry) => [entry["@type"]].flat().includes(type));
}

function decode(text: string) {
  return text.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
}

/** Visible page text with tags and JSON-LD removed. */
const visibleText = decode(
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " "),
).replace(/[\u2018\u2019]/g, "'");

describe("Low T page: owner facts", () => {
  it("names Warda as the visit provider from the roster and Dr. Wagner as the prescriber", () => {
    const roster = [
      ...teamRoleGroups.flatMap((group) => group.members as readonly { name: string; role: string }[]),
      ...(additionalTeamMembers as readonly { name: string; role: string }[]),
    ];
    const warda = roster.find((entry) => entry.name === "Warda Harchaoui");
    expect(warda?.role).toBe("PA-C");
    expect(source).toContain("rosterMember(LOW_T_VISIT_PROVIDER)");
    expect(visibleText).toContain("Your face-to-face visit is with Warda Harchaoui, PA-C");
    expect(visibleText).toContain("under the direction of Zachary Wagner, DO");
    expect(visibleText).toContain("the prescription ultimately comes from Dr. Wagner");
    expect(visibleText).not.toMatch(/Wagner (?:sees|examines|performs|does) (?:you|your visit)/i);
  });

  it("always gives Warda her credential: full name or \"Warda, PA-C\"", () => {
    const faqText = JSON.stringify(schemasOfType("FAQPage"));
    for (const text of [visibleText, faqText, html]) {
      expect(text.match(/Warda(?! Harchaoui)(?!, PA-C)/g) ?? []).toEqual([]);
    }
    expect(visibleText).toContain("Review with Warda, PA-C");
    expect(visibleText).toContain("Warda, PA-C, with Dr. Wagner directing your care");
    expect(faqText).toContain("Warda, PA-C, reviews your results");
  });

  it("uses the shared standing labs wording, with no end date", () => {
    expect(HORMONE_LABS_LINE).toBe("Complimentary baseline labs with your hormone consult");
    expect(visibleText).toContain(`${HORMONE_LABS_LINE}, so your plan starts from your numbers`);
    expect(JSON.stringify(schemasOfType("FAQPage"))).toContain(`${HORMONE_LABS_LINE}.`);
    expect(visibleText).not.toMatch(/12\/31|December 31|through 2026/i);
  });

  it("says labs come first, before any treatment decision", () => {
    expect(visibleText).toContain("Labs come first, before any treatment decision.");
    const steps = ["Book your consultation", "Get your labs drawn", "Review with Warda, PA-C", "Decide on a plan"];
    const positions = steps.map((step) => visibleText.indexOf(step));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("states the $100 deposit terms exactly and shows no other dollar amount", () => {
    expect(HORMONE_CONSULT_DEPOSIT.summary).toBe(
      "A $100 deposit reserves your consultation. It goes toward your treatment, and it's refundable if you aren't medically qualified or you decide not to go forward.",
    );
    expect(visibleText).toContain(HORMONE_CONSULT_DEPOSIT.summary);
    expect(new Set(visibleText.match(/\$\d[\d,.]*/g))).toEqual(new Set(["$100"]));
    expect(source).not.toMatch(/\$\d/);
    // The deposit appears only in FAQ text; no structured data carries a treatment price or Offer.
    const nonFaq = jsonLd.filter((entry) => entry["@type"] !== "FAQPage");
    expect(JSON.stringify(nonFaq)).not.toMatch(/"price"|"Offer"|\$\d/);
  });

  it("lists both clinics on one page with each clinic's live booking menu", () => {
    expect(visibleText).toContain("1541 3rd St, Napa, CA 94559");
    expect(visibleText).toContain("542 Main St, Vacaville, CA 95688");
    for (const location of ["napa", "vacaville"] as const) {
      const href = resolveBookingHref({ location });
      expect(href).toBe(`https://book.experiencerella.com/book?location=${location}`);
      expect(html).toContain(`href="${href}"`);
      expect(html).toContain(`href="/locations/${location}"`);
    }
    expect(html.match(/data-cta="service-booking"/g)?.length).toBe(2);
    expect(html).toContain('href="tel:+17073582928"');
  });
});

describe("Low T page: careful copy", () => {
  it("makes no outcome promises, guarantees or anti-aging claims", () => {
    expect(visibleText).not.toMatch(
      /guarantee|anti[- ]?aging|\bcures?\b|\bcured\b|\bbest\b|#1|top[- ]rated|fountain of youth|turn back|feel (?:younger|like new)|will (?:boost|increase|restore|improve)|proven/i,
    );
    expect(visibleText).not.toMatch(/discount|% off|special offer|free labs|valid through|expires?/i);
  });

  it("says treatment is prescribed only when labs and an evaluation support it, and that risks are discussed", () => {
    expect(visibleText).toContain("Treatment is prescribed only if your labs and evaluation support it.");
    expect(visibleText).toContain("Testosterone therapy has risks and isn't right for everyone.");
    expect(visibleText).toContain("Risks are discussed with you before you decide.");
    expect(visibleText).toContain("low testosterone is only one possibility");
  });
});

describe("Low T page: hormone self-check", () => {
  it("renders the self-check before the clinic booking section with the privacy line", () => {
    expect(visibleText).toContain(SELF_CHECK_PRIVACY_LINE);
    expect(visibleText).toContain("Your answers stay on this page and aren't saved or sent.");
    const quiz = html.indexOf('id="low-t-self-check"');
    const clinicsSection = html.indexOf('id="clinics"');
    expect(quiz).toBeGreaterThan(0);
    expect(quiz).toBeLessThan(clinicsSection);
    expect(html.match(/type="radio"/g)?.length).toBe(16);
    expect(html).toContain('aria-live="polite"');
    expect(source).toContain('dataCta: "service-booking"');
    expect(source).toContain("bookingHref");
  });
});

describe("Low T page: structured data", () => {
  it("keeps every FAQPage question and answer visible on the page", () => {
    const [faq] = schemasOfType("FAQPage") as unknown as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] }[];
    expect(faq).toBeDefined();
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(5);
    const text = decode(html);
    for (const entry of faq.mainEntity) {
      expect(text).toContain(`<span>${entry.name}</span>`);
      expect(text).toContain(entry.acceptedAnswer.text);
    }
  });

  it("describes a Service and MedicalTherapy for both clinics tied to their MedicalBusiness ids", () => {
    const [service] = schemasOfType("MedicalTherapy") as unknown as {
      "@type": string[];
      "@id": string;
      url: string;
      areaServed: { name: string }[];
      availableChannel: { serviceUrl: string; serviceLocation: { "@id": string } }[];
    }[];
    expect(service["@type"]).toEqual(["Service", "MedicalTherapy"]);
    expect(service["@id"]).toBe(`${CANONICAL}#service`);
    expect(service.url).toBe(CANONICAL);
    expect(service.areaServed.map((area) => area.name).sort()).toEqual(["Napa", "Vacaville"]);
    expect(service.availableChannel.map((channel) => channel.serviceLocation["@id"]).sort()).toEqual([
      NAPA_ID,
      VACAVILLE_ID,
    ]);
    const businessIds = schemasOfType("MedicalBusiness").map((entry) => entry["@id"]).sort();
    expect(businessIds).toEqual([NAPA_ID, VACAVILLE_ID]);
  });
});

describe("Low T page: title, links and registration", () => {
  it("has one H1 naming low T, testosterone therapy and both clinics", async () => {
    const h1s = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/g) ?? [];
    expect(h1s).toHaveLength(1);
    expect(decode((h1s[0] ?? "").replace(/<[^>]+>/g, ""))).toBe("Low T & testosterone therapy in Napa & Vacaville");
    const metadata = await generateMetadata();
    expect(metadata.title).toBe("Low T & Testosterone Therapy (TRT) in Napa & Vacaville, CA");
    expect(metadata.alternates?.canonical).toBe(PATH);
  });

  it("links to and from the hormone and peptide therapy page", () => {
    expect(html).toContain('href="/services/hormone-peptide-therapy"');
    const hormone = renderToStaticMarkup(<HormonePeptideTherapyPage />);
    expect(hormone).toContain(`href="${PATH}"`);
  });

  it("is registered in the sitemap, the SEO catalog and llms.txt", async () => {
    expect(catalog.some((page) => page.path === PATH)).toBe(true);
    const entry = await sitemapConfig.transform!(sitemapConfig as never, PATH);
    expect(entry?.loc).toBe(PATH);
    expect(readFileSync("public/sitemap-0.xml", "utf8")).toContain(`<loc>${CANONICAL}</loc>`);
    expect(readFileSync("public/llms.txt", "utf8")).toContain(CANONICAL);
  });
});
