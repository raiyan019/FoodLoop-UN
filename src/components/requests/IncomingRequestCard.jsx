import { Link } from "react-router-dom";
import { CalendarClock, Clock, Package, Users } from "lucide-react";
import { formatTime } from "@/lib/listingUtils";
import { timeAgo } from "@/lib/requestMapper";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { REQUEST_STATUS_DISPLAY } from "./statusDisplay";

const formatDeadline = (iso) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${formatTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`)}`;
};

function Meta({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="sr-only">{label}</dt>
      <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <dd>{children}</dd>
    </div>
  );
}

/** One request on one of the donor's donations. Buttons open a confirmation; the database enforces the rules. */
export default function IncomingRequestCard({ request, onAction }) {
  const { label, tone } = REQUEST_STATUS_DISPLAY[request.status] ?? REQUEST_STATUS_DISPLAY.pending;

  return (
    <li className="rounded-card border border-forest/10 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="text-[1.65rem] leading-tight text-forest [overflow-wrap:anywhere]">
          <Link to={`/donations/${request.donationId}`} className="rounded-sm hover:underline hover:underline-offset-4">
            {request.donationTitle}
          </Link>
        </h3>
        <Badge tone={tone}>{label}</Badge>
      </div>

      <p className="mt-2 leading-relaxed text-ink/80">
        <strong className="text-ink [overflow-wrap:anywhere]">{request.receiverName}</strong>{" "}
        <span className="text-ink/60">({request.receiverType.toLowerCase()})</span> asked for{" "}
        <strong className="text-ink">{request.requestedText}</strong>.
      </p>

      {request.message && (
        <blockquote className="mt-3 rounded-xl bg-sand px-4 py-3 text-sm leading-relaxed text-ink/80 [overflow-wrap:anywhere]">
          &ldquo;{request.message}&rdquo;
        </blockquote>
      )}

      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink/75">
        <Meta icon={CalendarClock} label="Requested">
          Requested {timeAgo(request.createdAt)}
        </Meta>
        <Meta icon={Package} label="Left">
          {request.remainingText} left
        </Meta>
        <Meta icon={Clock} label="Pickup deadline">
          Pick up by {formatDeadline(request.pickupAt)}
        </Meta>
        <Meta icon={Users} label="Receiver type">
          {request.receiverType}
        </Meta>
      </dl>

      {(request.canApprove || request.canReject || request.canCollect || request.approveBlockedReason) && (
        <div className="mt-5 border-t border-forest/10 pt-5">
          <div className="flex flex-wrap gap-3">
            {request.status === "pending" && (
              <>
                <Button onClick={() => onAction("approve", request)} disabled={!request.canApprove} className="disabled:cursor-not-allowed disabled:opacity-50">
                  Approve
                  <span className="sr-only"> request from {request.receiverName}</span>
                </Button>
                <Button variant="outline" onClick={() => onAction("reject", request)}>
                  Reject
                  <span className="sr-only"> request from {request.receiverName}</span>
                </Button>
              </>
            )}
            {request.canCollect && (
              <Button onClick={() => onAction("collect", request)}>
                Mark as collected
                <span className="sr-only"> by {request.receiverName}</span>
              </Button>
            )}
          </div>
          {request.approveBlockedReason && <p className="mt-3 text-sm text-ink/70">Can&apos;t approve yet: {request.approveBlockedReason}</p>}
        </div>
      )}
    </li>
  );
}
