import { motion } from "framer-motion";
import { BadgeCheck, Check, Clock, PackageCheck } from "lucide-react";
import { STATUS_FLOW } from "@/lib/requestUtils";
import { cn } from "@/lib/cn";

const steps = [
  { id: "pending", label: "Pending", icon: Clock },
  { id: "approved", label: "Approved", icon: BadgeCheck },
  { id: "collected", label: "Collected", icon: PackageCheck },
];

/**
 * Pending -> Approved -> Collected. Completed steps show a tick, the current step is orange,
 * and the line between steps fills as the request progresses. "Collected" is the final state,
 * so it shows as complete rather than "in progress".
 */
export default function RequestStatusTracker({ status, className }) {
  const current = STATUS_FLOW.indexOf(status);

  return (
    <ol aria-label="Request status" className={cn("flex items-start", className)}>
      {steps.map(({ id, label, icon: Icon }, i) => {
        const done = i < current || (i === current && status === "collected");
        const active = i === current && !done;
        const stateText = done ? "completed" : active ? "current step" : "not reached yet";
        return (
          <li key={id} aria-current={active ? "step" : undefined} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2 bg-forest/15" aria-hidden="true">
                <motion.span
                  className="block h-full origin-left bg-forest"
                  initial={false}
                  animate={{ scaleX: i <= current ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            )}
            <span
              className={cn(
                "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors duration-300",
                done && "border-forest bg-forest text-ivory",
                active && "border-citrus bg-citrus text-ink",
                !done && !active && "border-forest/20 bg-white text-forest/50",
              )}
            >
              {done ? <Check className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
            </span>
            <span className={cn("mt-2.5 text-sm font-semibold", done || active ? "text-ink" : "text-ink/60")}>
              {label}
              <span className="sr-only">, {stateText}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
