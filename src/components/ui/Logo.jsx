import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

/** FoodLoop wordmark + leaf mark. `tone="light"` for dark backgrounds. */
export default function Logo({ tone = "dark", className }) {
  const light = tone === "light";
  return (
    <Link
      to="/"
      aria-label="FoodLoop home"
      className={cn("inline-flex items-center gap-2.5", light ? "text-ivory" : "text-forest", className)}
    >
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="16" fill={light ? "#F8F7F1" : "#174B35"} />
        <path
          d="M9.5 19.5C9.5 13.5 14 10 22 10c0 7.5-4.2 11.5-10 11.5-.9 0-1.7-.1-2.5-.4z"
          fill={light ? "#174B35" : "#F8F7F1"}
        />
        <path
          d="M12.2 19.3 18.2 14"
          stroke={light ? "#F8F7F1" : "#174B35"}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display text-[1.65rem] leading-none tracking-tight">FoodLoop</span>
    </Link>
  );
}
