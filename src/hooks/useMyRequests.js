import { useCallback, useEffect, useState } from "react";
import { fetchMyRequests } from "@/services/requestService";
import { friendlyDonationError } from "@/lib/donationErrors";
import { useNotifications } from "./useNotifications";

/** The signed-in receiver's own requests (with pickup details for approved ones). Refreshes on live events and tab focus. */
export function useMyRequests(userId) {
  const { version } = useNotifications();
  const [state, setState] = useState({ requests: [], loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchMyRequests(userId)
      .then((requests) => !cancelled && setState({ requests, loading: false, error: null }))
      .catch((error) => {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[my requests]", error);
        setState({ requests: [], loading: false, error: friendlyDonationError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt, version]);

  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return { ...state, reload };
}
