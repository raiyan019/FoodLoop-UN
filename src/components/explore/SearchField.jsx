import { useId } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export default function SearchField({ value, onChange, className }) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        Search by food, donor or area
      </label>
      <Search
        className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-forest/70"
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search food, donor or area"
        autoComplete="off"
        className="h-14 w-full rounded-full border border-forest/20 bg-white pl-[3.25rem] pr-12 text-base text-ink transition-colors placeholder:text-ink/60 hover:border-forest/40 focus-visible:border-forest [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-forest/70 hover:bg-forest/8 hover:text-forest"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
