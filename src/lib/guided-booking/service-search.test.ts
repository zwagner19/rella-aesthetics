import { describe, expect, it } from "vitest";
import { backendTreatments, patientSearch, treatmentsByCategory } from "./catalog";

const tox = ["Botox/Dysport - new client", "Botox/Dysport - established client", "Botox/Dysport AND Filler"];
const body = "BodySculp' Contouring1x treatment";
const laser = "Initial Laser Consult";
const micro = "Initial Microneedling Consult";
const phone = "Weight Loss Phone Consultation";
const service = (category: string, displayName: string) => ({
  serviceSlug: displayName.toLowerCase().replace(/\W+/g, "-"), category, displayName, description: "",
});
const common = [
  ...[...tox, "B-12 Injection", "Sculptra"].map(name => service("Injectables", name)),
  service("Laser", "Laser Hair Removal Small Area - a la carte"),
  service("Microneedling", "RF Microneedling"),
  service("IV Hydration", "Myers' Cocktail"), service("IV Hydration", "NAD + Therapy"),
  service("Peels", "Universal Peel"), service("Peels", "The Glow & Go"),
  service("Weight Loss", "Monthly injection"), service("Weight Loss", phone),
  service("Packages", "Body contouring"), service("Packages", "IV therapy"),
  service("Laser", laser), service("Microneedling", micro),
];
const menu = [
  ...backendTreatments("napa", [...common, service("Laser", body)]),
  ...backendTreatments("vacaville", common),
];

describe.each(["napa", "vacaville"] as const)("Maps service searches at %s", clinic => {
  const find = (q: string) => treatmentsByCategory(clinic, q, menu).flatMap(g => g.treatments.map(t => t.displayName));
  it.each([
    ["B-12 injections", ["B-12 Injection"]], ["B12", ["B-12 Injection"]],
    ["BOTOX treatments", tox], ["Dysport treatment", tox],
    ["Sculptra treatments", ["Sculptra"]], ["Chemical peels", ["Universal Peel", "The Glow & Go"]],
    [" IV   therapy ", ["Myers' Cocktail", "NAD + Therapy"]],
    ["Weight Loss Injections", [phone]], ["GLP-1s", [phone]], ["GLP‑1", [phone]],
    ["CO2 Laser Treatments", [laser]], ["CO₂ laser", [laser]], ["IPL photo facial", [laser]],
  ] as const)("resolves %s to live visits without packages", (query, expected) => {
    expect(find(query)).toEqual(expected);
    expect(treatmentsByCategory(clinic, query, [])).toEqual([]);
  });

  it("never substitutes a package or borrows another clinic's visit", () => {
    expect(find("Body contouring")).toEqual(clinic === "napa" ? [body] : []);
  });

  it("ranks first visits before treatments without changing the original menu", () => {
    const original = find("");
    expect(find("laser hair removal")).toEqual([laser, "Laser Hair Removal Small Area - a la carte"]);
    expect(find("microneedling")).toEqual([micro, "RF Microneedling"]);
    expect(find("RF Microneedling")).toEqual(["RF Microneedling"]);
    expect(find("")).toEqual(original);
  });

  it("keeps unconfirmed labels on the existing search path", () => {
    for (const term of ["PRP facial", "Vaginal Rejuvenation", "JUVÉDERM treatments", "Massage", "Vampire facial"]) {
      expect(patientSearch(term)).toBeNull();
    }
  });
});
