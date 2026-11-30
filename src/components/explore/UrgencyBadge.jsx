import { CalendarDays, Clock, Timer } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { getUrgency } from "@/lib/listingUtils";

const meta = {
  high: { label: "High urgency", tone: "high", Icon: Timer },
  today: { label: "Available today", tone: "solid", Icon: Clock },
  tomorrow: { label: "Pickup tomorrow", tone: "onImage", Icon: CalendarDays },
  later: { label: "Scheduled", tone: "onImage", Icon: CalendarDays },
};

/** Solid-background urgency pill. Default suits photos; surface="light" suits white cards. */
export default function UrgencyBadge({ listing, className, surface = "image" }) {
  const urgency = getUrgency(listing);
  const { label, Icon } = meta[urgency];
  const tone = surface === "light" && (urgency === "tomorrow" || urgency === "later") ? "neutral" : meta[urgency].tone;
  return (
    <Badge tone={tone} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}
