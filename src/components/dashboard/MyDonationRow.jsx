import { Link } from "react-router-dom";
import { CalendarClock, Clock, Package, Pencil, Users } from "lucide-react";
import { effectiveStatus, isCancellable, isEditable } from "@/lib/donationMapper";
import { formatPickup } from "@/lib/listingUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FoodImage from "@/components/ui/FoodImage";
import { STATUS_DISPLAY } from "./statusDisplay";

const formatCreated = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Meta({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="sr-only">{label}</dt>
      <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <dd>{children}</dd>
    </div>
  );
}

export default function MyDonationRow({ donation, onCancel }) {
  const status = effectiveStatus(donation);
  const { label, tone } = STATUS_DISPLAY[status] ?? STATUS_DISPLAY.available;
  const details = `/donations/${donation.id}`;
  const pending = donation.pendingRequests;

  return (
    <li className="flex flex-col gap-5 rounded-card border border-forest/10 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
      <Link to={details} tabIndex={-1} aria-hidden="true" className="block h-40 w-full shrink-0 overflow-hidden rounded-xl bg-sand sm:h-24 sm:w-32">
        <FoodImage src={donation.image} alt="" className="h-full w-full" />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="text-[1.65rem] leading-tight text-forest [overflow-wrap:anywhere]">
            <Link to={details} className="rounded-sm hover:underline hover:underline-offset-4">
              {donation.title}
            </Link>
          </h3>
          <Badge tone={tone}>{label}</Badge>
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink/75">
          <Meta icon={Package} label="Quantity">
            {donation.quantityReserved > 0 ? `${donation.quantity} left of ${donation.quantityTotal}` : donation.quantity}
          </Meta>
          <Meta icon={Clock} label="Pick up by">
            {formatPickup(donation)}
          </Meta>
          <Meta icon={CalendarClock} label="Created">
            Created {formatCreated(donation.createdAt)}
          </Meta>
          <Meta icon={Users} label="Requests">
            {pending > 0 ? <strong className="text-ink">{pending} pending {pending === 1 ? "request" : "requests"}</strong> : "No requests yet"}
          </Meta>
        </dl>
      </div>

      <div className="flex flex-wrap gap-2 sm:w-36 sm:flex-col">
        <Button to={details} variant="outline" className="sm:w-full">
          View
        </Button>
        {isEditable(donation) && (
          <Button to={`/dashboard/donations/${donation.id}/edit`} variant="outline" className="sm:w-full">
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
        )}
        {isCancellable(donation) && (
          <Button variant="outline" onClick={() => onCancel(donation)} className="sm:w-full">
            Cancel
            <span className="sr-only"> {donation.title}</span>
          </Button>
        )}
      </div>
    </li>
  );
}
