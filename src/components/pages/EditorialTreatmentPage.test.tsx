import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EditorialTreatmentPage } from "@/components/pages/EditorialTreatmentPage";
import { servicePages } from "@/lib/service-data";
import {
  EDITORIAL_TREATMENT_SLUGS,
  getTreatmentEditorial,
} from "@/lib/treatment-editorial";

function renderSlug(slug: string) {
  const service = servicePages.find((item) => item.slug === slug)!;
  const editorial = getTreatmentEditorial(slug)!;
  return renderToStaticMarkup(
    <EditorialTreatmentPage service={service} editorial={editorial} />,
  );
}

describe("EditorialTreatmentPage propagation", () => {
  it("links the existing clinic names to matching local treatment details while retaining booking", () => {
    const localPages = [
      ["chemical-peels", "/vacaville/chemical-peels", "Vacaville"],
      ["chemical-peels", "/napa/chemical-peel", "Peels at Napa House"],
      ["facials", "/vacaville/facials", "Vacaville"],
      ["facials", "/napa/facials", "Napa House"],
      ["hydrafacial", "/vacaville/hydrafacial", "Vacaville"],
      ["hydrafacial", "/napa/hydrafacial", "Napa House"],
      ["laser-treatments", "/vacaville/laser", "Vacaville"],
      ["laser-treatments", "/napa/laser/", "Napa House"],
      ["microneedling", "/vacaville/microneedling", "Vacaville"],
      ["microneedling", "/napa/microneedling", "Microneedling in Napa"],
      ["iv-hydration", "/vacaville/iv-therapy", "Vacaville"],
    ];
    for (const [slug, href, name] of localPages) {
      const html = renderSlug(slug);
      expect(html).toContain(`<a href="${href}">${name}</a>`);
      expect(html).toMatch(/<a(?=[^>]*href="https:\/\/book\.experiencerella\.com\/)(?=[^>]*data-cta="service-booking")[^>]*>Book in Vacaville<\/a>/);
      expect(html).toMatch(/<a(?=[^>]*href="https:\/\/book\.experiencerella\.com\/)(?=[^>]*data-cta="service-booking")[^>]*>Book in Napa<\/a>/);
    }
  });

  it("covers every non-locked individual treatment slug", () => {
    expect([...EDITORIAL_TREATMENT_SLUGS].sort()).toEqual(
      [
        "chemical-peels",
        "facials",
        "hydrafacial",
        "iv-hydration",
        "laser-treatments",
        "microneedling",
      ].sort(),
    );
  });

  it("adapts laser pages around modalities and verified device pricing", () => {
    const html = renderSlug("laser-treatments");
    expect(html).toContain("The device is only half the decision.");
    expect(html.match(/data-cta="laser-clinics"/g)).toHaveLength(2);
    expect(html.match(/href="#laser-clinics"/g)).toHaveLength(2);
    expect(html.match(/data-cta="service-booking"/g)).toHaveLength(2);
    expect(html).toContain("What we can plan");
    expect(html).toContain("IPL Full Face");
    expect(html).toContain("$420");
    expect(html).toContain("CO2 CoolPeel Full Face");
    expect(html).toContain("$1,440");
    expect(html).toContain("Phoenix CO2 · Napa only");
    expect(html).toContain("Laser spot treatment · Napa only");
    expect(html).toContain("4 square inches · Vacaville only");
    for (const amount of ["$180", "$2,160", "$2,400", "$240", "$250"])
      expect(html).toContain(amount);
    expect(html).toContain("Erbium resurfacing · Vacaville only");
    const prices = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(prices).toContain("Hair removal · Medium area $300–$720");
    expect(prices).toContain("Hair removal · Large area $600–$900");
    expect(prices).toContain("IPL · Face only · 3 treatments $1,100");
    expect(prices).toContain("IPL · Rella Photoglow · 3 treatments $1,500");
    expect(prices).toContain("each area costs $120 for IPL or $600 for CoolPeel or DEKA");
    expect(html).not.toMatch(/spider vein|Ask for a quote|\$(?:50|350|975|980|1,080)\b/i);
    expect(html).toContain("CoolPeel");
  });

  it("offers IV hydration booking and keeps clinical screening guidance", () => {
    const html = renderSlug("iv-hydration");
    expect(html).toContain("Hydration with clinical judgment.");
    expect(html).toContain("Book IV Hydration");
    expect(html).toContain("Clinical screening is still required before treatment.");
    expect(html).toContain("data-cta=\"service-booking\"");
    expect(html).toContain("Suitability comes before the drip.");
    expect(html).not.toContain("The Transform House");
  });

  it("offers peels and microneedling at both clinics", () => {
    const peels = renderSlug("chemical-peels");
    expect(peels).toContain("Vacaville");
    expect(peels).toContain("Vacaville · Napa House");
    expect(peels).toContain("Browse the live menu");

    const micro = renderSlug("microneedling");
    expect(micro).toContain("Vacaville");
    expect(micro).toContain("Vacaville · Napa House");
    expect(micro).toContain("Texture takes intention.");
  });

  it("renders HydraFacial tier pricing typographically", () => {
    const html = renderSlug("hydrafacial");
    expect(html).toContain("Signature");
    expect(html).toContain("$240");
    expect(html).toContain("Deluxe");
    expect(html).toContain("$300");
    expect(html).toContain("Platinum");
    expect(html).toContain("$390");
    expect(html).toContain("Deluxe HydraFacial");
  });
});
