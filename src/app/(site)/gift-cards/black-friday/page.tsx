import type { Metadata } from "next";
import { BlackFridayLanding } from "@/components/gift-cards/BlackFridayLanding";
import Link from "next/link";
import { promoWindowState, blackFridayCheckoutMode, blackFridayDeepLink, boulevardWidgetCheckoutEnabled } from "@/lib/gift-cards/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Black Friday Gift Cards",
  description:
    "Find the current Rella gift card options for Napa and Vacaville.",
  alternates: { canonical: "/gift-cards/black-friday" },
  robots: { index: false, follow: false },
};

export default async function BlackFridayGiftCardsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (promoWindowState() === "closed") {
    return (
      <section className="mx-auto max-w-[720px] px-6 py-20 text-center">
        <h1 className="text-4xl font-medium tracking-[-0.03em] text-ink">The Black Friday sale has ended</h1>
        <p className="mt-5 text-silver">You can still buy a Rella gift card for Napa or Vacaville.</p>
        <Link className="rella-cta-rect rella-cta-rect--ghost mt-7" href="/gift-cards">Shop gift cards</Link>
      </section>
    );
  }
  return <BlackFridayLanding checkout={blackFridayCheckoutMode()} widgetFallback={boulevardWidgetCheckoutEnabled()}
    initialSelection={blackFridayDeepLink(await searchParams)} />;
}
