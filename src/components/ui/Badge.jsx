import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-forest/8 text-forest",
  urgent: "bg-citrus/25 text-ink",
  onImage: "bg-white/95 text-forest",
  high: "bg-citrus text-ink",
  solid: "bg-forest text-ivory",
};

/** Small status/category pill. */
export default function Badge({ tone = "neutral", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
