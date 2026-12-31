import { withWebsiteSeo } from "@/lib/website-seo";
import type { Metadata } from "next";
import { LasersCategoryPage } from "@/components/pages/LasersCategoryPage";

const defaultMetadata: Metadata = {
  title: "Laser Treatment Finder | Napa & Vacaville",
  description:
    "Compare IPL, hair removal and resurfacing by clinic, concern and recovery time. See options to discuss at a laser consult in Napa or Vacaville.",
  alternates: { canonical: "/services/lasers" },
};

export default function LasersCategoryRoute() {
  return <LasersCategoryPage />;
}

export async function generateMetadata(): Promise<Metadata> {
  return withWebsiteSeo("/services/lasers", defaultMetadata);
}
