import { Link, useLocation, useParams } from "react-router-dom";
import { CalendarClock, ChevronLeft, CircleAlert, Clock, Info, MapPin, ShieldCheck, Store, Thermometer, Timer, Users, Wheat } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useListing } from "@/hooks/useListings";
import { useAuth } from "@/hooks/useAuth";
import { formatListedAgo, formatPickup } from "@/lib/listingUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import FoodImage from "@/components/ui/FoodImage";
import { AuthUnavailable } from "@/components/auth/AuthStates";
import Breadcrumbs from "@/components/details/Breadcrumbs";
import DetailsSkeleton from "@/components/details/DetailsSkeleton";
import DonationInfoCard from "@/components/details/DonationInfoCard";
import InfoSection from "@/components/details/InfoSection";
import OwnerPanel from "@/components/details/OwnerPanel";
import ReceiverRequestPanel from "@/components/requests/ReceiverRequestPanel";
import SimilarDonations from "@/components/details/SimilarDonations";

const PREFERENCE_LABEL = { individuals: "Individuals only", organizations: "Organisations only" };

export default function DonationDetailsPage() {
  const { id } = useParams();
  const { listing, loading, error, reason, reload } = useListing(id);
  usePageTitle(loading ? "Loading donation" : (listing?.title ?? "Listing not found"));

  if (loading) return <DetailsSkeleton />;
  if (reason === "unconfigured") return <AuthUnavailable />;
  if (reason === "signed_out") return <LoginRequired />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!listing) return <ListingNotFound />;
  // key resets the modal and request UI when moving between listings (e.g. via Similar donations).
  return <DetailsContent key={listing.id} listing={listing} />;
}

function Message({ icon: Icon = CircleAlert, title, children, actions }) {
  return (
    <Container className="py-24 md:py-36">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest/8 text-forest">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-6 max-w-3xl text-5xl leading-[1.02] text-forest sm:text-7xl">{title}</h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">{children}</p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">{actions}</div>
    </Container>
  );
}

