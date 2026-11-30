import { useContext } from "react";
import { NotificationsContext } from "@/context/NotificationsContext";

/** { items, loading, error, unreadCount, version, reload, markRead, markAllRead } */
export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("useNotifications must be used inside <NotificationsProvider>");
  return context;
}
