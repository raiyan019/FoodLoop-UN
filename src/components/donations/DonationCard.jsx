import { Link } from "react-router-dom";
import { Clock, MapPin, Package } from "lucide-react";
import { cn } from "@/lib/cn";
import Badge from "@/components/ui/Badge";
import FoodImage from "@/components/ui/FoodImage";

/**
 * Reusable donation card.
 * variant="featured": tall, image-led (homepage lead card)
 * variant="compact":  horizontal on >=sm (lists, sidebars, Explore grid later)
 * The whole card is one link via a stretched ::after on the title link.
 */
export default function DonationCard({ donation, variant = "compact" }) {
  const featured = variant === "featured";
  const { id, title, donor, donorType, category, quantity, distanceKm, area, pickupBy, urgent, dietary, image, imageAlt } =
    donation;

  return (
    <article
      className={cn(
        "group relative flex overflow-hidden rounded-card border border-forest/10 bg-white transition-[border-color,box-shadow] duration-200",
        "hover:border-forest/30 hover:shadow-lift",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-forest",
        featured ? "flex-col lg:row-span-2" : "flex-col sm:flex-row",
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden",
          featured
            ? "aspect-[4/3] lg:aspect-auto lg:min-h-[24rem] lg:flex-1"
            : "aspect-[16/10] sm:aspect-auto sm:w-[42%] sm:shrink-0",
        )}
      >
        <FoodImage src={image} alt={imageAlt} className="absolute inset-0 h-full w-full" />
        <Badge tone="onImage" className="absolute left-4 top-4">
          {category}
        </Badge>
      </div>

      <div className={cn("flex flex-col", featured ? "p-6 sm:p-8" : "flex-1 p-5 sm:p-6")}>
        {urgent && (
          <Badge tone="urgent" className="mb-4 self-start">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Collect today
          </Badge>
        )}

        <h3 className={cn("leading-[1.1] text-forest", featured ? "text-4xl" : "text-[1.7rem]")}>
          <Link
            to={`/donations/${id}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {title}
          </Link>
        </h3>

        <p className="mt-3 text-[0.95rem] text-ink/70">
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
            <dd>
              {distanceKm} km away, {area}
            </dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt className="sr-only">Pick up by</dt>
            <Clock className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <dd>Pick up by {pickupBy}</dd>
          </div>
        </dl>

        <ul className="mt-auto flex flex-wrap gap-2 pt-6" aria-label="Dietary information">
          {dietary.map((tag) => (
            <li key={tag}>
              <Badge>{tag}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
