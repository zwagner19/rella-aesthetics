import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Co2LaserPage, { generateMetadata } from "@/app/(site)/services/co2-laser/page";

describe("CO2 laser and CoolPeel service page", () => {
  const html = renderToStaticMarkup(<Co2LaserPage />);

  it("renders the requested heading, sections, and acne-scar anchor", () => {
    expect(html).toContain("CO2 Laser Resurfacing and CoolPeel</h1>");
    expect(html).toContain("CoolPeel vs traditional CO2");
    expect(html).toContain('id="acne-scars"');
    expect(html).toContain("Downtime, step by step");
    expect(html).toContain("Season &amp; sun care");
  });

  it("distinguishes the shared full-face options from Napa’s Phoenix service", () => {
    expect(html).toContain("full-face CoolPeel is $1,440");
    expect(html).toContain("full-face DEKA Advance is $2,160");
    expect(html).toContain("Napa also offers Phoenix CO2 for $2,400");
    expect(html).toContain(
      "three full-face treatments cost $3,900 for CoolPeel or $5,800 for DEKA Advance",
    );
  });

  it("links each clinic directly to its consultation", () => {
    expect(html).not.toContain("category=laser");
    expect(html).toContain('href="#co2-clinics"');
    for (const location of ["napa", "vacaville"]) {
      expect(html).toContain(
        `href="https://book.experiencerella.com/book/${location}/laser-consult"`,
      );
    }
  });

  it("uses clinic facts from repo data and publishes FAQ and Service schema", () => {
    expect(html).toContain("542 Main St");
    expect(html).toContain("1541 3rd St");
    expect(html).toContain("Wednesday–Saturday: 9am–5pm");
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('"@id":"https://experiencerella.com/services/co2-laser#service"');
  });

  it("keeps the canonical on the services route", async () => {
    const metadata = await generateMetadata();
    expect(metadata.alternates?.canonical).toBe("https://experiencerella.com/services/co2-laser");
  });
});
