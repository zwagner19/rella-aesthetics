import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { additionalTeamMembers, teamRoleGroups } from "@/content/team";
import VacavilleBotoxPage from "./page";

const html = renderToStaticMarkup(<VacavilleBotoxPage />);
const source = readFileSync("src/app/(site)/vacaville/botox/page.tsx", "utf8");

type JsonLd = Record<string, unknown> & { "@type": string | string[] };

const jsonLd: JsonLd[] = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
  (match) => JSON.parse(match[1]) as JsonLd,
);

function schemaOfType(type: string) {
  return jsonLd.find((entry) => [entry["@type"]].flat().includes(type));
}

const roster = [
  ...teamRoleGroups.flatMap((group) => group.members as readonly { name: string; role: string; primaryLocation: string; alsoServes: string | null }[]),
  ...(additionalTeamMembers as readonly { name: string; role: string; primaryLocation: string; alsoServes: string | null }[]),
];

function decode(text: string) {
  return text.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
}

describe("Vacaville Botox page: who treats you", () => {
  it("names Vacaville injectors exactly as the approved team roster does", () => {
    expect(html).toContain('id="vacaville-botox-providers"');
    expect(html).toContain("Your injectors on Main Street.");

    for (const name of ["Anna Johnson", "Warda Harchaoui", "Devyn Pickett", "Marisa Avalos"]) {
      const member = roster.find((entry) => entry.name === name);
      expect(member, name).toBeDefined();
      expect([member?.primaryLocation, member?.alsoServes]).toContain("vacaville");
      expect(html).toContain(`>${member?.name}</h3>`);
      expect(html).toContain(`>${member?.role}</p>`);
    }
  });

  it("states the physician owner does not inject and makes no extra credential claims", () => {
    const text = decode(html);
    expect(text).toContain("Rella is physician-owned by Zachary Wagner, DO, who does not perform aesthetic treatments or injections.");
    expect(text).not.toMatch(/board[- ]certified (?:injector|nurse)|master injector|best in (?:town|vacaville)|years of experience/i);
    expect(text).not.toMatch(/guarantee/i);
  });

  it("links the section to the team page and the Vacaville location page", () => {
    expect(html).toContain('href="/team"');
    expect(html.match(/href="\/locations\/vacaville"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});

describe("Vacaville Botox page: structured data", () => {
  it("keeps every FAQPage question visible on the page, including the injector question", () => {
    const faq = schemaOfType("FAQPage") as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] } | undefined;
    expect(faq).toBeDefined();
    const questions = faq!.mainEntity.map((entry) => entry.name);
    expect(questions).toContain("Who performs Botox and Dysport injections at Rella Vacaville?");
    const text = decode(html);
    for (const entry of faq!.mainEntity) {
      expect(text).toContain(entry.name);
      expect(text).toContain(entry.acceptedAnswer.text);
    }
  });

  it("ties the Service to the Vacaville MedicalBusiness and its booking channel", () => {
    const service = schemaOfType("Service") as { provider: { "@id": string }; availableChannel: { serviceUrl: string } } | undefined;
    const business = schemaOfType("MedicalBusiness");
    expect(service?.provider["@id"]).toBe("https://experiencerella.com/locations/vacaville#location");
    expect(business?.["@id"]).toBe("https://experiencerella.com/locations/vacaville#location");
    expect(service?.availableChannel).toMatchObject({
      "@type": "ServiceChannel",
      servicePhone: "+17073582928",
      serviceLocation: { "@id": "https://experiencerella.com/locations/vacaville#location" },
    });
    expect(service?.availableChannel.serviceUrl).toMatch(/^https:\/\/book\.experiencerella\.com\/book\?location=vacaville/);
  });

  it("reads injector names from the team roster instead of hard-coding new people", () => {
    expect(source).toContain('rosterMember("Anna Johnson")');
    expect(source).toContain('rosterMember("Devyn Pickett")');
    expect(source).toContain('rosterMember("Warda Harchaoui")');
    expect(source).toContain('rosterMember("Marisa Avalos")');
    expect(source).toContain('from "@/content/team"');
  });
});
