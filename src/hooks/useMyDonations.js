import { useCallback, useEffect, useState } from "react";
import { fetchMyDonations } from "@/services/donationService";
import { friendlyDonationError } from "@/lib/donationErrors";

/** The signed-in donor's own donations. Row Level Security guarantees these can only be their own. */
export function useMyDonations(userId, refreshKey = 0) {
  const [state, setState] = useState({ donations: [], loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchMyDonations(userId)
      .then((donations) => !cancelled && setState({ donations, loading: false, error: null }))
      .catch((error) => {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[my donations]", error);
        setState({ donations: [], loading: false, error: friendlyDonationError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt, refreshKey]);

  return { ...state, reload };
}
