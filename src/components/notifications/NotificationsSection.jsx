import { useState } from "react";
import { Link } from "react-router-dom";
import { Ban, Bell, CheckCheck, CircleCheck, CircleX, Inbox, PackageCheck } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { timeAgo } from "@/lib/requestMapper";
import { cn } from "@/lib/cn";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

const ICONS = {
  request_received: Inbox,
  request_approved: CircleCheck,
  request_rejected: CircleX,
  request_cancelled: Ban,
  request_collected: PackageCheck,
  donation_cancelled: Ban,
};

const COLLAPSED = 5;

/** The signed-in user's notifications, written by database triggers when requests change. */
export default function NotificationsSection() {
  const { items, loading, error, unreadCount, markRead, markAllRead, reload } = useNotifications();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, COLLAPSED);

  return (
    <section aria-labelledby="notifications-heading" className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="notifications-heading" className="text-3xl text-forest sm:text-4xl">
            Notifications
          </h2>
          {unreadCount > 0 && <Badge tone="high">{unreadCount} unread</Badge>}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>

      <div className="mt-6">
        {loading && items.length === 0 ? (
          <p role="status" className="text-ink/65">
            Loading notifications&hellip;
          </p>
        ) : error && items.length === 0 ? (
          <div role="alert" className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-10 text-center">
            <p className="mx-auto max-w-md leading-relaxed text-ink/75">{error}</p>
            <Button onClick={reload} className="mt-5">
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-card border border-dashed border-forest/25 bg-white px-6 py-10 text-center">
            <Bell className="mx-auto h-6 w-6 text-forest/70" aria-hidden="true" />
            <p className="mt-3 text-ink/70">Nothing yet. You&apos;ll be notified here when a request is made or its status changes.</p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-forest/10 overflow-hidden rounded-card border border-forest/10 bg-white">
              {visible.map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                return (
                  <li key={n.id} className={cn("flex gap-4 p-4 sm:p-5", !n.is_read && "bg-forest/[0.04]")}>
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest/8 text-forest">
                      <Icon className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {n.title}
                        {!n.is_read && <span className="sr-only"> (unread)</span>}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink/75 [overflow-wrap:anywhere]">{n.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                        <span className="text-ink/60">{timeAgo(n.created_at)}</span>
                        {n.related_donation_id && (
                          <Link
                            to={`/donations/${n.related_donation_id}`}
                            onClick={() => !n.is_read && markRead(n.id)}
                            className="font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4"
                          >
                            View donation
                          </Link>
                        )}
                        {!n.is_read && (
                          <button type="button" onClick={() => markRead(n.id)} className="rounded-sm font-semibold text-forest hover:underline">
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                    {!n.is_read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-citrus" aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
            {items.length > COLLAPSED && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mt-4 rounded-sm text-sm font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4"
              >
                {showAll ? "Show fewer" : `Show all ${items.length}`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
