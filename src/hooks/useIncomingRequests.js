import { useCallback, useEffect, useState } from "react";
import { fetchIncomingRequests } from "@/services/requestService";
import { friendlyDonationError } from "@/lib/donationErrors";
import { useNotifications } from "./useNotifications";

/**
 * Requests on the signed-in donor's own donations. Refreshes when a live notification arrives
 * (a new request, a cancellation) and when the tab regains focus.
 */
export function useIncomingRequests() {
  const { version } = useNotifications();
  const [state, setState] = useState({ requests: [], loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    fetchIncomingRequests()
      .then((requests) => !cancelled && setState({ requests, loading: false, error: null }))
      .catch((error) => {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[incoming requests]", error);
        setState({ requests: [], loading: false, error: friendlyDonationError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, version]);

  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return { ...state, reload };
}
