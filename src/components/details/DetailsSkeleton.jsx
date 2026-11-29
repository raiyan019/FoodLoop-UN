import Container from "@/components/ui/Container";

const bar = "rounded bg-sand";

/** Placeholder with the page's two-column proportions, shown while a listing loads. */
export default function DetailsSkeleton() {
  return (
    <Container className="pb-24 pt-8 md:pb-32 md:pt-10">
      <div aria-busy="true">
        <p className="sr-only">Loading donation details</p>
        <div className="motion-safe:animate-pulse" aria-hidden="true">
          <div className={`h-4 w-64 ${bar}`} />
          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="aspect-[4/3] rounded-panel bg-sand lg:col-span-7" />
            <div className="space-y-4 rounded-card border border-forest/10 bg-white p-8 lg:col-span-5">
              <div className={`h-6 w-40 ${bar}`} />
              <div className={`h-12 w-4/5 ${bar}`} />
              <div className="space-y-3 pt-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`h-10 w-full ${bar}`} />
                ))}
              </div>
              <div className="h-14 w-full rounded-full bg-sand" />
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
