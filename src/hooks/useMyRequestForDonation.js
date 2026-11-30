import { useCallback, useEffect, useState } from "react";
import { fetchMyRequestForDonation } from "@/services/requestService";
import { fetchPrivateDetails } from "@/services/donationService";
import { friendlyDonationError } from "@/lib/donationErrors";
import { useNotifications } from "./useNotifications";

/**
 * The receiver's latest request on one donation, plus the exact pickup address when (and only when)
 * the request is approved. The address query is simply not made otherwise, and the database would
 * return nothing for it anyway.
 */
export function useMyRequestForDonation(donationId, userId) {
  const { version } = useNotifications();
  const [state, setState] = useState({ request: null, pickup: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const request = await fetchMyRequestForDonation(donationId, userId);
        const pickup = request?.status === "approved" ? await fetchPrivateDetails(donationId) : null;
        if (!cancelled) setState({ request, pickup, loading: false, error: null });
      } catch (error) {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[my request]", error);
        setState({ request: null, pickup: null, loading: false, error: friendlyDonationError(error) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [donationId, userId, attempt, version]);

  return { ...state, reload };
}
