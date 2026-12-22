// The public gift card store is separate from the retired Black Friday flow.
export const GIFT_CARD_STORE = "https://www.blvd.me/experiencerella/gift-cards";
export const GIFT_CODE = "RELLACHRISTMAS";
export const GIFT_DEADLINE = "December 25 at 11:59 p.m. Pacific";
export const OFFER_END = Date.parse("2026-12-26T00:00:00-08:00");
const OFFER_START = Date.parse("2026-12-22T00:00:00-08:00");

export function giftOfferActive(now: number) {
  return now >= OFFER_START && now < OFFER_END;
}

export function giftOfferPage(path: string | null) {
  if (!path) return false;
  return ["/", "/locations/napa", "/locations/vacaville"].includes(path.replace(/\/$/, "") || "/");
}
