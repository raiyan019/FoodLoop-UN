import { RotateCcw } from "lucide-react";
import { STATUS_LABEL, nextStatus } from "@/lib/requestUtils";
import { formatPickup } from "@/lib/listingUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import RequestStatusTracker from "./RequestStatusTracker";

const TONE = { pending: "high", approved: "solid", collected: "neutral" };

/**
 * Shown in the info card once a (demo) request exists. The "Demo controls" stand in for the donor
 * approving and for pickup, because there is no donor or backend yet.
 */
export default function RequestStatusPanel({ listing, request, onAdvance, onCancel }) {
  const { status, quantity } = request;
  const upcoming = nextStatus(status);

  const messages = {
    pending: `Waiting for ${listing.donor} to review your request.`,
    approved: `Approved. Collect by ${formatPickup(listing)} from ${listing.area}.`,
    collected: "Collected. Thank you for giving this food another chance.",
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-base font-semibold text-ink">Your request</h2>
        <Badge tone={TONE[status]}>{STATUS_LABEL[status]}</Badge>
      </div>
      <p className="mt-1 text-sm text-ink/70">
        {quantity} {listing.quantityUnit} requested
      </p>

      <RequestStatusTracker status={status} className="mt-6" />

      <p aria-live="polite" className="mt-6 rounded-xl bg-forest/5 p-4 text-sm leading-relaxed text-ink/80">
        {messages[status]}
      </p>

      <div className="mt-5 rounded-xl border border-dashed border-forest/25 p-4">
        <p className="text-sm font-semibold text-ink">Demo controls</p>
        <p className="mt-1 text-xs leading-relaxed text-ink/65">
          There is no donor or backend yet, so move the request along yourself.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {upcoming && (
            <Button variant="primary" onClick={onAdvance}>
              {upcoming === "approved" ? "Simulate donor approval" : "Simulate collection"}
            </Button>
          )}
          {status === "pending" && (
            <Button variant="outline" onClick={onCancel}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Cancel request
            </Button>
          )}
          {status === "collected" && (
            <Button variant="outline" onClick={onCancel}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset demo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
