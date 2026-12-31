import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SELF_CHECK_PRIVACY_LINE } from "@/components/blocks/HormoneSelfCheck";
import { HORMONE_LABS_LINE } from "@/lib/hormone-labs";
import { HORMONE_CONSULT_DEPOSIT } from "@/lib/low-testosterone-facts";
import HormonePeptideTherapyPage from "./page";

describe("hormone and peptide therapy discoverability", () => {
  it("renders a Service schema for both clinics", () => {
    const html = renderToStaticMarkup(<HormonePeptideTherapyPage />);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) =>
      JSON.parse(m[1]),
    );
    const service = blocks.find((b) => b["@type"] === "Service");
    expect(service).toBeDefined();
    expect(service.url).toBe("https://experiencerella.com/services/hormone-peptide-therapy");
    expect(service.areaServed.map((a: { name: string }) => a.name).sort()).toEqual(["Napa", "Vacaville"]);
    expect(JSON.stringify(service)).not.toMatch(/\$|complimentary/i);
  });

  it("lists the page and the Napa chemical peel page in llms.txt", () => {
    const llms = readFileSync(join(process.cwd(), "public/llms.txt"), "utf8");
    expect(llms).toContain("https://experiencerella.com/services/hormone-peptide-therapy");
    expect(llms).toContain("https://experiencerella.com/napa/chemical-peel");
  });

  it("treats complimentary baseline labs as standing, with no end date", () => {
    const html = renderToStaticMarkup(<HormonePeptideTherapyPage />);
    const source = readFileSync(join(process.cwd(), "src/app/(site)/services/hormone-peptide-therapy/page.tsx"), "utf8");
    for (const text of [html, source]) {
      expect(text).not.toMatch(/12\/31|December 31|valid through|through 2026|expires?|while supplies/i);
    }
    expect(html).toContain(HORMONE_LABS_LINE);
    const faq = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]))
      .find((b) => b["@type"] === "FAQPage");
    expect(JSON.stringify(faq)).toContain(`${HORMONE_LABS_LINE}. They're a standing part`);
  });

  it("names Warda with her credential and places the self-check before the consult form", () => {
    const html = renderToStaticMarkup(<HormonePeptideTherapyPage />);
    const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&rsquo;/g, "'");
    expect(text.match(/Warda(?! Harchaoui)(?!, PA-C)/g) ?? []).toEqual([]);
    expect(text).toContain(SELF_CHECK_PRIVACY_LINE);
    expect(html.indexOf('id="hormone-self-check"')).toBeGreaterThan(0);
    expect(html.indexOf('id="hormone-self-check"')).toBeLessThan(html.indexOf('id="consult"'));
  });

  it("states the consult deposit in the FAQ and beside the consult form", () => {
    const html = renderToStaticMarkup(<HormonePeptideTherapyPage />);
    const visible = html.replace(/<script[^>]*>.*?<\/script>/g, " ").replace(/&#x27;/g, "'");
    expect(visible).toContain(`How does the ${HORMONE_CONSULT_DEPOSIT.amount} deposit work?`);
    expect(visible.slice(visible.indexOf('id="consult"'))).toContain(HORMONE_CONSULT_DEPOSIT.summary);
  });
});
