import { usePageTitle } from "@/hooks/usePageTitle";
import Hero from "@/components/home/Hero";
import ImpactStats from "@/components/home/ImpactStats";
import FeaturedDonations from "@/components/home/FeaturedDonations";
import HowItWorks from "@/components/home/HowItWorks";
import AIRescue from "@/components/home/AIRescue";
import SDGImpact from "@/components/home/SDGImpact";

export default function HomePage() {
  usePageTitle(null);
  return (
    <>
      <Hero />
      <ImpactStats />
      <FeaturedDonations />
      <HowItWorks />
      <AIRescue />
      <SDGImpact />
    </>
  );
}
