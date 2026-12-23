export const NAPA_DIRECT_TREATMENTS = {
  "microneedling-consult": { category: "Microneedling", name: "Initial Microneedling Consult" },
  "skinpen-microneedling": { category: "Microneedling", name: "SkinPen Microneedling" },
  "rf-microneedling": { category: "Microneedling", name: "RF Microneedling" },
  "micropeel-sensitive": { category: "Peels", name: "MicroPeel Sensitive" },
  "micropeel-plus-30": { category: "Peels", name: "MicroPeel Plus 30" },
  "universal-peel": { category: "Peels", name: "Universal Peel" },
  "lab-draw": { category: "Wellness Program", name: "Lab Draw" },
} as const;

export type NapaDirectTreatment = keyof typeof NAPA_DIRECT_TREATMENTS;

export function isNapaDirectTreatment(value: string): value is NapaDirectTreatment {
  return Object.hasOwn(NAPA_DIRECT_TREATMENTS, value);
}
