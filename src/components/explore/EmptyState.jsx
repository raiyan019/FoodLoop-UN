import { SearchX } from "lucide-react";
import Button from "@/components/ui/Button";

export default function EmptyState({ query, onClear }) {
  const term = query.trim();
  return (
    <div className="mt-10 rounded-panel border border-dashed border-forest/25 bg-white px-6 py-16 text-center sm:py-20">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest/8 text-forest">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-6 text-3xl text-forest sm:text-4xl">
        {term ? `Nothing found for \u201C${term}\u201D` : "No food matches these filters"}
      </h3>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">
        Try a different word, another area or a broader category. New surplus is listed throughout the day.
      </p>
      <Button onClick={onClear} className="mt-8">
        Clear filters
      </Button>
    </div>
  );
}
