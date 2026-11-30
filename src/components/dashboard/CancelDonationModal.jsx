import { useState } from "react";
import { cancelDonation } from "@/services/donationService";
import { invalidateListingsCache } from "@/hooks/useListings";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import FormAlert from "@/components/auth/FormAlert";

/** Asks for confirmation, then really cancels the donation in the database. */
export default function CancelDonationModal({ donation, onClose, onCancelled }) {
  return (
    <Modal open={Boolean(donation)} onClose={onClose} labelledBy="cancel-title">
      {donation && <Body donation={donation} onClose={onClose} onCancelled={onCancelled} />}
    </Modal>
  );
}

function Body({ donation, onClose, onCancelled }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await cancelDonation(donation.id);
    if (result.ok) {
      invalidateListingsCache(); // so it disappears from Explore straight away
      onCancelled();
    } else {
      setError(result.message);
      setBusy(false);
    }
  };

  return (
    <div className="p-6 sm:p-9">
      <h2 id="cancel-title" className="text-4xl leading-tight text-forest">
        Cancel this donation?
      </h2>
      <p className="mt-3 leading-relaxed text-ink/75">
        <strong className="text-ink">{donation.title}</strong> will be removed from Explore Food and nobody will be able to request it. This
        can&apos;t be undone.
      </p>
      {error && <FormAlert className="mt-5">{error}</FormAlert>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={onClose} disabled={busy} className="flex-1">
          Keep it
        </Button>
        <Button variant="accent" onClick={confirm} disabled={busy} aria-busy={busy} className="flex-1 disabled:opacity-70">
          {busy ? "Cancelling…" : "Yes, cancel donation"}
        </Button>
      </div>
    </div>
  );
}
