import { Clock, Info, KeyRound, MapPin, Store } from "lucide-react";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-sm text-ink/65">{label}</dt>
        <dd className="mt-0.5 font-semibold text-ink [overflow-wrap:anywhere]">{children}</dd>
      </div>
    </div>
  );
}

/**
 * The authorised pickup details. This is the ONLY place an exact address is ever rendered for a
 * receiver, and it is only given data once the request is approved (see requestMapper / the database).
 * `pickup` = { address, privateNotes, publicNotes }
 */
export default function PickupInfoCard({ pickup, deadlineLabel, donorName }) {
  return (
    <div className="rounded-xl border border-forest/25 bg-forest/5 p-5">
      <h3 className="font-sans text-base font-semibold text-forest">Your pickup details</h3>
      <p className="mt-1 text-sm text-ink/70">Shared with you because your request was approved. Please keep it private.</p>
      <dl className="mt-4 space-y-3.5">
        <Row icon={MapPin} label="Exact pickup address">
          {pickup.address}
        </Row>
        {pickup.privateNotes && (
          <Row icon={KeyRound} label="Private pickup notes">
            {pickup.privateNotes}
          </Row>
        )}
        {pickup.publicNotes && (
          <Row icon={Info} label="Pickup instructions">
            {pickup.publicNotes}
          </Row>
        )}
        <Row icon={Clock} label="Pick up by">
          {deadlineLabel}
        </Row>
        {donorName && (
          <Row icon={Store} label="Donor">
            {donorName}
          </Row>
        )}
      </dl>
    </div>
  );
}
