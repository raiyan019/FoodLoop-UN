import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpDown, Leaf, MapPin } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useListings } from "@/hooks/useListings";
import { categories as baseCategories, sortOptions as allSortOptions } from "@/data/listings";
import { DEFAULT_SORT, countByCategory, filterListings, sortListings } from "@/lib/listingUtils";
import Container from "@/components/ui/Container";
import CategoryFilter from "@/components/explore/CategoryFilter";
import EmptyState from "@/components/explore/EmptyState";
import ListingsError from "@/components/explore/ListingsError";
import SampleNotice from "@/components/explore/SampleNotice";
import ListingCard from "@/components/explore/ListingCard";
import ListingCardSkeleton from "@/components/explore/ListingCardSkeleton";
import SearchField from "@/components/explore/SearchField";
import SelectField from "@/components/explore/SelectField";

const categoryIds = [...baseCategories.map((c) => c.id), "other"];

const gridClass = "mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

export default function ExplorePage() {
  usePageTitle("Explore Food");
  const [params, setParams] = useSearchParams();
  const { listings, loading, error, source, reason, reload } = useListings();

  // Filter state lives in React, seeded from the URL (so links and the Back button restore it)
  // and written back to the URL below.
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(() => (categoryIds.includes(params.get("category")) ? params.get("category") : "all"));
  const [area, setArea] = useState(() => params.get("area") || "all");
  const [sort, setSort] = useState(() =>
    allSortOptions.some((o) => o.value === params.get("sort")) ? params.get("sort") : DEFAULT_SORT,
  );

  // Areas, categories and sort choices follow the data, so they work for real listings too.
  const areaList = useMemo(() => [...new Set(listings.map((l) => l.area))].sort(), [listings]);
  const areaOptions = useMemo(() => [{ value: "all", label: "All areas" }, ...areaList.map((a) => ({ value: a, label: a }))], [areaList]);
  const categories = useMemo(
    () => (listings.some((l) => l.categoryId === "other") ? [...baseCategories, { id: "other", label: "Other" }] : baseCategories),
    [listings],
  );
  // "Nearest" needs distances, which only the bundled sample data has until location support exists.
  const hasDistances = listings.some((l) => l.distanceKm != null);
  const sortChoices = hasDistances ? allSortOptions : allSortOptions.filter((o) => o.value !== "nearest");

  // Drop a stale ?area=... or ?sort=nearest from the URL once we know what is actually available.
  useEffect(() => {
    if (loading || error) return;
    if (area !== "all" && !areaList.includes(area)) setArea("all");
    if (category !== "all" && !categories.some((c) => c.id === category)) setCategory("all");
    if (sort === "nearest" && !hasDistances) setSort(DEFAULT_SORT);
  }, [loading, error, area, areaList, category, categories, sort, hasDistances]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (category !== "all") next.set("category", category);
    if (area !== "all") next.set("area", area);
    if (sort !== DEFAULT_SORT) next.set("sort", sort);
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, area, sort]);

  const results = useMemo(
    () => sortListings(filterListings(listings, { query, category, area }), sort),
    [listings, query, category, area, sort],
  );
  const counts = useMemo(() => countByCategory(listings, categories, { query, area }), [listings, query, area]);

  const filtersActive = query.trim() !== "" || category !== "all" || area !== "all";
  const needCollectingToday = listings.filter((l) => l.pickupDay === 0).length;

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setArea("all");
  };

  const resultsText = loading
    ? "Loading listings"
    : error
      ? "Listings unavailable"
      : filtersActive
      ? `Showing ${results.length} of ${listings.length} listings`
      : `${results.length} available listing${results.length === 1 ? "" : "s"}`;

  return (
    <>
      <section className="bg-ivory">
        <Container className="pb-10 pt-12 md:pb-14 md:pt-16">
          <h1 className="max-w-4xl text-[clamp(3rem,7.5vw,5.5rem)] leading-[0.96] tracking-[-0.02em] text-forest">
            Find food. Reduce waste.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75 md:text-xl">
            Discover surplus food near you and give perfectly good food another chance.
          </p>
          <p className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-forest/8 py-2 pl-3.5 pr-4 text-sm font-semibold text-forest">
            <Leaf className="h-4 w-4" aria-hidden="true" />
            {loading || error
              ? "Surplus food, shared by your community"
              : `${needCollectingToday} ${needCollectingToday === 1 ? "listing needs" : "listings need"} collecting today`}
          </p>
        </Container>
      </section>

      <section aria-label="Browse listings" className="pb-24 md:pb-32">
        <Container>
          {!loading && !error && source === "sample" && <SampleNotice reason={reason} />}
          <form role="search" onSubmit={(e) => e.preventDefault()} className={`flex flex-col gap-3 lg:flex-row ${source === "sample" && !loading && !error ? "mt-6" : ""}`}>
            <SearchField value={query} onChange={setQuery} className="flex-1" />
            <SelectField
              size="lg"
              hideLabel
              label="Filter by area"
              icon={MapPin}
              value={area}
              onChange={setArea}
              options={areaOptions}
              className="lg:w-64"
            />
          </form>

          <div className="mt-5">
            <CategoryFilter categories={categories} counts={counts} value={category} onChange={setCategory} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-forest/10 pt-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <p aria-live="polite" className="font-semibold text-ink">
                {resultsText}
              </p>
              {filtersActive && !loading && !error && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-sm text-sm font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4 hover:text-forest-deep"
                >
                  Clear filters
                </button>
              )}
            </div>
            <SelectField
              label="Sort by"
              icon={ArrowUpDown}
              value={sort}
              onChange={setSort}
              options={sortChoices}
              className="w-full sm:w-auto"
            />
          </div>
          {sort === "nearest" && (
            <p className="mt-3 text-sm text-ink/65">Distances are simulated until location access is added.</p>
          )}

          {loading ? (
            <div aria-busy="true" className={gridClass}>
              <p className="sr-only">Loading listings</p>
              {Array.from({ length: 6 }, (_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <ListingsError message={error} onRetry={reload} />
          ) : results.length === 0 ? (
            <EmptyState query={query} onClear={clearFilters} />
          ) : (
            <ul className={gridClass}>
              <AnimatePresence mode="popLayout">
                {results.map((listing) => (
                  <motion.li
                    key={listing.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ListingCard listing={listing} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
