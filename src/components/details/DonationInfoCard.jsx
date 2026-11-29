import { Clock, MapPin, Package, Store } from "lucide-react";
import { formatPickup } from "@/lib/listingUtils";
import { getAvailability } from "@/lib/requestUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import UrgencyBadge from "@/components/explore/UrgencyBadge";
import Fact from "./Fact";
import RequestStatusPanel from "./RequestStatusPanel";

/** Right-hand card: key facts, then either the Request button or the live request status. */
export default function DonationInfoCard({ listing, request, onRequest, onAdvance, onCancel }) {
  const availability = getAvailability(listing);

  return (
    <div className="rounded-card border border-forest/10 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap gap-2">
        <Badge>{listing.category}</Badge>
        <UrgencyBadge listing={listing} surface="light" />
      </div>

      <h1 className="mt-5 text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.02] tracking-[-0.02em] text-forest">
        {listing.title}
      </h1>

      <dl className="mt-7 divide-y divide-forest/10">
        <Fact icon={Store} label="Donor">
          {listing.donor}
          <span className="mt-0.5 block text-sm font-normal text-ink/70">{listing.donorType}</span>
        </Fact>
        <Fact icon={Package} label="Quantity available">
          {listing.quantity}
        </Fact>
        <Fact icon={MapPin} label="Pickup location">
          {listing.area}
          <span className="mt-0.5 block text-sm font-normal text-ink/70">{listing.distanceKm} km away</span>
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
              <span className="font-normal text-ink/70">, {availability.note.toLowerCase()}</span>
            </dd>
          </div>
        </div>
      </dl>

      <div className="mt-7 border-t border-forest/10 pt-7">
        {request ? (
          <RequestStatusPanel listing={listing} request={request} onAdvance={onAdvance} onCancel={onCancel} />
        ) : (
          <>
            <Button variant="accent" size="lg" onClick={onRequest} className="w-full">
              Request Donation
            </Button>
            <p className="mt-3 text-center text-sm text-ink/65">Demo: requests are not sent to donors yet.</p>
          </>
        )}
      </div>
    </div>
  );
}
