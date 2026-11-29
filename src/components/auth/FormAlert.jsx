import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/cn";

/** Form-level message. Errors use role="alert" (announced at once); success uses role="status". */
export default function FormAlert({ tone = "error", children, className }) {
  const error = tone === "error";
  const Icon = error ? CircleAlert : CircleCheck;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed",
        error ? "border-red-700/30 bg-red-50 text-red-900" : "border-forest/25 bg-forest/5 text-forest",
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
