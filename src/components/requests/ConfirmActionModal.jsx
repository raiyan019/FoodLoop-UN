import { useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import FormAlert from "@/components/auth/FormAlert";

/**
 * Confirmation dialog for actions that matter (approve, reject, mark collected, cancel).
 * `onConfirm` must return { ok, message? }. On success the dialog closes; on failure it stays open
 * and shows the message. Children only mount while open, so it resets every time.
 */
export default function ConfirmActionModal({ open, title, children, confirmLabel, busyLabel = "Working…", keepLabel = "Go back", onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="confirm-title">
      {open && (
        <Body title={title} confirmLabel={confirmLabel} busyLabel={busyLabel} keepLabel={keepLabel} onConfirm={onConfirm} onClose={onClose}>
          {children}
        </Body>
      )}
    </Modal>
  );
}

function Body({ title, children, confirmLabel, busyLabel, keepLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    if (busy) return; // ignore double clicks
    setBusy(true);
    setError("");
    const result = await onConfirm();
    if (result.ok) {
      onClose();
    } else {
      setError(result.message);
      setBusy(false);
    }
  };

  return (
    <div className="p-6 sm:p-9">
      <h2 id="confirm-title" className="text-4xl leading-tight text-forest">
        {title}
      </h2>
      <div className="mt-3 leading-relaxed text-ink/75">{children}</div>
      {error && <FormAlert className="mt-5">{error}</FormAlert>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={onClose} disabled={busy} className="flex-1">
          {keepLabel}
        </Button>
        <Button variant="accent" onClick={confirm} disabled={busy} aria-busy={busy} className="flex-1 disabled:opacity-70">
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </div>
  );
}
