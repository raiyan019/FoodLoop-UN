import { Link, useLocation, useParams } from "react-router-dom";
import { CalendarClock, ChevronLeft, Clock, MapPin, Package, ShieldCheck, Thermometer, Timer, Wheat } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { getListing } from "@/data/listings";
import { formatListedAgo, formatPickup } from "@/lib/listingUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import FoodImage from "@/components/ui/FoodImage";
import UrgencyBadge from "@/components/explore/UrgencyBadge";
import RequestPanel from "@/components/details/RequestPanel";

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3.5 py-4 first:pt-0">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
      <div>
        <dt className="text-sm text-ink/65">{label}</dt>
        <dd className="mt-0.5 font-semibold text-ink">{children}</dd>
      </div>
    </div>
  );
}

export default function DonationDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const listing = getListing(id);
  usePageTitle(listing ? listing.title : "Listing not found");

  // "Back to listings" returns to the filtered Explore view the visitor came from.
  const backTo = location.state?.from ?? "/explore";

  if (!listing) {
    return (
      <Container className="py-24 md:py-36">
        <h1 className="max-w-3xl text-5xl leading-[1.02] text-forest sm:text-7xl">This listing isn't available.</h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">
          It may have been collected already, or the link may be mistyped.
        </p>
        <Button to="/explore" className="mt-10">
          Browse available food
        </Button>
      </Container>
    );
  }

  const { title, donor, donorType, category, quantity, area, distanceKm, description, pickupNote, donorAbout, donationsShared, handling } =
    listing;

  const handlingItems = [
    { icon: Thermometer, label: "Storage", text: handling.storage },
    { icon: Timer, label: "Eat by", text: handling.eatBy },
    { icon: Wheat, label: "Allergens", text: handling.allergens },
    { icon: ShieldCheck, label: "Packaging", text: handling.packaging },
  ];

  return (
    <Container className="pb-24 pt-8 md:pb-32 md:pt-10">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-forest hover:text-forest-deep"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Back to listings
      </Link>

      <div className="mt-6 grid gap-x-14 gap-y-10 lg:grid-cols-12">
        {/* Image, title, description */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-panel bg-sand">
            <FoodImage priority src={listing.image} alt={listing.imageAlt} className="h-full w-full" />
            <Badge tone="onImage" className="absolute left-5 top-5">
              {category}
            </Badge>
            <UrgencyBadge listing={listing} className="absolute right-5 top-5" />
          </div>

          <h1 className="mt-10 text-[clamp(2.5rem,5vw,4rem)] leading-[1] tracking-[-0.02em] text-forest">{title}</h1>
          <p className="mt-3 text-lg text-ink/70">
            Shared by <span className="font-semibold text-ink">{donor}</span>
          </p>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">{description}</p>
        </div>

        {/* Pickup facts, request and donor. Sits beside the image on desktop, right after it on mobile. */}
        <aside className="space-y-6 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start lg:sticky lg:top-28">
          <div className="rounded-card border border-forest/10 bg-white p-6 sm:p-8">
            <h2 className="sr-only">Pickup details</h2>
            <dl className="divide-y divide-forest/10">
              <Fact icon={Package} label="Quantity">
                {quantity}
              </Fact>
              <Fact icon={Clock} label="Pickup time">
                {formatPickup(listing)}
              </Fact>
              <Fact icon={MapPin} label="Pickup location">
                {area}, {distanceKm} km away
                <span className="mt-1 block text-sm font-normal text-ink/70">{pickupNote}</span>
              </Fact>
              <Fact icon={CalendarClock} label="Listed">
                {formatListedAgo(listing.listedMinutesAgo)}
              </Fact>
            </dl>

            <div className="mt-6 border-t border-forest/10 pt-6">
              <RequestPanel listing={listing} />
            </div>
          </div>

          <div className="rounded-card bg-sand p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest font-display text-2xl text-ivory"
                aria-hidden="true"
              >
                {donor[0]}
              </span>
              <div>
                <h2 className="font-sans text-lg font-semibold leading-tight text-ink">{donor}</h2>
                <p className="text-sm text-ink/70">
                  {donorType}, {area}
                </p>
              </div>
            </div>
            <p className="mt-4 leading-relaxed text-ink/75">{donorAbout}</p>
            <p className="mt-3 text-sm font-semibold text-forest">{donationsShared} donations shared on FoodLoop</p>
          </div>
        </aside>

        {/* Food handling */}
        <section className="lg:col-span-7" aria-labelledby="handling-heading">
          <h2 id="handling-heading" className="text-3xl text-forest sm:text-4xl">
            Food handling
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {handlingItems.map(({ icon: Icon, label, text }) => (
              <li key={label} className="rounded-card border border-forest/10 bg-white p-5">
                <p className="flex items-center gap-2.5 text-sm font-semibold text-forest">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </p>
                <p className="mt-2 leading-relaxed text-ink/75">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}
