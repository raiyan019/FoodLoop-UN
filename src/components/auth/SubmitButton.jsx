import { LoaderCircle } from "lucide-react";
import Button from "@/components/ui/Button";

/** Submit button with a loading state. `disabled` while busy also prevents double submissions. */
export default function SubmitButton({ loading, loadingText, children, className }) {
  return (
    <Button type="submit" variant="primary" size="lg" disabled={loading} aria-busy={loading} className={`w-full disabled:cursor-not-allowed disabled:opacity-70 ${className ?? ""}`}>
      {loading && <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />}
      {loading ? loadingText : children}
    </Button>
  );
}
