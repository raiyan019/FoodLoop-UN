import { useEffect, useState } from "react";
import { Eye, Pencil } from "lucide-react";
import { fetchPrivateDetails } from "@/services/donationService";
import { effectiveStatus, isEditable } from "@/lib/donationMapper";
import { STATUS_DISPLAY } from "@/components/dashboard/statusDisplay";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";


/**
 * Replaces the Request button when the viewer is the donor. Also shows the exact pickup address and
 * private notes, which the database only ever returns to the donor (and, later, an approved receiver).
 */
export default function OwnerPanel({ listing }) {
  const [details, setDetails] = useState({ loading: true, data: null, failed: false });
  const status = effectiveStatus(listing);
  const { label, tone } = STATUS_DISPLAY[status] ?? STATUS_DISPLAY.available;

  useEffect(() => {
    let cancelled = false;
    fetchPrivateDetails(listing.id)
      .then((data) => !cancelled && setDetails({ loading: false, data, failed: false }))
      .catch(() => !cancelled && setDetails({ loading: false, data: null, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [listing.id]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-base font-semibold text-ink">This is your donation</h2>
        <Badge tone={tone}>{label}</Badge>
      </div>

      <div className="mt-4 rounded-xl bg-forest/5 p-4 text-sm leading-relaxed text-ink/85">
        <p className="flex items-center gap-2 font-semibold text-forest">
          <Eye className="h-4 w-4" aria-hidden="true" />
          Only you can see this
        </p>
        {details.loading && <p className="mt-2 text-ink/65">Loading pickup details&hellip;</p>}
        {details.failed && <p className="mt-2 text-ink/65">We couldn&apos;t load your private pickup details.</p>}
        {details.data && (
          <dl className="mt-3 space-y-3">
            <div>
              <dt className="text-ink/65">Exact pickup address</dt>
              <dd className="font-semibold text-ink [overflow-wrap:anywhere]">{details.data.exact_pickup_address}</dd>
            </div>
            {details.data.additional_private_instructions && (
              <div>
                <dt className="text-ink/65">Private pickup notes</dt>
                <dd className="font-semibold text-ink [overflow-wrap:anywhere]">{details.data.additional_private_instructions}</dd>
              </div>
            )}
          </dl>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {isEditable(listing) && (
          <Button to={`/dashboard/donations/${listing.id}/edit`}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit donation
          </Button>
        )}
        <Button to="/dashboard" variant="outline">
          Manage in dashboard
        </Button>
      </div>
    </div>
  );
}
