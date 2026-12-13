import { LaserClinicPage } from "@/components/lasers/LaserClinicPage";
import { laserMetadata, requireLaserReview } from "@/lib/laser-pages";

export function generateMetadata() {
  requireLaserReview();
  return laserMetadata("napa");
}

export default function NapaLaserPreview() {
  requireLaserReview();
  return <LaserClinicPage city="napa" />;
}
