import Link from "next/link";
import { BookTrigger } from "@/components/guided-booking/BookTrigger";
import type { BookingIntent } from "@/lib/booking-routes";

export interface TreatmentActionProps {
  ctaHref: string;
  ctaLabel: string;
  ctaKind: "service-booking" | "phone" | "laser-clinics";
  menuIntent?: BookingIntent;
}

export function TreatmentAction({ ctaHref, ctaLabel, ctaKind, menuIntent }: TreatmentActionProps) {
  const className = "rella-cta-rect rella-cta-rect--filled mt-12";
  return menuIntent ? (
    <BookTrigger intent={menuIntent} className={className} data-cta={ctaKind}>
      {ctaLabel}
    </BookTrigger>
  ) : (
    <Link
      href={ctaHref}
      prefetch={ctaKind === "laser-clinics" ? false : undefined}
      className={className}
      data-cta={ctaKind}
    >
      {ctaLabel}
    </Link>
  );
}
