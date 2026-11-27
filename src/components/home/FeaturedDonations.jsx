import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { donations } from "@/data/donations";
import DonationCard from "@/components/donations/DonationCard";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";

export default function FeaturedDonations() {
  const [lead, ...rest] = donations;

  return (
    <Section id="featured" tone="ivory">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading title="Ready to collect">
          Good food from kitchens and shops nearby. Each listing has a pickup window, so there is no guessing.
        </SectionHeading>
        <Link
          to="/explore"
          className="group inline-flex items-center gap-2 self-start rounded-sm font-semibold text-forest md:self-auto"
        >
          <span className="underline decoration-citrus decoration-2 underline-offset-[6px]">View all donations</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <DonationCard donation={lead} variant="featured" />
        {rest.map((donation) => (
          <DonationCard key={donation.id} donation={donation} variant="compact" />
        ))}
      </div>
    </Section>
  );
}
