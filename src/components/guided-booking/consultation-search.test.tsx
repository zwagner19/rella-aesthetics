import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { bookingIntentForPath } from "@/components/layout/MobileConversionBar";
import { backendTreatments, bootstrapFromIntent, mapIntentToTreatmentKey } from "@/lib/guided-booking";
import { TreatmentsStep } from "./steps/TreatmentsStep";

const treatments = [
  ...backendTreatments("napa", [
    { serviceSlug: "laser-consult", displayName: "Laser Consultation", category: "Laser", description: "Discuss treatment options." },
    { serviceSlug: "hydrafacial", displayName: "HydraFacial", category: "Facials", description: "Consult your provider about suitability." },
  ]),
  ...backendTreatments("vacaville", [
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
  it("opens the in-site consultation list without preselecting a service", () => {
    expect(initial).toMatchObject({ step: "treatments", locationSlug: "napa", search: "consult", selectedTreatmentKeys: [] });
    expect(mapIntentToTreatmentKey({ ...bookingIntentForPath("/locations/napa"), service: "laser-consult", treatments })).toBeNull();
    expect(mapIntentToTreatmentKey({ location: "napa", service: "laser-consult", treatments })).toBe("napa/laser-consult");
  });

  it.each(["consult", "Consults", " consultation ", "consultations"])("shows actual Napa consultations for %s", search => {
    const html = render(search);
    expect(html).toContain('aria-label="Add Laser Consultation"');
    expect(html).not.toContain('aria-label="Add HydraFacial"');
    expect(html).not.toContain("Vacaville");
    expect(html).not.toContain("Facial package");
  });

  it("opens matching Napa rows and preserves ordinary category disclosure", () => {
    expect(render("hydra")).toContain('aria-label="Add HydraFacial"');
    expect(render("")).not.toContain('aria-label="Add HydraFacial"');
    expect(render("", { expandedCategories: ["Facials"] })).toContain('aria-label="Add HydraFacial"');
    expect(render("hydra", { location: "vacaville" })).not.toContain('aria-label="Add Vacaville HydraFacial"');
    expect(render("no-matching-treatment")).toContain("No treatments match that search.");
  });

  it("shows that the Napa menu is loading even while Packages is visible", () => {
    const html = render("", { loading: true });
    expect(html).toContain("Packages");
    expect(html).toContain("Loading treatments…");
    expect(html).not.toContain("No treatments match that search.");
  });
});
