import { Link } from "react-router-dom";
import { CalendarClock, Clock, Package, Store } from "lucide-react";
import { requestStatusMessage, timeAgo } from "@/lib/requestMapper";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FoodImage from "@/components/ui/FoodImage";
import PickupInfoCard from "./PickupInfoCard";
import { REQUEST_STATUS_DISPLAY } from "./statusDisplay";

function Meta({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="sr-only">{label}</dt>
      <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <dd>{children}</dd>
    </div>
  );
}

/** One of the receiver's own requests. The pickup details appear here only when it is approved. */
export default function MyRequestCard({ request, onCancel }) {
  const { label, tone } = REQUEST_STATUS_DISPLAY[request.status] ?? REQUEST_STATUS_DISPLAY.pending;
  const details = `/donations/${request.donationId}`;

  return (
    <li className="rounded-card border border-forest/10 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-5 sm:flex-row">
        <Link to={details} tabIndex={-1} aria-hidden="true" className="block h-40 w-full shrink-0 overflow-hidden rounded-xl bg-sand sm:h-24 sm:w-32">
          <FoodImage src={request.image} alt="" className="h-full w-full" />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="text-[1.65rem] leading-tight text-forest [overflow-wrap:anywhere]">
              <Link to={details} className="rounded-sm hover:underline hover:underline-offset-4">
                {request.title}
              </Link>
            </h3>
            <Badge tone={tone}>{label}</Badge>
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink/75">
            <Meta icon={Store} label="Donor">
              {request.donorName}
            </Meta>
            <Meta icon={Package} label="Requested quantity">
              {request.requestedText}
            </Meta>
            <Meta icon={CalendarClock} label="Requested">
              Requested {timeAgo(request.createdAt)}
            </Meta>
            <Meta icon={Clock} label="Pickup deadline">
              Pick up by {request.pickupLabel}
            </Meta>
          </dl>
          <p className="mt-3 text-sm leading-relaxed text-ink/80">{requestStatusMessage(request)}</p>
        </div>

        {request.canCancel && (
          <div className="sm:w-36">
            <Button variant="outline" onClick={() => onCancel(request)} className="w-full">
              Cancel request
              <span className="sr-only"> for {request.title}</span>
            </Button>
          </div>
        )}
      </div>

      {request.pickup && (
        <div className="mt-5">
          <PickupInfoCard pickup={request.pickup} deadlineLabel={request.pickupLabel} donorName={request.donorName} />
        </div>
      )}
    </li>
  );
}
