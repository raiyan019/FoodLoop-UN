/** Placeholder matching ListingCard's proportions, shown while listings load. */
export default function ListingCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-card border border-forest/10 bg-white" aria-hidden="true">
      <div className="aspect-[4/3] bg-sand motion-safe:animate-pulse" />
      <div className="space-y-3 p-6 motion-safe:animate-pulse">
        <div className="h-7 w-4/5 rounded-md bg-sand" />
        <div className="h-4 w-1/2 rounded bg-sand" />
        <div className="space-y-2.5 pt-3">
          <div className="h-4 w-1/3 rounded bg-sand" />
          <div className="h-4 w-2/3 rounded bg-sand" />
          <div className="h-4 w-3/5 rounded bg-sand" />
        </div>
        <div className="h-11 w-full rounded-full bg-sand" />
      </div>
    </div>
  );
}
