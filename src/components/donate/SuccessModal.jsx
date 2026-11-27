import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { donateCategories, storageOptions, units } from "@/data/donateOptions";
import { formatDeadline, formatQuantity } from "@/lib/donationUtils";
import Button from "@/components/ui/Button";

/**
 * Uses the native <dialog> element: the browser provides the focus trap, Escape to close,
 * an inert background and focus return to the Publish button. We only add styling and
 * background scroll lock.
 */
export default function SuccessModal({ open, values, onEdit, onReset }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const rows = open
    ? [
        ["Food", values.title.trim()],
        ["Category", donateCategories.find((c) => c.id === values.category)?.label],
        ["Quantity", formatQuantity(values.quantity, values.unit, units)],
        ["Pickup area", values.area.trim()],
        ["Pickup address", values.address.trim()],
        ["Pick up by", formatDeadline(values.date, values.time)],
        ["Storage", storageOptions.find((s) => s.value === values.storage)?.label],
        ["Allergens", values.allergens.trim() || "None listed"],
      ]
    : [];

  return (
    <dialog
      ref={ref}
      aria-labelledby="success-title"
      onClose={onEdit}
      onClick={(e) => e.target === e.currentTarget && onEdit()}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-panel bg-ivory p-0 text-ink shadow-ticket backdrop:bg-ink/60"
    >
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative max-h-[90dvh] overflow-y-auto p-6 sm:p-9"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-ivory">
            <Check className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 id="success-title" className="mt-5 text-4xl leading-tight text-forest">
            Your donation is ready to review
          </h2>
          <p className="mt-3 leading-relaxed text-ink/75">
            Demo mode: this has not been saved or published, because FoodLoop has no backend yet. Once accounts and
            the database are connected, publishing will put it on Explore.
          </p>

          <dl className="mt-7 divide-y divide-forest/10 rounded-card border border-forest/10 bg-white px-5">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-4">
                <dt className="text-sm text-ink/65">{label}</dt>
                <dd className="font-semibold text-ink [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={onEdit} className="flex-1">
              Back to edit
            </Button>
            <Button variant="outline" onClick={onReset} className="flex-1">
              Donate something else
            </Button>
          </div>

          <button
            type="button"
            onClick={onEdit}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-forest/70 hover:bg-forest/8 hover:text-forest"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </dialog>
  );
}
