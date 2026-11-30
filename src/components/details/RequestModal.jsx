import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { LoaderCircle, X } from "lucide-react";
import { formatPickup } from "@/lib/listingUtils";
import { validateRequest } from "@/lib/requestUtils";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import FormAlert from "@/components/auth/FormAlert";
import { FieldError, TextAreaField, TextField } from "@/components/donate/FormControls";
import RequestSuccess from "./RequestSuccess";

const MESSAGE_LIMIT = 300;

/**
 * Request form, then the success state, inside one modal.
 * `onSubmit({ quantity, message })` must return a promise of { ok, request?, message? } (see requestService).
 * The quantity is checked here for instant feedback, and again by the database, which is what really decides.
 */
export default function RequestModal({ open, listing, onClose, onSubmit }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="request-title">
      <RequestDialogBody listing={listing} onClose={onClose} onSubmit={onSubmit} />
    </Modal>
  );
}

function RequestDialogBody({ listing, onClose, onSubmit }) {
  const [values, setValues] = useState({ quantity: "1", message: "", confirmed: false });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState(null);

  const errors = useMemo(() => validateRequest(values, listing), [values, listing]);
  const shown = (name) => (submitted || touched[name] ? errors[name] : undefined);
  const setField = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  const markTouched = (name) => setTouched((t) => ({ ...t, [name]: true }));

  if (sent) return <RequestSuccess listing={listing} request={sent} onClose={onClose} />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSubmitted(true);
    const first = ["quantity", "confirmed"].find((name) => errors[name]);
    if (first) {
      document.querySelector(`[data-field="${first}"]`)?.querySelector("input")?.focus();
      return;
    }
    setSending(true);
    setServerError("");
    const result = await onSubmit({ quantity: Number(values.quantity), message: values.message.trim() });
    if (result.ok) setSent(result.request);
    else {
      setServerError(result.message);
      setSending(false);
    }
  };

  return (
    <motion.form
      noValidate
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="relative max-h-[90dvh] overflow-y-auto p-6 sm:p-9"
    >
      <h2 id="request-title" className="pr-10 text-4xl leading-tight text-forest">
        Request This Food
      </h2>
      <p className="mt-2 leading-relaxed text-ink/70">Tell the donor how much you can collect.</p>

      <dl className="mt-6 divide-y divide-forest/10 rounded-card border border-forest/10 bg-white px-5">
        <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm text-ink/65">Food</dt>
          <dd className="font-semibold text-ink [overflow-wrap:anywhere]">{listing.title}</dd>
        </div>
        <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm text-ink/65">Quantity available</dt>
          <dd className="font-semibold text-ink">{listing.quantity}</dd>
        </div>
      </dl>

      <div className="mt-6 space-y-5">
        <TextField
          name="quantity"
          label="Quantity requested"
          required
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          hint={`Up to ${listing.quantity}.`}
          value={values.quantity}
          error={shown("quantity")}
          onChange={setField}
          onBlur={markTouched}
        />

        <div data-field="confirmed">
          <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-forest/15 bg-white p-4 transition-colors hover:border-forest/40 has-[:checked]:border-forest/50 has-[:checked]:bg-forest/5">
            <input
              type="checkbox"
              checked={values.confirmed}
              onChange={(e) => {
                setField("confirmed", e.target.checked);
                markTouched("confirmed");
              }}
              aria-describedby={shown("confirmed") ? "confirmed-error" : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-forest"
            />
            <span className="leading-relaxed text-ink/85">
              <span className="font-semibold text-ink">Pickup confirmation.</span> I can collect this from {listing.area} by{" "}
              {formatPickup(listing)}.
            </span>
          </label>
          <FieldError id="confirmed-error" error={shown("confirmed")} />
        </div>

        <TextAreaField
          name="message"
          label="Message to donor"
          rows={3}
          maxLength={MESSAGE_LIMIT}
          placeholder="e.g. I'm collecting for our community kitchen and can be there by 5 pm."
          value={values.message}
          onChange={setField}
          onBlur={markTouched}
        />
      </div>

      {serverError && <FormAlert className="mt-6">{serverError}</FormAlert>}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button type="submit" variant="accent" size="lg" disabled={sending} aria-busy={sending} className="flex-1 disabled:cursor-not-allowed disabled:opacity-70">
          {sending && <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />}
          {sending ? "Sending…" : "Confirm Request"}
        </Button>
        <Button variant="outline" size="lg" onClick={onClose} disabled={sending} className="flex-1">
          Cancel
        </Button>
      </div>
      <p className="mt-4 text-center text-sm text-ink/65">The donor decides whether to approve. You&apos;ll get a notification either way.</p>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-forest/70 hover:bg-forest/8 hover:text-forest"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </motion.form>
  );
}
