/**
 * Canonical facts for the Vacaville IV therapy page (/vacaville/iv-therapy).
 *
 * Source of truth: Rella Vacaville's Boulevard IV menu, confirmed by the owner
 * on December 12, 2026. Every drip, add-on, and injection name and price the
 * page shows comes from here, so one test can hold the page to this menu.
 *
 * Drip names are Rella's menu names only. They are not descriptions of an
 * outcome, and the page must never restate them as an effect or promise.
 * No booking deposit is listed: the shared IV booking path has none on record.
 */

export interface IvMenuItem {
  readonly name: string;
  readonly price: string;
}

export const VACAVILLE_IV_DRIPS: readonly IvMenuItem[] = [
  { name: "Myers' Cocktail", price: "$240" },
  { name: "Hangover Cure", price: "$300" },
  { name: "Immunity Blend", price: "$270" },
  { name: "Beauty/Glow Blend", price: "$300" },
  { name: "Migraine/Pain Relief", price: "$360" },
  { name: "NAD+ Therapy", price: "$360" },
] as const;

export const VACAVILLE_IV_ADD_ONS: readonly IvMenuItem[] = [
  { name: "Dexamethasone/Ketorolac Tromethamine", price: "$50" },
] as const;

export const VACAVILLE_IV_INJECTIONS: readonly IvMenuItem[] = [
  { name: "B-12", price: "$35" },
  { name: "Vitamin D", price: "$35" },
  { name: "B-Complex", price: "$60" },
  { name: "Glutathione", price: "$60" },
  { name: "Lipo-B/Lipo-C (MIC)", price: "$35" },
  { name: "NAD+ injection", price: "$120" },
] as const;

/** Every menu name, for tests that must ignore names when scanning copy for claims. */
export const VACAVILLE_IV_MENU_NAMES: readonly string[] = [
  ...VACAVILLE_IV_DRIPS,
  ...VACAVILLE_IV_ADD_ONS,
  ...VACAVILLE_IV_INJECTIONS,
].map((item) => item.name);
