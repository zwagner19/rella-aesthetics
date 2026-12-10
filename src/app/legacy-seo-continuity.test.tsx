import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { Header, navLinks } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { GET as getEvents } from "./(site)/events/route";
import GiveawayTermsPage, {
  metadata as giveawayMetadata,
} from "./(site)/giveaway-terms-and-conditions/page";
import NapaLocationPage from "./(site)/locations/napa/page";
import VacavilleLocationPage, {
  generateMetadata as getVacavilleMetadata,
} from "./(site)/locations/vacaville/page";
import PaymentPlansPage, {
  generateMetadata as getPaymentMetadata,
} from "./(site)/payment-plans/page";
import TermsPage, { metadata as termsMetadata } from "./(site)/terms/page";
import { GET as getUpcomingEvents } from "./(site)/upcoming-events/route";
import LegacyBookingConfirmationPage, {
  metadata as legacyBookingMetadata,
} from "./(site)/wpbc-booking-received/page";
import { GET as getLocationsKml } from "./locations.kml/route";

vi.mock("@/lib/website-seo", () => ({ withWebsiteSeo: (_path: string, defaults: unknown) => Promise.resolve(defaults) }));

describe("preserved public records", () => {
  it("keeps legal terms canonical and aligned with the current cancellation policy", () => {
    const html = renderToStaticMarkup(<TermsPage />);

    expect(termsMetadata.alternates?.canonical).toBe("/terms");
    expect(html).toContain("at least 48 hours");
    expect(html).toContain('href="/cancellation-policy"');
    expect(html).toContain("info@experiencerella.com");
    expect(html).not.toContain("24 hours");
  });

  it("keeps the published giveaway terms at a noindex canonical route", () => {
    const html = renderToStaticMarkup(<GiveawayTermsPage />);

    expect(giveawayMetadata.alternates?.canonical).toBe("/giveaway-terms-and-conditions");
    expect(giveawayMetadata.robots).toEqual({ index: false, follow: true });
    expect(html).toContain("The promotion begins on [10/5/24]");
    expect(html).toContain("12 HydraFacials (one per month for a year)");
    expect(html).toContain("B12 Shots for Life (2 Winners)");
    expect(html).toContain("up to 50 units every 3 months");
  });

  it("restores the primary Payment Plans destination and Cherry information", async () => {
    const html = renderToStaticMarkup(<PaymentPlansPage />);

    expect((await getPaymentMetadata()).alternates?.canonical).toBe("/payment-plans");
    expect(html).toContain("Payment Plans");
    expect(html).toContain("Cherry Financing");
    expect(html).toContain('id="all"');
  });

  it("keeps the old booking-received path helpful without starting a new booking", () => {
    const html = renderToStaticMarkup(<LegacyBookingConfirmationPage />);

    expect(legacyBookingMetadata.alternates?.canonical).toBe("/wpbc-booking-received");
    expect(legacyBookingMetadata.robots).toEqual({ index: false, follow: true });
    expect(html).toContain("previous booking system");
    expect(html).toContain('href="/contact"');
    expect(html).not.toMatch(/book\.experiencerella\.com|href="\/booking"/);
  });

  it("preserves the two-location KML endpoint", async () => {
    const response = getLocationsKml();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/vnd.google-earth.kml+xml");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, follow");
    expect(body).toContain("542 Main St, Vacaville, CA 95688");
    expect(body).toContain("1541 3rd St, Napa, CA 94559");
  });
});

describe("retired event URLs", () => {
  it.each([
    ["/events", getEvents],
    ["/upcoming-events", getUpcomingEvents],
  ])("returns an explicit 410 for %s", (_path, handler) => {
    const response = handler();

    expect(response.status).toBe(410);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("cache-control")).toContain("s-maxage");
  });
});

