import { LaserClinicPage } from "@/components/lasers/LaserClinicPage";
import { laserMetadata } from "@/lib/laser-pages";
import { withWebsiteSeo } from "@/lib/website-seo";

export default function NapaLaserPage() {
  return <LaserClinicPage city="napa" />;
}

export async function generateMetadata() {
  return withWebsiteSeo("/napa/laser", laserMetadata("napa"));
}
