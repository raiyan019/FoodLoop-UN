import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { useMyRequests } from "@/hooks/useMyRequests";
import { invalidateListingsCache } from "@/hooks/useListings";
import { cancelRequest } from "@/services/requestService";
import Button from "@/components/ui/Button";
import ConfirmActionModal from "./ConfirmActionModal";
import MyRequestCard from "./MyRequestCard";

function CardSkeleton() {
  return (
    <div className="flex gap-5 rounded-card border border-forest/10 bg-white p-5 motion-safe:animate-pulse" aria-hidden="true">
      <div className="h-24 w-32 shrink-0 rounded-xl bg-sand" />
      <div className="flex-1 space-y-3">
        <div className="h-6 w-1/2 rounded bg-sand" />
        <div className="h-4 w-2/3 rounded bg-sand" />
      </div>
    </div>
  );
}

/** The signed-in receiver's own requests, newest first, with pickup details on approved ones. */
export default function MyRequestsSection({ userId }) {
  const { requests, loading, error, reload } = useMyRequests(userId);
  const [cancelling, setCancelling] = useState(null);

  return (
    <section aria-labelledby="my-requests-heading" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="my-requests-heading" className="text-3xl text-forest sm:text-4xl">
          Your requests
        </h2>
        <Button to="/explore">Find Food</Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div aria-busy="true" className="space-y-4">
            <p className="sr-only">Loading your requests</p>
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : error ? (
          <div role="alert" className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-12 text-center">
            <CircleAlert className="mx-auto h-6 w-6 text-forest" aria-hidden="true" />
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/75">{error}</p>
            <Button onClick={reload} className="mt-6">
              Try again
            </Button>
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-14 text-center">
            <p className="font-display text-3xl text-forest">You haven&apos;t requested any food yet.</p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">Browse what&apos;s available and request what you can collect.</p>
            <Button to="/explore" className="mt-7">
              Explore Food
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {requests.map((request) => (
              <MyRequestCard key={request.id} request={request} onCancel={setCancelling} />
            ))}
          </ul>
        )}
      </div>

      <ConfirmActionModal
        open={Boolean(cancelling)}
        title="Cancel this request?"
        confirmLabel="Yes, cancel request"
        busyLabel="Cancelling…"
        keepLabel="Keep it"
        onClose={() => setCancelling(null)}
        onConfirm={async () => {
          const result = await cancelRequest(cancelling.id);
          if (result.ok) {
            invalidateListingsCache();
            reload();
          }
          return result;
        }}
      >
        {cancelling && (
          <>
            Your request for <strong className="text-ink">{cancelling.title}</strong> will be cancelled and the donor will be told.
            {cancelling.status === "approved" && " The quantity reserved for you will be released for other people."}
          </>
        )}
      </ConfirmActionModal>
    </section>
  );
}
