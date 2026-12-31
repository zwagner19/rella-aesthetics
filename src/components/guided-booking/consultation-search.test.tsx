import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { bookingIntentForPath } from "@/components/layout/MobileConversionBar";
import { backendTreatments, bootstrapFromIntent, selectLocation, mapIntentToTreatmentKey } from "@/lib/guided-booking";
import { TreatmentsStep } from "./steps/TreatmentsStep";

const treatments = [
  ...backendTreatments("napa", [
    { serviceSlug: "dermal-fillers", displayName: "Dermal Filler", category: "Injectables", description: "" },
    { serviceSlug: "hrt-pickup", displayName: "Monthly pickup", category: "Hormones", description: "Labs and blood work." },
    { serviceSlug: "lab-draw", displayName: "Lab Draw", category: "Labs", description: "" },
    { serviceSlug: "weight-loss-consult", displayName: "Weight Loss Phone Consultation", category: "Weight Loss", description: "" },
    { serviceSlug: "weight-loss-follow-up", displayName: "1st Weight Loss Appt (AFTER CONSULT)", category: "Weight Loss", description: "" },
    { serviceSlug: "laser-consult", displayName: "Laser Consultation", category: "Laser", description: "Discuss treatment options." },
    { serviceSlug: "hydrafacial", displayName: "HydraFacial", category: "Facials", description: "Consult your provider about suitability." },
  ]),
  ...backendTreatments("vacaville", [
    { serviceSlug: "dermal-fillers", displayName: "Dermal Filler", category: "Injectables", description: "" },
    { serviceSlug: "hrt-pickup", displayName: "Monthly pickup", category: "Hormones", description: "Labs and blood work." },
    { serviceSlug: "hydrafacial", displayName: "Vacaville HydraFacial", category: "Facials", description: "" },
  ]),
];

const initial = bootstrapFromIntent(bookingIntentForPath("/locations/napa"));

function render(search: string, {
  location = "napa",
  loading = false,
  expandedCategories = [],
}: {
  location?: "napa" | "vacaville";
  loading?: boolean;
  expandedCategories?: string[];
} = {}) {
  return renderToStaticMarkup(
    <TreatmentsStep
      locationSlug={location}
      state={{ ...initial, locationSlug: location, treatments: loading ? [] : treatments, search, expandedCategories }}
      loading={loading}
      onSearch={() => {}}
      onToggleCategory={() => {}}
      onToggleTreatment={() => {}}
      onBuyPackage={() => {}}
      onBookPackage={() => {}}
      packageOfferings={[{ id: "facial-package", displayName: "Facial package", description: "Consultation required.", benefitGroups: [] }]}
    />,
  );
}

describe("Napa consultation and treatment search", () => {
  it.each(["lab draw", "labs", "blood work", "Bloodwork"])("shows %s only at the clinic offering a draw", search => {
    const napa = render(search);
    expect(napa).toContain('aria-label="Add Lab Draw"');
    expect(napa).not.toContain("Monthly pickup");
    const vacaville = render(search, { location: "vacaville" });
    expect(vacaville).not.toContain("Monthly pickup");
    expect(vacaville).not.toContain('aria-label="Add Lab Draw"');
    expect(vacaville).toContain('href="tel:');
  });

  it.each(["napa", "vacaville"] as const)("matches filler and directs gift purchases to the store in %s", location => {
    expect(render("lip filler", { location })).toContain('aria-label="Add Dermal Filler"');
    for (const term of ["gift card", "Christmas", "RELLACHRISTMAS"]) {
      const html = render(term, { location });
      expect(html).toContain('href="/gift-cards"');
      expect(html).not.toContain("Facial package");
    }
  });

  it("opens the in-site consultation list without preselecting a service", () => {
    expect(initial).toMatchObject({ step: "treatments", locationSlug: "napa", search: "consult", selectedTreatmentKeys: [] });
    expect(mapIntentToTreatmentKey({ ...bookingIntentForPath("/locations/napa"), service: "laser-consult", treatments })).toBeNull();
    expect(mapIntentToTreatmentKey({ location: "napa", service: "laser-consult", treatments })).toBe("napa/laser-consult");
  });

  it.each(["consult", "Consults", " consultation ", "consultations"])("shows actual Napa consultations for %s", search => {
    const html = render(search);
    expect(html).toContain('aria-label="Add Laser Consultation"');
    expect(html).toContain('aria-label="Add Weight Loss Phone Consultation"');
    expect(html.indexOf('aria-label="Add Laser Consultation"'))
      .toBeLessThan(html.indexOf('aria-label="Add Weight Loss Phone Consultation"'));
    expect(html).not.toContain("AFTER CONSULT");
    expect(html).not.toContain('aria-label="Add HydraFacial"');
    expect(html).not.toContain("Vacaville");
    expect(html).not.toContain("Facial package");
  });

  it("opens matching Napa rows and preserves ordinary category disclosure", () => {
    expect(render("hydra")).toContain('aria-label="Add HydraFacial"');
    expect(render("")).not.toContain('aria-label="Add HydraFacial"');
    expect(render("", { expandedCategories: ["Facials"] })).toContain('aria-label="Add HydraFacial"');
    expect(render("", { location: "vacaville" })).not.toContain('aria-label="Add Vacaville HydraFacial"');
    const vacaville = render("hydra", { location: "vacaville" });
    expect(vacaville).toContain('aria-label="Add Vacaville HydraFacial"');
    expect(vacaville).not.toContain('aria-label="Add HydraFacial"');
    expect(render("weight loss")).toContain('aria-label="Add 1st Weight Loss Appt (AFTER CONSULT)"');
    expect(render("no-matching-treatment")).toContain("No treatments match that search.");
  });

  it("shows that the Napa menu is loading even while Packages is visible", () => {
    const html = render("", { loading: true });
    expect(html).toContain("Packages");
    expect(html).toContain("Loading treatments…");
    expect(html).not.toContain("No treatments match that search.");
  });
});

describe("browse a live service menu without choosing a treatment", () => {
  it.each([
    ["hydrafacial", "HydraFacial"],
    ["facials", "Facials"],
    ["iv-hydration", "IV hydration"],
    ["iv-therapy", "IV hydration"],
  ])("opens %s at the right clinic and keeps the search editable", (service, search) => {
    for (const location of ["napa", "vacaville"] as const) {
      const intent = { location, service };
      const state = bootstrapFromIntent(intent);
      expect(state).toMatchObject({ locationSlug: location, search, selectedTreatmentKeys: [], step: "treatments" });
      expect(mapIntentToTreatmentKey({ ...intent, treatments })).toBeNull();
      const shared = bootstrapFromIntent({ service });
      expect(shared.step).toBe("location");
      expect(selectLocation(shared, location, { service })).toMatchObject({
        search, locationSlug: location, selectedTreatmentKeys: [],
      });
      expect(selectLocation({ ...state, search: "" }, location, intent).search).toBe("");
    }
  });
});
