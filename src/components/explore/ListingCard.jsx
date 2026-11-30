import { Link, useLocation } from "react-router-dom";
import { Clock, MapPin, Package } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FoodImage from "@/components/ui/FoodImage";
import { formatPickup } from "@/lib/listingUtils";
import UrgencyBadge from "./UrgencyBadge";

/**
 * Explore grid card. The "View Details" button is the card's single link (stretched over the
 * whole card), and it passes the current filters along so "Back to listings" restores them.
 * `from` overrides that (used by Similar donations so Back still leads to the Explore view).
 */
export default function ListingCard({ listing, from }) {
  const location = useLocation();
  const { id, title, donor, donorType, category, quantity, area, distanceKm, image, imageAlt } = listing;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-forest/10 bg-white transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-forest/30 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-forest">
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <FoodImage src={image} alt={imageAlt} className="h-full w-full" />
        <Badge tone="onImage" className="absolute left-4 top-4">
          {category}
        </Badge>
        <UrgencyBadge listing={listing} className="absolute right-4 top-4" />
        {listing.isSample && (
          <span className="absolute bottom-4 left-4 rounded-full bg-ink/75 px-3 py-1 text-xs font-semibold text-ivory">
            Sample listing
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-[1.75rem] leading-[1.1] text-forest">{title}</h3>
        <p className="mt-2 text-[0.95rem] text-ink/70">
          <span className="font-semibold text-ink">{donor}</span>, {donorType.toLowerCase()}
        </p>

        <dl className="mt-5 space-y-2 text-sm text-ink/75">
          <div className="flex items-center gap-2.5">
            <dt className="sr-only">Quantity</dt>
            <Package className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <dd>{quantity}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt className="sr-only">Location</dt>
            <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <dd>{distanceKm != null ? `${area}, ${distanceKm} km away` : area}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt className="sr-only">Pick up by</dt>
            <Clock className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <dd>Pick up by {formatPickup(listing)}</dd>
          </div>
        </dl>

        <div className="mt-auto pt-6">
          <Button
            to={`/donations/${id}`}
            state={{ from: from ?? location.pathname + location.search }}
            variant="outline"
            className="w-full after:absolute after:inset-0 after:content-[''] group-hover:border-forest focus-visible:outline-none"
          >
            View Details
            <span className="sr-only"> for {title}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
