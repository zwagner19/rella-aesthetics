import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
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
});
