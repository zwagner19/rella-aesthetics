import type { LaserClinic, LaserToolId } from "./lasers-category";

// The owner confirmed the Oct 22 HQ treatment menu for both clinics on
// Dec 13, 2026. Area prices, three-treatment totals and add-ons have
// different scopes. Keep them independent of Boulevard visit entries.
export const laserPrices = {
  ipl: "$420",
  coolpeel: "$1,440",
  deka: "$2,160",
  phoenix: "$2,400",
  hairSmall: "$180",
  hairMedium: "$300–$720",
  hairLarge: "$600–$900",
  iplFaceSeries: "$1,100",
  coolpeelFaceSeries: "$3,900",
  dekaFaceSeries: "$5,800",
  iplExtraArea: "$120",
  co2ExtraArea: "$600",
  tattoo: "$250",
  spot: "$240",
  shaving: "$90",
} as const;

const p = laserPrices;

export const laserSeries = [
  { label: "IPL · Face only", amount: p.iplFaceSeries },
  { label: "CoolPeel · Face only", amount: p.coolpeelFaceSeries },
  { label: "DEKA · Face only", amount: p.dekaFaceSeries },
  { label: "IPL · Rella Photoglow", amount: "$1,500" },
  { label: "CoolPeel · Rella Renewal", amount: "$5,700" },
  { label: "DEKA · Rella Deep Resurfacing", amount: "$7,600" },
] as const;

export const seriesAreas =
  "Rella Photoglow, Rella Renewal and Rella Deep Resurfacing include the face, neck, décolletage and hands.";

export const extraAreaPricing = `To add the neck, décolletage or hands to one treatment, each area costs ${p.iplExtraArea} for IPL or ${p.co2ExtraArea} for CoolPeel or DEKA.`;

export const treatmentPriceRows = [
  { label: "IPL Full Face", amount: p.ipl },
  { label: "CO2 CoolPeel Full Face", amount: p.coolpeel },
  { label: "DEKA Advance CO2 · Full face", amount: p.deka },
  { label: "Hair removal · Small area", amount: p.hairSmall },
  { label: "Hair removal · Medium area", amount: p.hairMedium },
  { label: "Hair removal · Large area", amount: p.hairLarge },
  ...laserSeries.map(({ label, amount }) => ({
    label: label + " · 3 treatments",
    amount,
  })),
  { label: "Erbium resurfacing · Vacaville only", amount: "At consultation" },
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
      return [
        `Full face ${p.ipl}`,
        `3 full-face treatments ${p.iplFaceSeries}`,
      ];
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
    case "erbium":
      return city === "vacaville" ? ["Pricing at consultation"] : [];
  }
}
