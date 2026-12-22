import type { Metadata } from "next";
import { GiftShop } from "@/components/gift-cards/GiftShop";

export const metadata: Metadata = {
  title: "Gift Cards | Napa & Vacaville",
  description: "Give a Rella Aesthetics gift card. Choose Napa or Vacaville and buy online through Boulevard.",
  alternates: { canonical: "/gift-cards" },
};

export default function GiftCardsPage() {
  return <GiftShop />;
}
