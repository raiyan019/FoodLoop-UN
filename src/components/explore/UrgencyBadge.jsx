import { CalendarDays, Clock, Timer } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { getUrgency } from "@/lib/listingUtils";

const meta = {
  high: { label: "High urgency", tone: "high", Icon: Timer },
  today: { label: "Available today", tone: "solid", Icon: Clock },
  tomorrow: { label: "Pickup tomorrow", tone: "onImage", Icon: CalendarDays },
};

/** Solid-background urgency pill, readable on top of photos. */
export default function UrgencyBadge({ listing, className }) {
  const { label, tone, Icon } = meta[getUrgency(listing)];
  return (
    <Badge tone={tone} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}
