import { describe, expect, it } from "vitest";
import { GIFT_CARD_STORE, GIFT_CODE, giftOfferActive, giftOfferPage } from "./shop";
import { readFileSync } from "node:fs";

describe("online gift cards", () => {
  it("uses the native Rella checkout and only lists the evergreen page in navigation", () => {
    expect(GIFT_CARD_STORE).toBe("https://www.blvd.me/experiencerella/gift-cards");
    expect(GIFT_CODE).toBe("RELLACHRISTMAS");
    for (const file of ["Header", "Footer"]) {
      expect(readFileSync("src/components/layout/" + file + ".tsx", "utf8")).toContain('"/gift-cards"');
    }
  });
  it("shows the promotion through 11:59 p.m. Pacific on Christmas regardless of visitor time zone", () => {
    expect(giftOfferActive(Date.parse("2026-12-22T07:59:59Z"))).toBe(false);
    expect(giftOfferActive(Date.parse("2026-12-22T08:00:00Z"))).toBe(true);
    expect(giftOfferActive(Date.parse("2026-12-26T07:59:59.999Z"))).toBe(true);
    expect(giftOfferActive(Date.parse("2026-12-26T08:00:00Z"))).toBe(false);
    expect(giftOfferActive(Date.parse("2027-12-25T18:00:00Z"))).toBe(false);
  });
  it("restricts the popup to the home and two clinic pages", () => {
    for (const eligible of ["/", "/locations/napa/", "/locations/vacaville"]) {
      expect(giftOfferPage(eligible)).toBe(true);
    }
    for (const excluded of [null, "", "/booking", "/contact", "/napa/botox", "/gift-cards", "/gift-cards/black-friday", "/privacy-policy", "/services", "/locations/napa/appointments"]) {
      expect(giftOfferPage(excluded)).toBe(false);
    }
  });
});
