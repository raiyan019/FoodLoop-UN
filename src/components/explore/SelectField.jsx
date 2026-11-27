import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/** Native <select> (best accessibility and mobile behaviour) in the FoodLoop pill style. */
export default function SelectField({ label, hideLabel = false, icon: Icon, value, onChange, options, size = "md", className }) {
  const id = useId();
  const large = size === "lg";
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "shrink-0 text-sm font-semibold text-ink/70"}>
        {label}
      </label>
      <div className="relative min-w-0 flex-1">
        {Icon && (
          <Icon
            className={cn(
              "pointer-events-none absolute top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-forest/70",
              large ? "left-5" : "left-4",
            )}
            aria-hidden="true"
          />
        )}
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "w-full appearance-none rounded-full border border-forest/20 bg-white pr-11 font-medium text-ink transition-colors hover:border-forest/40 focus-visible:border-forest",
            large ? "h-14 text-base" : "h-11 text-[0.95rem]",
            Icon ? (large ? "pl-[3.25rem]" : "pl-11") : "pl-5",
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/70"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
