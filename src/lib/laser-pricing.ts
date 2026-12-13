import type { LaserClinic, LaserToolId } from "./lasers-category";

// Reviewed 2026-12-13 against Boulevard Manage Location > Services AND
// the public Rella menu for each clinic. Service labels retain their scope.
// Keep estimates, disabled services, conflicting prices and specials out.
export const laserPrices = {
  ipl: "$420",
  coolpeel: "$1,440",
  deka: "$2,160",
  phoenix: "$2,400",
  hairSmall: "$180",
  hairMedium: "$600",
  hairLarge: "$900",
  tattoo: "$250",
  spot: "$240",
  shaving: "$90",
  iplFaceSeries: "$1,080",
  iplNeckSeries: "$1,320",
  iplChestSeries: "$1,560",
  co2Neck: "$600",
  co2Chest: "$600",
  co2Hands: "$360",
} as const;

const p = laserPrices;

export const treatmentPriceRows = [
  { label: "IPL Full Face", amount: p.ipl },
  { label: "CO2 CoolPeel Full Face", amount: p.coolpeel },
  { label: "DEKA Advance CO2 · Full face", amount: p.deka },
  { label: "Hair removal · Small area", amount: p.hairSmall },
  { label: "Hair removal · Medium area", amount: p.hairMedium },
  { label: "Hair removal · Large area", amount: p.hairLarge },
  { label: "Phoenix CO2 · Napa only", amount: p.phoenix },
  { label: "Laser spot treatment · Napa only", amount: p.spot },
  {
    label: "Tattoo removal · 4 square inches · Vacaville only",
    amount: p.tattoo,
  },
] as const;

export function priceNotes(city: LaserClinic, tool: LaserToolId): string[] {
  switch (tool) {
    case "ipl":
      return [`Full face ${p.ipl}`];
    case "lhr":
      return [
        `Small ${p.hairSmall}`,
        `Medium ${p.hairMedium}`,
        `Large ${p.hairLarge}`,
      ];
    case "coolpeel":
      return [`Full face ${p.coolpeel}`];
    case "co2":
      return [
        `DEKA Advance, full face ${p.deka}`,
        ...(city === "napa" ? [`Phoenix CO2 ${p.phoenix}`] : []),
      ];
    case "tattoo":
      return city === "vacaville" ? [`4 square inches ${p.tattoo}`] : [];
    case "spider":
      return city === "vacaville" ? ["Ask for a quote"] : [];
  }
}

export const iplSeries = [
  { label: "Full face", amount: p.iplFaceSeries },
  { label: "Face and neck", amount: p.iplNeckSeries },
  { label: "Face, neck and décolleté", amount: p.iplChestSeries },
] as const;
