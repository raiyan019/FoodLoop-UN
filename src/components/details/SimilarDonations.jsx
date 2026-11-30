import { listings as sampleListings } from "@/data/listings";
import { useListings } from "@/hooks/useListings";
import { getSimilarListings } from "@/lib/requestUtils";
import ListingCard from "@/components/explore/ListingCard";

/** Three related listings, using the same card as Explore. Renders nothing if there are none. */
export default function SimilarDonations({ listing, from }) {
  const { listings: current, source } = useListings();
  // Never mix real and sample data in one list.
  const pool = listing.isSample ? sampleListings : source === "live" ? current : [];
  const similar = getSimilarListings(listing, pool, 3);
  if (similar.length === 0) return null;

  return (
    <section aria-labelledby="similar-heading" className="mt-20 border-t border-forest/10 pt-14 md:mt-24 md:pt-16">
      <h2 id="similar-heading" className="text-4xl leading-tight text-forest sm:text-5xl">
        Similar donations
      </h2>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink/70">
        Other surplus food in a similar category or area.
      </p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {similar.map((item) => (
          <li key={item.id}>
            <ListingCard listing={item} from={from} />
          </li>
        ))}
      </ul>
    </section>
  );
}
