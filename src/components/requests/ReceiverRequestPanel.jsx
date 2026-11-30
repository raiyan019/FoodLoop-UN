import { useState } from "react";
import { Info } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyRequestForDonation } from "@/hooks/useMyRequestForDonation";
import { invalidateListingsCache } from "@/hooks/useListings";
import { cancelRequest, createRequest } from "@/services/requestService";
import { requestBlockedReason, requestStatusMessage } from "@/lib/requestMapper";
import { formatPickup } from "@/lib/listingUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import RequestModal from "@/components/details/RequestModal";
import RequestStatusTracker from "@/components/details/RequestStatusTracker";
import ConfirmActionModal from "./ConfirmActionModal";
import PickupInfoCard from "./PickupInfoCard";
import { REQUEST_STATUS_DISPLAY } from "./statusDisplay";

/**
 * The request area of the details page for a signed-in RECEIVER: the "Request This Food" button, or
 * the live status of their existing request, including the exact address once it is approved.
 * Everything comes from the database; nothing here is simulated.
 */
export default function ReceiverRequestPanel({ listing }) {
  const { user, profile } = useAuth();
  const { request, pickup, loading, error, reload } = useMyRequestForDonation(listing.id, user.id);
  const [requestOpen, setRequestOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const blocked = requestBlockedReason(listing, { hasOrganization: Boolean(profile?.organization_name) });
  const live = request && (request.status === "pending" || request.status === "approved");

  if (loading) {
    return (
      <div aria-busy="true" className="space-y-3 motion-safe:animate-pulse">
        <p className="sr-only">Loading your request</p>
        <div className="h-5 w-1/3 rounded bg-sand" aria-hidden="true" />
        <div className="h-14 w-full rounded-full bg-sand" aria-hidden="true" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert">
        <p className="leading-relaxed text-ink/75">{error}</p>
        <Button variant="outline" onClick={reload} className="mt-4">
          Try again
        </Button>
      </div>
    );
  }

  // Shape the details page's data like the dashboard's, so both screens use the same message and card.
  const view = request && {
    status: request.status,
    donorName: listing.donor,
    pickupLabel: formatPickup(listing),
    donationStatus: listing.status,
  };

  return (
    <div>
      {request && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-base font-semibold text-ink">Your request</h2>
            <Badge tone={REQUEST_STATUS_DISPLAY[request.status]?.tone ?? "neutral"}>{REQUEST_STATUS_DISPLAY[request.status]?.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink/70">
            {Number(request.requested_quantity)} {listing.quantityUnit} requested
          </p>

          {["pending", "approved", "collected"].includes(request.status) && <RequestStatusTracker status={request.status} className="mt-6" />}

          <p aria-live="polite" className="mt-5 rounded-xl bg-forest/5 p-4 text-sm leading-relaxed text-ink/80">
            {requestStatusMessage(view)}
          </p>

          {request.status === "approved" && pickup && (
            <div className="mt-5">
              <PickupInfoCard
                pickup={{ address: pickup.exact_pickup_address, privateNotes: pickup.additional_private_instructions ?? "", publicNotes: listing.pickupNote }}
                deadlineLabel={formatPickup(listing)}
                donorName={listing.donor}
              />
            </div>
          )}

          {live && (
            <Button variant="outline" onClick={() => setCancelOpen(true)} className="mt-5 w-full">
              Cancel request
            </Button>
          )}
        </div>
      )}

      {!live && request?.status !== "collected" && (
        <div className={request ? "mt-6 border-t border-forest/10 pt-6" : ""}>
          <Button variant="accent" size="lg" onClick={() => setRequestOpen(true)} disabled={Boolean(blocked)} className="w-full disabled:cursor-not-allowed disabled:opacity-60">
            {request ? "Request again" : "Request This Food"}
          </Button>
          {blocked ? (
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink/70">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              {blocked}
            </p>
          ) : (
            <p className="mt-3 text-center text-sm text-ink/65">The donor reviews every request. You&apos;ll be notified.</p>
          )}
        </div>
      )}

      <RequestModal
        open={requestOpen}
        listing={listing}
        onClose={() => setRequestOpen(false)}
        onSubmit={async ({ quantity, message }) => {
          const result = await createRequest({ donationId: listing.id, quantity, message });
          if (result.ok) {
            invalidateListingsCache();
            reload();
          }
          return result;
        }}
      />

      <ConfirmActionModal
        open={cancelOpen}
        title="Cancel this request?"
        confirmLabel="Yes, cancel request"
        busyLabel="Cancelling…"
        keepLabel="Keep it"
        onClose={() => setCancelOpen(false)}
        onConfirm={async () => {
          const result = await cancelRequest(request.id);
          if (result.ok) {
            invalidateListingsCache();
            reload();
          }
          return result;
        }}
      >
        The donor will be told.{request?.status === "approved" && " The quantity reserved for you will be released for other people."}
      </ConfirmActionModal>
    </div>
  );
}
