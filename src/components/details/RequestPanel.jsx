import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import Button from "@/components/ui/Button";
import { formatPickup } from "@/lib/listingUtils";

/**
 * Demo request flow. It only changes local React state: nothing is sent anywhere, and the
 * copy says so. Replaced by a real request (Supabase) once accounts exist.
 * Focus moves to the confirmation heading, and back to the button if the request is cancelled.
 */
export default function RequestPanel({ listing }) {
  const [requested, setRequested] = useState(false);
  const headingRef = useRef(null);
  const buttonRef = useRef(null);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current) return;
    (requested ? headingRef : buttonRef).current?.focus();
  }, [requested]);

  const toggle = (value) => {
    touched.current = true;
    setRequested(value);
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {requested ? (
        <motion.div
          key="done"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="status"
        >
          <div className="flex items-start gap-4">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-ivory">
              <Check className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="text-3xl leading-tight text-forest focus:outline-none">
                Request recorded (demo)
              </h2>
              <p className="mt-2 leading-relaxed text-ink/75">
                Nothing has been sent to {listing.donor}. In the live app they would be notified, and you would confirm
                pickup by {formatPickup(listing)} in {listing.area}.
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button variant="outline" onClick={() => toggle(false)} className="flex-1">
              Cancel request
            </Button>
            <Button to="/explore" variant="primary" className="flex-1">
              Browse more food
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Button ref={buttonRef} variant="accent" size="lg" onClick={() => toggle(true)} className="w-full">
            Request Donation
          </Button>
          <p className="mt-3 text-center text-sm text-ink/65">
            Demo: no request is sent to the donor yet.{" "}
            <Link to="/explore" className="font-semibold text-forest underline underline-offset-2">
              Keep browsing
            </Link>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
