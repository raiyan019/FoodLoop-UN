import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Accessible modal on the native <dialog> element: the browser provides the focus trap, Escape to
 * close, an inert page behind it and focus return to the button that opened it. This adds styling,
 * click-outside-to-close and background scroll lock. Children only mount while open, so their
 * state resets every time it is reopened.
 */
export default function Modal({ open, onClose, labelledBy, className, children }) {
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

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-xl rounded-panel bg-ivory p-0 text-ink shadow-ticket backdrop:bg-ink/60",
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
