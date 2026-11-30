import { CircleAlert } from "lucide-react";
import Button from "@/components/ui/Button";

/** Shown when loading real listings fails. Offers a retry instead of hiding the problem behind sample data. */
export default function ListingsError({ message, onRetry }) {
  return (
    <div role="alert" className="mt-10 rounded-panel border border-dashed border-forest/25 bg-white px-6 py-16 text-center sm:py-20">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest/8 text-forest">
        <CircleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-6 text-3xl text-forest sm:text-4xl">We couldn&apos;t load the listings</h3>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">{message}</p>
      <Button onClick={onRetry} className="mt-8">
        Try again
      </Button>
    </div>
  );
}
