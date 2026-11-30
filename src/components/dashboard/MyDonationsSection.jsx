import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { useMyDonations } from "@/hooks/useMyDonations";
import Button from "@/components/ui/Button";
import CancelDonationModal from "./CancelDonationModal";
import MyDonationRow from "./MyDonationRow";

function RowSkeleton() {
  return (
    <div className="flex flex-col gap-5 rounded-card border border-forest/10 bg-white p-4 motion-safe:animate-pulse sm:flex-row sm:items-center sm:p-5" aria-hidden="true">
      <div className="h-40 w-full shrink-0 rounded-xl bg-sand sm:h-24 sm:w-32" />
      <div className="flex-1 space-y-3">
        <div className="h-6 w-2/3 rounded bg-sand" />
        <div className="h-4 w-1/2 rounded bg-sand" />
      </div>
    </div>
  );
}

/** The signed-in donor's own donations. The database only ever returns this donor's rows. */
export default function MyDonationsSection({ userId, refreshKey }) {
  const { donations, loading, error, reload } = useMyDonations(userId, refreshKey);
  const [cancelling, setCancelling] = useState(null);

  return (
    <section aria-labelledby="mine-heading" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="mine-heading" className="text-3xl text-forest sm:text-4xl">
          Your donations
        </h2>
        <Button to="/donate">Donate Food</Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div aria-busy="true" className="space-y-4">
            <p className="sr-only">Loading your donations</p>
            <RowSkeleton />
            <RowSkeleton />
          </div>
        ) : error ? (
          <div role="alert" className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-12 text-center">
            <CircleAlert className="mx-auto h-6 w-6 text-forest" aria-hidden="true" />
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/75">{error}</p>
            <Button onClick={reload} className="mt-6">
              Try again
            </Button>
          </div>
        ) : donations.length === 0 ? (
          <div className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-14 text-center">
            <p className="font-display text-3xl text-forest">You haven&apos;t shared any food yet.</p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">
              Got surplus food? List it in a couple of minutes and it will appear here.
            </p>
            <Button to="/donate" className="mt-7">
              Share your first donation
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {donations.map((donation) => (
              <MyDonationRow key={donation.id} donation={donation} onCancel={setCancelling} />
            ))}
          </ul>
        )}
      </div>

      <CancelDonationModal
        donation={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={() => {
          setCancelling(null);
          reload();
        }}
      />
    </section>
  );
}