describe("internal SEO navigation", () => {
  it("keeps launch navigation free of hidden About, Payment Plans, and Private Parties links", () => {
    const header = renderToStaticMarkup(<Header />);
    const mobile = renderToStaticMarkup(
      <MobileNav links={navLinks} isOpen onClose={() => undefined} />,
    );
    const footer = renderToStaticMarkup(<Footer />);

    // Desktop and mobile both use one Services link. Category pages stay off the chrome.
    expect(header).toContain('href="/services"');
    expect(header).toContain(">Services<");
    expect(header).not.toContain('href="/about"');
    expect(header).not.toContain('href="/payment-plans"');
    expect(header).not.toContain('href="/private-parties"');
    expect(header).not.toContain('href="/membership"');
    expect(header).not.toContain('href="/gallery"');
    expect(header).not.toContain('href="/services/injectables"');
    expect(mobile).toContain('href="/services"');
    expect(mobile).toContain(">Services<");
    expect(mobile).not.toContain('href="/about"');
    expect(mobile).toContain('href="/team"');
    expect(mobile).not.toContain('href="/services/injectables"');
    expect(mobile).not.toContain('href="/services/skin"');
    expect(mobile).not.toContain('href="/services/lasers"');
    expect(mobile).not.toContain('href="/services/iv-hydration"');
    expect(mobile).not.toContain('href="/services/weight-loss"');
    expect(mobile).not.toContain('href="/membership"');
    expect(mobile).not.toContain('href="/gallery"');
    expect(footer).toContain('href="/contact"');
    expect(footer).toContain("Book Online");
    expect(footer).toContain("Flexible payment plans available for qualifying clients.");
    expect(footer).not.toContain('href="/services"');
    expect(footer).not.toContain('href="/about"');
    expect(footer).not.toContain('href="/team"');
    expect(footer).not.toContain('href="/gallery"');
    expect(footer).not.toContain('href="/membership"');
    expect(footer).not.toContain('href="/payment-plans"');
    expect(footer).not.toContain('href="/private-parties"');
    expect(footer).not.toContain('href="/services/injectables"');
    expect(mobile).not.toContain('href="/payment-plans"');
    expect(mobile).not.toContain('href="/private-parties"');
    expect(header).not.toContain('href="/blog"');
    expect(mobile).not.toContain('href="/blog"');
    expect(footer).not.toContain('href="/blog"');
    expect(mobile).not.toContain(">Education<");
    expect(footer).not.toContain(">Education<");
  });

  it("links Napa House offerings to the approved local treatment pages", () => {
    const html = renderToStaticMarkup(<NapaLocationPage />);

    expect(html).toContain("Injectables");
    expect(html).toContain("Skin");
    expect(html).toContain("Lasers");
    expect(html).toContain("Wellness");
    expect(html).toContain(">Weight<");
    expect(html).not.toContain('href="/services/injectables"');
    expect(html).not.toContain('href="/services/skin"');
    expect(html).not.toContain('href="/services/lasers"');
    expect(html).not.toContain('href="/services/iv-hydration"');
    expect(html).not.toContain('href="/services/weight-loss"');
    expect(html).toContain('href="/napa/botox"');
    expect(html).toContain('href="/napa/facials"');
    expect(html).toContain('href="/napa/microneedling"');
    expect(html).toContain('href="/napa/hydrafacial"');
    expect(html).not.toContain('href="/napa/hydrafacial/"');
    expect(html).toContain('href="/napa/laser/"');
  });

  it("links Vacaville care categories to the approved local treatment pages", () => {
    const html = renderToStaticMarkup(<VacavilleLocationPage />);

    expect(html).toContain("Botox &amp; Dysport");
    expect(html).toContain("Facials");
    expect(html).toContain("Lasers");
    expect(html).toContain("Wellness");
    expect(html).toContain(">Weight<");
    expect(html).toContain("542 Main St");
    expect(html).toContain("https://maps.google.com/?q=542+Main+St+Vacaville+CA+95688");
    expect(html).toContain("Book Vacaville");

    for (const slug of [
      "botox", "filler", "facials", "chemical-peels", "laser", "hydrafacial", "microneedling",
    ]) {
      expect(html).toContain(`href="/vacaville/${slug}"`);
    }
    expect(html).toContain("Treatments in Vacaville");
    for (const href of ["/services/lip-filler", "/services/co2-laser"]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).not.toContain('href="/services/hormone-peptide-therapy"');
    expect(html).not.toContain('href="/napa/');
  });

  it("links Napa House to every Napa treatment page without Vacaville pages", () => {
    const html = renderToStaticMarkup(<NapaLocationPage />);

    expect(html).toContain("Treatments at Napa House");
    for (const href of [
      "/napa/botox", "/napa/filler/", "/napa/hydrafacial", "/napa/microneedling", "/napa/laser/",
      "/napa/hyperhidrosis/", "/services/lip-filler", "/napa/chemical-peel", "/services/co2-laser",
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).not.toContain('href="/services/hormone-peptide-therapy"');
    expect(html).not.toContain('href="/vacaville/');
  });

  it("lets the root title template add the brand only once", async () => {
    expect((await getVacavilleMetadata()).title).toBe("Vacaville Med Spa | Hours, Address & Booking");
  });
});
