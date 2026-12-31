import Link from "next/link";
import { LASER_CLINICS } from "@/lib/lasers-category";
import { FaqSchema } from "@/components/blocks/FaqAccordion";
import { TreatmentApproach } from "@/components/treatments/TreatmentApproach";
import { TreatmentExperience } from "@/components/treatments/TreatmentExperience";
import { TreatmentFaq } from "@/components/treatments/TreatmentFaq";
import { TreatmentFinalCta } from "@/components/treatments/TreatmentFinalCta";
import { TreatmentFocus } from "@/components/treatments/TreatmentFocus";
import { TreatmentGlance } from "@/components/treatments/TreatmentGlance";
import { TreatmentHero } from "@/components/treatments/TreatmentHero";
import { TreatmentIntro } from "@/components/treatments/TreatmentIntro";
import { TreatmentLocations } from "@/components/treatments/TreatmentLocations";
import { TreatmentPricing } from "@/components/treatments/TreatmentPricing";
import { TreatmentResults } from "@/components/treatments/TreatmentResults";
import {
  bookingMenuSearch,
  type BookingLocation,
  resolveBookingHref,
} from "@/lib/booking-routes";
import type { ServicePageData } from "@/lib/service-data";
import {
  matchingTreatmentResults,
  resolveTreatmentLocations,
  type TreatmentEditorialConfig,
} from "@/lib/treatment-editorial";

const RELLA_PHONE_HREF = "tel:+17073582928";

interface EditorialTreatmentPageProps {
  service: ServicePageData;
  editorial: TreatmentEditorialConfig;
}

export function EditorialTreatmentPage({
  service,
  editorial,
}: EditorialTreatmentPageProps) {
  const availableLocations = resolveTreatmentLocations(service);
  const soleLocation =
    availableLocations.length === 1 ? availableLocations[0] : undefined;
  const callAssisted = Boolean(editorial.callAssisted);
  const laser = service.slug === "laser-treatments";
  const ctaKind = laser ? "laser-clinics" : callAssisted ? "phone" : "service-booking";
  const primaryHref = laser ? "#laser-clinics" : callAssisted
    ? RELLA_PHONE_HREF
    : resolveBookingHref({
        location: soleLocation,
        service: service.slug,
      });
  const menuIntent = ctaKind === "service-booking" && bookingMenuSearch(service.slug)
    ? { location: soleLocation, service: service.slug } : undefined;
  const primaryLabel = laser ? "Choose your clinic" : callAssisted
    ? "Call About IV Hydration"
    : service.slug === "iv-hydration"
      ? "Book IV Hydration"
      : "Book a consultation";

  const results = matchingTreatmentResults(editorial.resultMatch);
  const showResultsSection = Boolean(editorial.resultsHeading);
  const imageFirst =
    editorial.architecture === "device" || editorial.architecture === "wellness";
  const showMembershipLink = editorial.architecture === "injectable";

  const bookingHrefFor = (location: BookingLocation) =>
    laser ? LASER_CLINICS[location].booking : resolveBookingHref({ location, service: service.slug });

  const prefix = service.slug;

  return (
    <>
      <FaqSchema items={service.faq} />

      <TreatmentHero
        eyebrow={service.heroEyebrow}
        title={service.heroTitle}
        feelLine={editorial.heroFeelLine}
        image={service.image}
        imageAlt={service.imageAlt}
        menuIntent={menuIntent}
        ctaHref={primaryHref}
        ctaLabel={primaryLabel}
        ctaKind={ctaKind}
      />

      <TreatmentIntro
        id={`${prefix}-intro-heading`}
        headline={editorial.introHeadline}
        body={service.whatItIs.body}
      />

      {laser && (
        <div className="mx-auto flex max-w-[1120px] flex-wrap justify-center gap-6 px-6 pb-10 text-sm font-medium text-ink underline underline-offset-4">
          <Link href="/services/lasers#explore-by-concern">Explore the Laser Treatment Finder</Link>
          <Link href="/services/co2-laser">Compare CoolPeel and deeper CO2 resurfacing</Link>
        </div>
      )}

      <TreatmentGlance
        id={`${prefix}-glance-heading`}
        items={editorial.glance}
      />

      <TreatmentFocus
        id={`${prefix}-focus-heading`}
        eyebrow={editorial.focusEyebrow}
        heading={editorial.focusHeading}
        body={service.whoItsFor.body}
        items={service.whoItsFor.bullets}
        image={editorial.focusImage}
        imageAlt={editorial.focusImageAlt}
        imageFirst={imageFirst}
      />

      <TreatmentApproach
        id={`${prefix}-approach-heading`}
        headline={editorial.approachHeadline}
        lead={editorial.approachLead}
        body={editorial.approachBody}
      />

      <TreatmentExperience
        id={`${prefix}-experience-heading`}
        heading={editorial.experienceHeading}
        steps={editorial.experienceSteps}
      />

      {showResultsSection && (!laser || results.length > 0) && editorial.resultsHeading && editorial.resultsBody ? (
        <TreatmentResults
          id={`${prefix}-results-heading`}
          heading={editorial.resultsHeading}
          body={editorial.resultsBody}
          results={results}
          assetNeededNote={laser ? "" : `Layout reserved for verified ${service.title} before-and-after photography. ASSET NEEDED — approved patient assets are required before this gallery can publish.`}
        />
      ) : null}

      <TreatmentPricing
        id={`${prefix}-pricing-heading`}
        body={service.pricing.body}
        note={service.pricing.note}
        rows={editorial.pricingRows}
        showMembershipLink={showMembershipLink}
      />

      <TreatmentLocations
        id={`${prefix}-locations-heading`}
        serviceSlug={service.slug}
        availableLocations={availableLocations}
        bookingHrefFor={bookingHrefFor}
        callAssisted={callAssisted}
        phoneHref={RELLA_PHONE_HREF}
      />

      <TreatmentFaq
        id={`${prefix}-faq-heading`}
        title={`${service.title} FAQ`}
        items={service.faq}
      />

      <TreatmentFinalCta
        id={`${prefix}-final-cta-heading`}
        body={editorial.finalCtaBody}
        menuIntent={menuIntent}
        ctaHref={primaryHref}
        ctaLabel={primaryLabel}
        ctaKind={ctaKind}
      />
    </>
  );
}
