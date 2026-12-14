import type { LaserClinic, LaserToolId } from "./lasers-category";

// Checked Dec 13, 2026. Use the treatment menu for quotes. A booking
// entry is not a package total. Keep variable and conflicting prices
// off the page and scope the Napa menu's series to that clinic.
export const laserPrices = {
  ipl: "$420",
  coolpeel: "$1,440",
  deka: "$2,160",
  phoenix: "$2,400",
  hairSmall: "$180",
  hairOther: "Ask for a quote",
  tattoo: "$250",
  spot: "$240",
  shaving: "$90",
} as const;

const p = laserPrices;

export const treatmentPriceRows = [
  { label: "IPL Full Face", amount: p.ipl },
  { label: "CO2 CoolPeel Full Face", amount: p.coolpeel },
  { label: "DEKA Advance CO2 · Full face", amount: p.deka },
  { label: "Hair removal · Small area", amount: p.hairSmall },
  { label: "Hair removal · Medium or large area", amount: p.hairOther },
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
      return [`Full face ${p.ipl}`];
    case "lhr":
      return [
        `Small ${p.hairSmall}`,
        `Medium or large · ${p.hairOther}`,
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

export const napaSeries = [
  { label: "CoolPeel · Face only", amount: "$3,900" },
  { label: "DEKA · Face only", amount: "$5,800" },
  { label: "IPL · Rella Photoglow", amount: "$1,500" },
  { label: "CoolPeel · Rella Renewal", amount: "$5,700" },
  { label: "DEKA · Rella Deep Resurfacing", amount: "$7,600" },
] as const;