function Note({ children }) {
  return (
    <p role="note" className="flex items-start gap-2.5 rounded-xl bg-sand p-4 text-sm leading-relaxed text-ink/80">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function ListingNotFound() {
  return (
    <Message
      title="This listing isn't available."
      actions={
        <>
          <Button to="/explore">Browse available food</Button>
          <Button to="/" variant="outline">
            Back to home
          </Button>
        </>
      }
    >
      It may have been collected, cancelled or expired, or the link may be mistyped.
    </Message>
  );
}

function LoadError({ message, onRetry }) {
  return (
    <Message
      title="We couldn't load this donation."
      actions={
        <>
          <Button onClick={onRetry}>Try again</Button>
          <Button to="/explore" variant="outline">
            Back to Explore
          </Button>
        </>
      }
    >
      {message}
    </Message>
  );
}

function LoginRequired() {
  const location = useLocation();
  return (
    <Message
      icon={Users}
      title="Log in to view this donation."
      actions={
        <>
          <Button to="/login" state={{ from: location.pathname }}>
            Log in
          </Button>
          <Button to="/register" variant="outline">
            Create an account
          </Button>
        </>
      }
    >
      Donations are shared with signed-in FoodLoop members, which helps keep pickup details safe.
    </Message>
  );
}

function DetailsContent({ listing }) {
  const location = useLocation();
  const { user, profile } = useAuth();

  // Returns to the filtered Explore view the visitor came from (set by the Explore card link).
  const backTo = location.state?.from ?? "/explore";
  const isOwner = !listing.isSample && Boolean(user) && user.id === listing.donorId;
  const { handling } = listing;

  // What this viewer can do. Only the donor's own panel and a receiver's real request panel talk to the database.
  let action;
  if (isOwner) action = <OwnerPanel listing={listing} />;
  else if (listing.isSample) action = <Note>This is a sample listing, so it can&apos;t be requested.</Note>;
  else if (profile?.role === "receiver") action = <ReceiverRequestPanel listing={listing} />;
  else action = <Note>Only receiver accounts can request food. Donors share it, and receivers collect it.</Note>;

  // Only show what the donor actually provided.
  const handlingItems = [
    { icon: Thermometer, label: "Storage", text: handling.storage },
    { icon: Timer, label: "Eat by", text: handling.eatBy },
    { icon: ShieldCheck, label: "Packaging", text: handling.packaging },
  ].filter((item) => item.text);

  return (
    <Container className="pb-24 pt-8 md:pb-32 md:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Breadcrumbs
          items={[{ label: "Home", to: "/" }, { label: "Explore Food", to: backTo }, { label: "Donation Details" }]}
        />
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-forest hover:text-forest-deep"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>
      </div>

      {listing.isSample && (
        <p role="note" className="mt-6 flex items-start gap-3 rounded-xl bg-citrus/20 px-4 py-3.5 text-sm leading-relaxed text-ink/85">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
          This is a sample listing for demonstration. It isn&apos;t a real donation.
        </p>
      )}

      <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-12">
        {/* Image */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] overflow-hidden rounded-panel bg-sand">
            <FoodImage priority src={listing.image} alt={listing.imageAlt} className="h-full w-full" />
          </div>
        </div>

        {/* Info card. Sits beside the image on desktop, directly after it on mobile. */}
        <aside className="space-y-6 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start lg:sticky lg:top-28">
          <DonationInfoCard listing={listing} action={action} />

          <div className="rounded-card bg-sand p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest font-display text-2xl text-ivory"
                aria-hidden="true"
              >
                {listing.donor[0]}
              </span>
              <div>
                <h2 className="font-sans text-lg font-semibold leading-tight text-ink">{listing.donor}</h2>
                <p className="flex items-center gap-1.5 text-sm text-ink/70">
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  {listing.donorType}, {listing.area}
                </p>
              </div>
            </div>
            {listing.donorAbout && <p className="mt-4 leading-relaxed text-ink/75">{listing.donorAbout}</p>}
            {listing.donationsShared != null && (
              <p className="mt-3 text-sm font-semibold text-forest">{listing.donationsShared} donations shared on FoodLoop</p>
            )}
          </div>
        </aside>

        {/* Left column content */}
        <div className="space-y-10 lg:col-span-7">
          <InfoSection id="about-heading" title="About this donation">
            <p className="max-w-2xl text-lg leading-relaxed text-ink/80 [overflow-wrap:anywhere]">{listing.description}</p>
          </InfoSection>

          <InfoSection id="info-heading" title="Food information">
            <dl className="grid gap-x-8 gap-y-5 rounded-card border border-forest/10 bg-white p-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-ink/65">Category</dt>
                <dd className="mt-1 font-semibold text-ink">{listing.category}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink/65">Quantity available</dt>
                <dd className="mt-1 font-semibold text-ink">{listing.quantity}</dd>
              </div>
              {listing.dietary.length > 0 && (
                <div>
                  <dt className="text-sm text-ink/65">Dietary</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-2">
                    {listing.dietary.map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </dd>
                </div>
              )}
              {PREFERENCE_LABEL[listing.receiverPreference] && (
                <div>
                  <dt className="text-sm text-ink/65">Who can request this</dt>
                  <dd className="mt-1 font-semibold text-ink">{PREFERENCE_LABEL[listing.receiverPreference]}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm text-ink/65">Listed</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-ink">
                  <CalendarClock className="h-4 w-4 text-forest" aria-hidden="true" />
                  {formatListedAgo(listing.listedMinutesAgo)}
                </dd>
              </div>
            </dl>
          </InfoSection>

          {handlingItems.length > 0 && (
            <InfoSection id="handling-heading" title="Storage and handling">
              <ul className="space-y-4">
                {handlingItems.map(({ icon: Icon, label, text }) => (
                  <li key={label} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/8 text-forest">
                      <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-forest">{label}</p>
                      <p className="mt-0.5 leading-relaxed text-ink/80">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm leading-relaxed text-ink/65">
                Handling information is provided by the donor. FoodLoop does not inspect food, so please check it when you
                collect it.
              </p>
            </InfoSection>
          )}

          {handling.allergens && (
            <InfoSection id="allergen-heading" title="Allergen information">
              <div className="flex gap-4 rounded-card border border-citrus/50 bg-citrus/[0.12] p-5">
                <Wheat className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-ink [overflow-wrap:anywhere]">{handling.allergens}</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink/75">
                    Provided by the donor and may be incomplete. If you have an allergy, ask the donor before collecting.
                  </p>
                </div>
              </div>
            </InfoSection>
          )}

          <InfoSection id="pickup-heading" title="Pickup instructions">
            <ul className="space-y-4">
              <li className="flex gap-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-ink">{listing.area}</p>
                  {listing.pickupNote && (
                    <p className="mt-0.5 leading-relaxed text-ink/80 [overflow-wrap:anywhere]">{listing.pickupNote}</p>
                  )}
                </div>
              </li>
              <li className="flex gap-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-ink">Pick up by {formatPickup(listing)}</p>
                  <p className="mt-0.5 leading-relaxed text-ink/80">
                    {isOwner
                      ? "Your exact address is only shared with a receiver whose request you approve."
                      : "The donor shares the exact address once they approve your request."}
                  </p>
                </div>
              </li>
            </ul>
          </InfoSection>
        </div>
      </div>

      <SimilarDonations listing={listing} from={backTo} />

    </Container>
  );
}
