import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { friendlyDonationError } from "@/lib/donationErrors";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from "@/services/notificationService";

export const NotificationsContext = createContext(null);

/**
 * The signed-in user's notifications, shared by the navbar badge and the dashboard list.
 * Loads on sign-in, refreshes when the tab regains focus, and updates live via Realtime when enabled.
 * `version` goes up on every live event so other lists (requests) can refresh at the same moment.
 */
export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState({ items: [], loading: false, error: null });
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const items = await fetchNotifications();
      setState({ items, loading: false, error: null });
    } catch (error) {
      if (import.meta.env.DEV) console.error("[notifications]", error);
      setState((s) => ({ ...s, loading: false, error: friendlyDonationError(error) }));
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setState({ items: [], loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    load();
    const unsubscribe = subscribeToNotifications(userId, () => {
      setVersion((v) => v + 1);
      load();
    });
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, load]);

  const markRead = useCallback(async (id) => {
    setState((s) => ({ ...s, items: s.items.map((n) => (n.id === id ? { ...n, is_read: true } : n)) })); // optimistic
    try {
      await markNotificationRead(id);
    } catch {
      load(); // put the real state back if it failed
    }
  }, [load]);

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    setState((s) => ({ ...s, items: s.items.map((n) => ({ ...n, is_read: true })) }));
    try {
      await markAllNotificationsRead(userId);
    } catch {
      load();
    }
  }, [userId, load]);

  const value = useMemo(
    () => ({ ...state, unreadCount: state.items.filter((n) => !n.is_read).length, version, reload: load, markRead, markAllRead }),
    [state, version, load, markRead, markAllRead],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}
