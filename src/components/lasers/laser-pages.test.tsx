import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LaserClinicPage } from "./LaserClinicPage";
import {
  LASER_CLINICS,
  LASER_CITIES,
  LASERS_CONCERNS,
  RECOVERY_CHOICES,
  clinicTools,
  clinicConcerns,
  discussionOptions,
} from "@/lib/lasers-category";
import { locations } from "@/lib/data";
import { insightPage } from "@/lib/website-insights-contract";
import { laserActionForPath } from "@/components/layout/MobileConversionBar";
import { laserMetadata, LASER_REVIEW } from "@/lib/laser-pages";
import NapaLaserPreview, {
  generateMetadata as NapaLaserPreviewMetadata,
} from "@/app/(site)/preview/napa/laser/page";
import SkinPlanDraft, {
  generateMetadata as SkinPlanDraftMetadata,
} from "@/app/preview/laser/skin-plan/page";
import DifferentToolsDraft, {
  generateMetadata as DifferentToolsDraftMetadata,
} from "@/app/preview/laser/different-tools/page";

const approved = {
  napa: ["ipl", "lhr", "coolpeel", "co2"],
  vacaville: ["ipl", "lhr", "coolpeel", "co2", "tattoo", "erbium"],
};

describe("Laser consultation scope", () => {
  for (const city of LASER_CITIES) {
    const clinic = locations[city];
    const expected =
      "https://book.experiencerella.com/book/" + city + "/laser-consult";
    const html = renderToStaticMarkup(<LaserClinicPage city={city} />);
    const staticText = html
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<[^>]*>/g, " ");
    it(
      city +
        " shows the entire local comparison, call link, terms and native FAQs without JS",
      () => {
        expect(clinicTools(city).map((t) => t.id)).toEqual(approved[city]);
        expect(html).toContain("<table");
        expect(html).toContain("<details");
        expect(html).toContain('href="tel:+17073582928"');
        expect(staticText).toContain("30-minute Initial Laser Consult");
        expect(staticText).toContain("$100 deposit");
        expect(staticText).toContain("refundable");
        expect(staticText).toContain("48 hours");
        expect(staticText).toContain("parking");
        expect(staticText).not.toMatch(
          /no downtime|safe for all|free consult|from \$|\$[78]00\b|painless|VERIFY|ASSET NEEDED/i,
        );
        const hrefs = [
          ...html.matchAll(
            /href="(https:\/\/book\.experiencerella\.com[^"]*)"/g,
          ),
        ].map((match) => match[1]);
        expect(hrefs).toEqual([expected, expected, expected]);
        expect(LASER_CLINICS[city].booking).toBe(expected);
        expect(laserActionForPath("/" + city + "/laser/")).toBe(expected);
        expect(clinicConcerns(city).map((c) => c.id)).toEqual([
          "pigment",
          "redness",
          "hair",
          "texture",
          ...(city === "vacaville" ? ["tattoo"] : []),
        ]);
        for (const value of [
          "Full face $420",
          "Full face $1,440",
          "DEKA Advance, full face $2,160",
          "Small $180",
          "Medium $300–$720",
          "Large $600–$900",
          "3 full-face treatments $1,100",
          "each area costs $120 for IPL or $600 for CoolPeel or DEKA",
          "$90 shaving fee",
        ])
          expect(staticText).toContain(value);
        expect(html).not.toMatch(
          /spider vein|\$(?:50|350|360|975|980|1,080|1,320|1,560)\b|6\+2/i,
        );
        if (city === "napa") {
          expect(laserActionForPath("/preview/napa/laser")).toBe(expected);
          expect(html).not.toMatch(/tattoo|Erbium|542 Main/i);
          for (const value of [
            "Phoenix CO2 $2,400",
            "Laser spot treatment is $240",
          ])
            expect(staticText).toContain(value);
          expect(laserMetadata(city).robots).toBeUndefined();
          expect(laserMetadata(city).alternates?.canonical).toBe(
            "https://experiencerella.com/napa/laser/",
          );
          if (LASER_REVIEW) {
            expect(NapaLaserPreviewMetadata().robots).toEqual({
              index: false,
              follow: false,
            });
          }
        } else {
          expect(html).not.toMatch(
            /Phoenix|\$2,400|Laser spot treatment|\$360|Napa series/i,
          );
          for (const value of [
            "Tattoo removal",
            "4 square inches $250",
            "Erbium resurfacing",
            "Pricing at consultation",
            "only in Vacaville",
          ])
            expect(staticText).toContain(value);
        }
      },
    );

    it(
      city +
        " quotes the same six three-treatment series with the correct areas",
      () => {
        const copy = staticText.replace(/\s+/g, " ");
        expect(copy).toContain("Total for three treatments");
        for (const row of [
          "IPL · Face only $1,100",
          "CoolPeel · Face only $3,900",
          "DEKA · Face only $5,800",
          "IPL · Rella Photoglow $1,500",
          "CoolPeel · Rella Renewal $5,700",
          "DEKA · Rella Deep Resurfacing $7,600",
        ]) {
          expect(copy).toContain(row);
        }
        expect(copy).toContain("include the face, neck, décolletage and hands");
      },
    );

    it(
      city +
        " renders just one local entity matching the visit information, services and FAQ",
      () => {
        const records = [
          ...html.matchAll(
            /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
          ),
        ].map((m) => JSON.parse(m[1]));
        const graph = records.flatMap((r) => r["@graph"] ?? [r]);
        const clinics = graph.filter((r) =>
          r["@type"].includes("MedicalBusiness"),
        );
        expect(clinics).toHaveLength(1);
        const entity = clinics[0];
        expect(entity.address.streetAddress).toBe(clinic.address);
        expect(entity.address.postalCode).toBe(clinic.zip);
        expect(entity.telephone).toBe("+17073582928");
        expect(entity.openingHoursSpecification).toEqual(
          clinic.openingHours.map((row) => ({
            "@type": "OpeningHoursSpecification",
            ...row,
          })),
        );
        for (const text of [clinic.address, clinic.zip, ...clinic.hours])
          expect(staticText).toContain(text);
        const service = graph.find((r) => r["@type"] === "Service");
        expect(service.provider["@id"]).toBe(entity["@id"]);
        expect(service.serviceType).toEqual([
          "Initial Laser Consult",
          ...clinicTools(city).map((t) => t.name),
          "DEKA Advance",
          ...(city === "napa" ? ["Phoenix CO2", "Laser spot treatment"] : []),
        ]);
        for (const name of service.serviceType)
          expect(staticText).toContain(name);
        expect(
          graph.find((r) => r["@type"] === "FAQPage").mainEntity,
        ).toHaveLength(5);
        expect(JSON.stringify(records)).not.toMatch(
          /MedicalSpa|aggregateRating|reviewRating|VERIFY/,
        );
      },
    );

    for (const concern of LASERS_CONCERNS)
      for (const recovery of RECOVERY_CHOICES) {
        it([city, concern.id, recovery.id].join(" / "), () => {
          const options = discussionOptions(city, concern.id, recovery.id).map(
            (t) => t.id,
          );
          const expectedIds = {
            texture:
              recovery.id === "limited"
                ? []
                : [
                    "coolpeel",
                    "co2",
                    ...(city === "vacaville" ? ["erbium"] : []),
                  ],
            hair: ["lhr"],
            pigment: ["ipl"],
            redness: ["ipl"],
            tattoo: city === "vacaville" ? ["tattoo"] : [],
          }[concern.id];
          expect(options).toEqual(expectedIds);
          for (const id of options) expect(approved[city]).toContain(id);
        });
      }
  }
  it("uses a local clinic chooser on shared pages and never samples finder click positions", () => {
    expect(insightPage("/services/lasers")).toBeNull();
    expect(laserActionForPath("/services/lasers")).toBe("#laser-clinics");
    expect(laserActionForPath("/services/laser-treatments")).toBe(
      "#laser-clinics",
    );
    expect(laserActionForPath("/services/co2-laser")).toBe("#co2-clinics");
    expect(laserActionForPath("/napa/botox")).toBeUndefined();
  });
  it("blocks review-only pages and their metadata outside preview", () => {
    for (const render of [
      NapaLaserPreview,
      NapaLaserPreviewMetadata,
      SkinPlanDraft,
      SkinPlanDraftMetadata,
      DifferentToolsDraft,
      DifferentToolsDraftMetadata,
    ]) {
      if (LASER_REVIEW) expect(render).not.toThrow();
      else expect(render).toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    }
  });
});
