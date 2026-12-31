import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { additionalTeamMembers, teamRoleGroups } from "@/content/team";
import { resolveBookingHref } from "@/lib/booking-routes";
import {
  VACAVILLE_IV_ADD_ONS,
  VACAVILLE_IV_DRIPS,
  VACAVILLE_IV_INJECTIONS,
  VACAVILLE_IV_MENU_NAMES,
} from "@/lib/vacaville-iv-facts";
import catalog from "@/lib/website-seo-catalog.json";
import sitemapConfig from "../../../../../next-sitemap.config.js";
import VacavilleLocationPage from "../../locations/vacaville/page";
import VacavilleIvTherapyPage, { generateMetadata } from "./page";

const html = renderToStaticMarkup(<VacavilleIvTherapyPage />);
const source = readFileSync("src/app/(site)/vacaville/iv-therapy/page.tsx", "utf8");
const LOCATION_ID = "https://experiencerella.com/locations/vacaville#location";
const CANONICAL = "https://experiencerella.com/vacaville/iv-therapy";

type JsonLd = Record<string, unknown> & { "@type": string | string[] };

const jsonLd: JsonLd[] = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
  (match) => JSON.parse(match[1]) as JsonLd,
);

function schemaOfType(type: string) {
  return jsonLd.find((entry) => [entry["@type"]].flat().includes(type));
}

type RosterEntry = { name: string; role: string; primaryLocation: string; alsoServes: string | null };
const roster: readonly RosterEntry[] = [
  ...teamRoleGroups.flatMap((group) => group.members as readonly RosterEntry[]),
  ...(additionalTeamMembers as readonly RosterEntry[]),
];

function decode(text: string) {
  return text.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
}

/** Visible page text with tags and JSON-LD removed. */
const visibleText = decode(
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " "),
);

describe("Vacaville IV therapy page: menu facts", () => {
  it("shows every drip, add-on and injection exactly as the facts constant lists them", () => {
    expect(VACAVILLE_IV_DRIPS.map((item) => `${item.name} ${item.price}`)).toEqual([
      "Myers' Cocktail $240",
      "Hangover Cure $300",
      "Immunity Blend $270",
      "Beauty/Glow Blend $300",
      "Migraine/Pain Relief $360",
      "NAD+ Therapy $360",
    ]);
    for (const item of [...VACAVILLE_IV_DRIPS, ...VACAVILLE_IV_ADD_ONS, ...VACAVILLE_IV_INJECTIONS]) {
      expect(decode(html), item.name).toContain(`>${item.name}</`);
      expect(visibleText).toContain(item.price);
    }
  });

  it("never hard-codes a menu price outside the facts constant", () => {
    const prices = new Set(
      [...VACAVILLE_IV_DRIPS, ...VACAVILLE_IV_ADD_ONS, ...VACAVILLE_IV_INJECTIONS].map((item) => item.price),
    );
    expect(source).not.toMatch(/\$\d/);
    for (const price of visibleText.match(/\$\d+(?:,\d{3})*/g) ?? []) expect(prices.has(price), price).toBe(true);
  });

  it("puts the same menu and prices in the Service offer catalog", () => {
    const service = schemaOfType("Service") as unknown as { hasOfferCatalog: { itemListElement: { name: string; price: string }[] } };
    expect(service.hasOfferCatalog.itemListElement.map((offer) => `${offer.name} $${offer.price}`)).toEqual(
      [...VACAVILLE_IV_DRIPS, ...VACAVILLE_IV_ADD_ONS, ...VACAVILLE_IV_INJECTIONS].map((item) => `${item.name} ${item.price}`),
    );
  });
});

