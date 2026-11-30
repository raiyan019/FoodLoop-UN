import { Clock, MapPin, Package, Store } from "lucide-react";
import { formatPickup } from "@/lib/listingUtils";
import { getAvailability } from "@/lib/requestUtils";
import Badge from "@/components/ui/Badge";
import UrgencyBadge from "@/components/explore/UrgencyBadge";
import Fact from "./Fact";

/**
 * Right-hand card: the key facts, then whatever `action` the page provides for this viewer
 * (the donor's own panel, a receiver's request panel, or an explanatory note).
 */
export default function DonationInfoCard({ listing, action }) {
  const availability = getAvailability(listing);

  return (
    <div className="rounded-card border border-forest/10 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap gap-2">
        <Badge>{listing.category}</Badge>
        <UrgencyBadge listing={listing} surface="light" />
      </div>

      <h1 className="mt-5 text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.02] tracking-[-0.02em] text-forest [overflow-wrap:anywhere]">
        {listing.title}
      </h1>

      <dl className="mt-7 divide-y divide-forest/10">
        <Fact icon={Store} label="Donor">
          {listing.donor}
          <span className="mt-0.5 block text-sm font-normal text-ink/70">{listing.donorType}</span>
        </Fact>
        <Fact icon={Package} label="Quantity available">
          {listing.quantity}
          {listing.quantityReserved > 0 && (
            <span className="mt-0.5 block text-sm font-normal text-ink/70">of {listing.quantityTotal} originally</span>
          )}
        </Fact>
        <Fact icon={MapPin} label="Pickup location">
          {listing.area}
          {listing.distanceKm != null && (
            <span className="mt-0.5 block text-sm font-normal text-ink/70">{listing.distanceKm} km away</span>
          )}
        </Fact>
        <Fact icon={Clock} label="Pickup deadline">
          {formatPickup(listing)}
        </Fact>
        <div className="flex items-center gap-3.5 py-3.5 last:pb-0">
          <span className="relative ml-1.5 mr-1 flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-fresh" />
          </span>
          <div>
            <dt className="text-sm text-ink/65">Availability</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {availability.label}
              {availability.note && <span className="font-normal text-ink/70">, {availability.note.toLowerCase()}</span>}
            </dd>
          </div>
        </div>
      </dl>

      {action && <div className="mt-7 border-t border-forest/10 pt-7">{action}</div>}
    </div>
  );
}
