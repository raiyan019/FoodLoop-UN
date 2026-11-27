import { cn } from "@/lib/cn";

/** Toggle-button group. Scrolls sideways on phones, wraps on larger screens. */
export default function CategoryFilter({ categories, counts, value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {categories.map((c) => {
        const selected = value === c.id;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(c.id)}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full border px-5 text-[0.95rem] font-semibold transition-colors duration-200",
              selected
                ? "border-forest bg-forest text-ivory"
                : "border-forest/20 bg-white text-forest hover:border-forest",
            )}
          >
            {c.label}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs tabular-nums",
                selected ? "bg-ivory/20 text-ivory" : "bg-forest/8 text-forest/80",
              )}
            >
              <span className="sr-only">, </span>
              {counts[c.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
