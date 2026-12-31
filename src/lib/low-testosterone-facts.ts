/**
 * Canonical facts for the low testosterone / TRT page (/services/low-testosterone).
 *
 * Source of truth: Zachary Wagner, DO, Rella's owner and physician, on
 * December 17, 2026. Everything the page says about who you see, the order of
 * care, the deposit, and the clinics comes from here, so one test can hold the
 * page to these facts.
 *
 * Copy rules (keep them when editing):
 *  - One page for both clinics. Do not create Napa or Vacaville copies.
 *  - No treatment prices, doses, or product names. The only dollar amount on
 *    the page is the consultation deposit below.
 *  - Labs come first. Treatment is prescribed only if labs and an evaluation
 *    support it, and risks are discussed before anyone decides.
 *  - No outcome promises, "guaranteed", or "anti-aging" language.
 */

import type { BookingLocation } from "./booking-routes";

/** The provider who does the face-to-face visit. Name and role must match the /team roster. */
export const LOW_T_VISIT_PROVIDER = "Warda Harchaoui" as const;

/** The physician who directs care and ultimately writes any prescription. */
export const LOW_T_PRESCRIBER = "Zachary Wagner, DO" as const;

/** Applies to every hormone consult, not only low T (Zachary Wagner, DO, December 31, 2026). */
export const HORMONE_CONSULT_DEPOSIT = {
  amount: "$100",
  summary:
    "A $100 deposit reserves your consultation. It goes toward your treatment, and it's refundable if you aren't medically qualified or you decide not to go forward.",
} as const;

export const LOW_T_CLINICS: readonly BookingLocation[] = ["napa", "vacaville"] as const;
