import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { useIncomingRequests } from "@/hooks/useIncomingRequests";
import { invalidateListingsCache } from "@/hooks/useListings";
import { approveRequest, markRequestCollected, rejectRequest } from "@/services/requestService";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmActionModal from "./ConfirmActionModal";
import IncomingRequestCard from "./IncomingRequestCard";

// What each action does and says. The database decides whether it is actually allowed.
const ACTIONS = {
  approve: {
    run: approveRequest,
    title: "Approve this request?",
    confirmLabel: "Approve request",
    busyLabel: "Approving…",
    body: (r) => (
      <>
        <strong className="text-ink">{r.receiverName}</strong> will be able to see your exact pickup address and private notes, and{" "}
        <strong className="text-ink">{r.requestedText}</strong> will be reserved for them. You can&apos;t approve more than what is left.
      </>
    ),
  },
  reject: {
    run: rejectRequest,
    title: "Reject this request?",
    confirmLabel: "Reject request",
    busyLabel: "Rejecting…",
    body: (r) => (
      <>
        <strong className="text-ink">{r.receiverName}</strong> will be told their request wasn&apos;t accepted. This can&apos;t be undone.
      </>
    ),
  },
  collect: {
    run: markRequestCollected,
    title: "Mark as collected?",
    confirmLabel: "Yes, it was collected",
    busyLabel: "Saving…",
    body: (r) => (
      <>
        Confirm that <strong className="text-ink">{r.receiverName}</strong> has picked up <strong className="text-ink">{r.requestedText}</strong>. This
        completes the pickup and can&apos;t be undone.
      </>
    ),
  },
};

function CardSkeleton() {
  return (
    <div className="space-y-3 rounded-card border border-forest/10 bg-white p-6 motion-safe:animate-pulse" aria-hidden="true">
      <div className="h-6 w-1/2 rounded bg-sand" />
      <div className="h-4 w-2/3 rounded bg-sand" />
      <div className="h-4 w-1/3 rounded bg-sand" />
    </div>
  );
}

/** Requests on the signed-in donor's own donations. `onChanged` lets the dashboard refresh the donations list too. */
export default function IncomingRequestsSection({ onChanged }) {
  const { requests, loading, error, reload } = useIncomingRequests();
  const [pending, setPending] = useState(null); // { action, request }
  const waiting = requests.filter((r) => r.status === "pending").length;
  const config = pending ? ACTIONS[pending.action] : null;

  const done = () => {
    invalidateListingsCache(); // Explore may now show a different amount left, or hide the donation
    reload();
    onChanged?.();
  };

  return (
    <section aria-labelledby="incoming-heading" className="mt-14">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="incoming-heading" className="text-3xl text-forest sm:text-4xl">
          Incoming requests
        </h2>
        {waiting > 0 && <Badge tone="high">{waiting} waiting for you</Badge>}
      </div>

      <div className="mt-6">
        {loading ? (
          <div aria-busy="true" className="space-y-4">
            <p className="sr-only">Loading requests</p>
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
          <div className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-12 text-center">
            <p className="font-display text-3xl text-forest">No requests yet.</p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">
              When someone asks for one of your donations, it will show up here and you&apos;ll get a notification.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {requests.map((request) => (
              <IncomingRequestCard key={request.id} request={request} onAction={(action, r) => setPending({ action, request: r })} />
            ))}
          </ul>
        )}
      </div>

      <ConfirmActionModal
        open={Boolean(pending)}
        title={config?.title}
        confirmLabel={config?.confirmLabel}
        busyLabel={config?.busyLabel}
        keepLabel="Go back"
        onClose={() => setPending(null)}
        onConfirm={async () => {
          const result = await config.run(pending.request.id);
          if (result.ok) done();
          return result;
        }}
      >
        {pending && config.body(pending.request)}
      </ConfirmActionModal>
    </section>
  );
}
