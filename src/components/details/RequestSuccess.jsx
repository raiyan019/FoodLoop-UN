import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { STATUS_LABEL } from "@/lib/requestUtils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import RequestStatusTracker from "./RequestStatusTracker";

/** Success state shown inside the request modal. Honest about being a demo. */
export default function RequestSuccess({ listing, request, onClose }) {
  const headingRef = useRef(null);

  // The form that had focus is gone, so move focus to the new heading (also announces it).
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="relative max-h-[90dvh] overflow-y-auto p-6 text-center sm:p-9">
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest text-ivory"
      >
        <Check className="h-8 w-8" aria-hidden="true" />
      </motion.span>

      <h2 id="request-title" ref={headingRef} tabIndex={-1} className="mt-6 text-4xl leading-tight text-forest focus:outline-none sm:text-5xl">
        Request sent successfully!
      </h2>
      <p className="mx-auto mt-4 max-w-md leading-relaxed text-ink/80">
        Your request has been sent to the donor. You&apos;ll be notified when it&apos;s reviewed.
      </p>
      <p className="mx-auto mt-3 max-w-md rounded-xl bg-citrus/20 px-4 py-3 text-sm leading-relaxed text-ink/85">
        Demo mode: nothing was actually sent to {listing.donor}, and no notification will arrive.
      </p>

      <dl className="mt-7 divide-y divide-forest/10 rounded-card border border-forest/10 bg-white px-5 text-left">
        <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm text-ink/65">Donation</dt>
          <dd className="font-semibold text-ink">{listing.title}</dd>
        </div>
        <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm text-ink/65">Requested quantity</dt>
          <dd className="font-semibold text-ink">
            {request.quantity} {listing.quantityUnit}
          </dd>
        </div>
        <div className="grid items-center gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm text-ink/65">Request status</dt>
          <dd>
            <Badge tone="high">{STATUS_LABEL[request.status]}</Badge>
          </dd>
        </div>
      </dl>

      <RequestStatusTracker status={request.status} className="mt-8" />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={onClose} className="flex-1">
          View my request
        </Button>
        <Button to="/explore" variant="outline" className="flex-1">
          Browse more food
        </Button>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-forest/70 hover:bg-forest/8 hover:text-forest"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