describe("Vacaville IV therapy page: copy rules", () => {
  it("makes no efficacy, cure, detox or superlative claims outside the menu names", () => {
    const withoutNames = VACAVILLE_IV_MENU_NAMES.reduce((text, name) => text.split(name).join(" "), visibleText);
    expect(withoutNames).not.toMatch(/\bcures?\b|\bcured\b|guarantee|\bbest\b|detox|flush(?:es)? (?:out )?toxins|boosts? (?:your )?immun|#1|top[- ]rated/i);
    expect(withoutNames).not.toMatch(/\d[\d,]*\+?\s*(?:reviews|stars?)|five[- ]star|\d[- ]star|discount|% off|special offer/i);
  });

  it("says a health screening comes first and not everyone is a candidate", () => {
    expect(visibleText).toContain("A health screening happens before any drip.");
    expect(visibleText).toContain("Not everyone is a candidate");
    expect(visibleText).toContain("not promises of a result");
  });

  it("leaves deposit terms out because the shared IV booking path has none", () => {
    expect(visibleText).not.toMatch(/deposit|48 hours/i);
  });

  it("states the local visit facts for Main Street", () => {
    expect(visibleText).toContain("542 Main St");
    expect(visibleText).toContain("Tuesday–Friday: 9am–5pm · Saturday: 9am–1pm · Sunday–Monday: Closed");
    expect(visibleText).toContain("Free street parking on Main St and a free public lot behind the building.");
  });
});

describe("Vacaville IV therapy page: who places your IV", () => {
  it("reads clinician names and roles from the approved team roster", () => {
    expect(source).toContain('rosterMember("Warda Harchaoui")');
    expect(source).toContain('rosterMember("Anna Johnson")');
    expect(source).toContain('from "@/content/team"');
    for (const name of ["Warda Harchaoui", "Anna Johnson"]) {
      const member = roster.find((entry) => entry.name === name);
      expect(member, name).toBeDefined();
      expect(member?.primaryLocation).toBe("vacaville");
      expect(html).toContain(`>${member?.name}</h3>`);
      expect(html).toContain(`>${member?.role}</p>`);
    }
    expect(visibleText).toContain("Registered nurses");
  });

  it("describes physician oversight without saying the owner administers IVs", () => {
    expect(visibleText).toContain("Rella is physician-owned by Zachary Wagner, DO, and IV care is provided under physician oversight.");
    expect(visibleText).not.toMatch(/Wagner (?:places|administers|gives|performs)/i);
    expect(visibleText).not.toMatch(/board[- ]certified|master injector|years of experience/i);
  });
});

describe("Vacaville IV therapy page: FAQ and structured data", () => {
  it("keeps every FAQPage question and answer visible on the page", () => {
    const faq = schemaOfType("FAQPage") as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] } | undefined;
    expect(faq).toBeDefined();
    expect(faq!.mainEntity.length).toBeGreaterThanOrEqual(5);
    const text = decode(html);
    for (const entry of faq!.mainEntity) {
      expect(text).toContain(`<span>${entry.name}</span>`);
      expect(text).toContain(entry.acceptedAnswer.text);
    }
  });

  it("ties the Service to the Vacaville MedicalBusiness and the shared IV booking path", () => {
    const service = schemaOfType("Service") as unknown as {
      "@id": string;
      provider: { "@id": string };
      availableChannel: { serviceUrl: string };
    };
    const business = schemaOfType("MedicalBusiness");
    expect(service["@id"]).toBe(`${CANONICAL}#service`);
    expect(service.provider["@id"]).toBe(LOCATION_ID);
    expect(business?.["@id"]).toBe(LOCATION_ID);
    expect(service.availableChannel).toMatchObject({
      "@type": "ServiceChannel",
      servicePhone: "+17073582928",
      serviceLocation: { "@id": LOCATION_ID },
    });
    const ivBooking = resolveBookingHref({ location: "vacaville", service: "iv-hydration" });
    expect(ivBooking).toBe("https://book.experiencerella.com/book?location=vacaville");
    expect(service.availableChannel.serviceUrl).toBe(ivBooking);
  });
});

describe("Vacaville IV therapy page: links and registration", () => {
  it("links to the general IV guide, the Vacaville location page and the live booking menu", () => {
    expect(html).toContain('href="/services/iv-hydration"');
    expect(html.match(/href="\/locations\/vacaville"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(html).toContain('href="/team"');
    expect(html).toContain('href="https://book.experiencerella.com/book?location=vacaville"');
    expect(html).toContain('href="tel:+17073582928"');
  });

  it("is linked from the Vacaville location page", () => {
    const location = renderToStaticMarkup(<VacavilleLocationPage />);
    expect(location).toContain('href="/vacaville/iv-therapy"');
  });

  it("keeps the canonical, title, sitemap and SEO catalog registration", async () => {
    const metadata = await generateMetadata();
    expect(metadata.alternates?.canonical).toBe(CANONICAL);
    expect(source).toContain('title: "IV Therapy in Vacaville, CA | Drip Menu & Pricing"');
    expect(catalog.some((page) => page.path === "/vacaville/iv-therapy")).toBe(true);
    const entry = await sitemapConfig.transform!(sitemapConfig as never, "/vacaville/iv-therapy");
    expect(entry?.loc).toBe("/vacaville/iv-therapy");
    expect(readFileSync("public/sitemap-0.xml", "utf8")).toContain("<loc>https://experiencerella.com/vacaville/iv-therapy</loc>");
  });
});
