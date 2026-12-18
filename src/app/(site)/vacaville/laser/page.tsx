import { LaserClinicPage } from "@/components/lasers/LaserClinicPage";
import { laserMetadata } from "@/lib/laser-pages";
import { withWebsiteSeo } from "@/lib/website-seo";

export default function VacavilleLaserPage() {
  return <LaserClinicPage city="vacaville" />;
}

export async function generateMetadata() {
  return withWebsiteSeo("/vacaville/laser", laserMetadata("vacaville"));
}
