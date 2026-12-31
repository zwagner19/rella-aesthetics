import Link from "next/link";
import { BookTrigger } from "@/components/guided-booking/BookTrigger";
import { ClinicLocationPhoto } from "@/components/home/ClinicLocationPhoto";
import { HOME_LOCATION_VISUALS } from "@/components/home/home-location-visuals";
import { bookingMenuSearch, type BookingLocation } from "@/lib/booking-routes";
import { LASER_CONSULT, LASER_CHANGES } from "@/lib/lasers-category";
import { NAPA_LASER_HREF } from "@/lib/laser-pages";
import { locations } from "@/lib/data";

const napaTreatmentLabels: Partial<Record<string, string>> = {
  "chemical-peels": "Peels at Napa House",
  microneedling: "Microneedling in Napa",
};

const localTreatmentPages: Record<string, Partial<Record<BookingLocation, string>>> = {
  "chemical-peels": { vacaville: "/vacaville/chemical-peels", napa: "/napa/chemical-peel" },
  facials: { vacaville: "/vacaville/facials", napa: "/napa/facials" },
  hydrafacial: { vacaville: "/vacaville/hydrafacial", napa: "/napa/hydrafacial" },
  "iv-hydration": { vacaville: "/vacaville/iv-therapy" },
  "laser-treatments": { vacaville: "/vacaville/laser" },
  microneedling: { vacaville: "/vacaville/microneedling", napa: "/napa/microneedling" },
};
// Keep the existing consultation shortcut separate from multi-option treatment menus.
const wordpressNapaTreatmentPages: Record<string, string> = {
  "laser-treatments": NAPA_LASER_HREF,
};

interface TreatmentLocationsProps {
  id: string;
  serviceSlug: string;
  availableLocations: readonly BookingLocation[];
  bookingHrefFor: (location: BookingLocation) => string;
  callAssisted?: boolean;
  phoneHref?: string;
}

export function TreatmentLocations({
  id,
  serviceSlug,
  availableLocations,
  bookingHrefFor,
  callAssisted = false,
  phoneHref = "tel:+17073582928",
}: TreatmentLocationsProps) {
  const visuals = HOME_LOCATION_VISUALS.filter((visual) =>
    availableLocations.includes(visual.slug),
  );

  const dual = availableLocations.length > 1;
  const laser = serviceSlug === "laser-treatments";

  return (
    <section
      className="rella-site-reveal border-t border-rule/50 bg-ivory py-24 md:py-32"
      {...(laser ? { id: "laser-clinics", style: { scrollMarginTop: "6rem" } } : {})}
      aria-labelledby={id}
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-8 lg:px-12">
        <p className="rella-editorial-eyebrow mb-5">
          {dual ? "Two houses. One standard of care." : "Where we see you."}
        </p>
        <h2
          id={id}
          className="mb-6 max-w-[18ch] text-[clamp(1.85rem,4vw,3.1rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink"
        >
          {dual
            ? "Vacaville · Napa House"
            : availableLocations[0] === "napa"
              ? "Napa House"
              : "Vacaville"}
        </h2>
        <p className="mb-16 max-w-[32rem] text-base font-light leading-relaxed text-silver md:text-lg">
          {laser ? LASER_CONSULT + " " + LASER_CHANGES : callAssisted
            ? "Call to confirm IV availability at your preferred house — quiet rooms, familiar faces, the same standard of care."
            : dual
              ? "Quiet rooms, familiar faces, and the same thoughtful consult wherever you book."
              : "Quiet rooms, familiar faces, and a thoughtful consult at this house."}
        </p>

        <div
          className={`grid gap-16 ${dual ? "lg:grid-cols-2 lg:gap-0" : "max-w-xl"}`}
        >
          {visuals.map((visual, index) => {
            const location = locations[visual.slug];
            const detailsHref = localTreatmentPages[serviceSlug]?.[visual.slug];
            const wordpressHref = visual.slug === "napa" ? wordpressNapaTreatmentPages[serviceSlug] : undefined;
            const locationName = visual.slug === "napa" ? "Napa House" : "Vacaville";
            return (
              <article
                key={visual.slug}
                className={
                  dual
                    ? index === 0
                      ? "lg:border-r lg:border-rule lg:pr-12"
                      : "lg:pl-12"
                    : undefined
                }
              >
                <ClinicLocationPhoto
                  visual={visual}
                  sizes={dual ? "(min-width: 1024px) 45vw, 100vw" : "100vw"}
                />
                <h3 className="text-2xl font-medium tracking-[-0.01em] text-ink">
                  {wordpressHref ? (
                    <a href={wordpressHref}>{locationName}</a>
                  ) : detailsHref ? (
                    <Link href={detailsHref}>
                      {visual.slug === "napa" ? (napaTreatmentLabels[serviceSlug] ?? locationName) : locationName}
                    </Link>
                  ) : locationName}
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-silver">
                  {location.address}
                  <br />
                  {location.city}, {location.state} {location.zip}
                  {laser && <><br />{location.hours.join(" · ")}</>}
                </p>
                {laser && (
                  <p className="mt-3 text-sm underline underline-offset-4">
                    <Link href={visual.slug === "napa" ? NAPA_LASER_HREF : "/vacaville/laser"}>{locationName} laser services and directions</Link>
                  </p>
                )}
                {callAssisted ? (
                  <Link
                    href={phoneHref}
                    className="mt-7 inline-flex text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-ink underline-offset-4 hover:text-rose hover:underline"
                    data-cta="phone"
                  >
                    Call about availability
                  </Link>
                ) : bookingMenuSearch(serviceSlug) || (visual.slug === "napa" && serviceSlug === "microneedling") ? (
                  <BookTrigger
                    intent={{ location: visual.slug, service: serviceSlug }}
                    className="mt-7 inline-flex text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-ink underline-offset-4 hover:text-rose hover:underline"
                    data-cta="service-booking"
                    data-location={visual.slug}
                  >
                    Book in {visual.slug === "napa" ? "Napa" : "Vacaville"}
                  </BookTrigger>
                ) : (
                  <Link
                    href={bookingHrefFor(visual.slug)}
                    className="mt-7 inline-flex text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-ink underline-offset-4 hover:text-rose hover:underline"
                    data-cta="service-booking"
                    data-location={visual.slug}
                  >
                    Book in {visual.slug === "napa" ? "Napa" : "Vacaville"}
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
