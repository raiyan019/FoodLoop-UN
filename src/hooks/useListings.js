import { useCallback, useEffect, useState } from "react";
import { listings as sampleListings } from "@/data/listings";
import { fetchAvailableDonations, fetchDonation } from "@/services/donationService";
import { friendlyDonationError } from "@/lib/donationErrors";
import { useAuth } from "./useAuth";

/**
 * Where the listings come from. This is what makes real vs sample data impossible to confuse:
 *
 *   source "live"    Real donations from the database (the normal case when signed in).
 *   source "sample"  Bundled demo data, shown ONLY as a labelled fallback, with `reason`:
 *       "unconfigured"  Supabase is not connected
 *       "signed_out"    Visitor is not logged in (the database only serves signed-in members)
 *       "empty"         Connected, but nobody has shared anything yet
 *
 * A failed request is NOT papered over with sample data: it surfaces as `error` with a retry.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAMPLE = (reason) => ({ listings: sampleListings, loading: false, error: null, source: "sample", reason });

// Remembers the last list per user so going Back from a details page is instant (it still refreshes
// quietly in the background). Cleared whenever something is created, edited or cancelled.
let cache = null;
export function invalidateListingsCache() {
  cache = null;
}

export function useListings() {
  const { status, user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState({ listings: [], loading: true, error: null, source: "live", reason: null });
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    cache = null;
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (status === "loading") return; // still checking for a saved session
    if (status === "unconfigured") return setState(SAMPLE("unconfigured"));
    if (!userId) return setState(SAMPLE("signed_out"));

    let cancelled = false;
    const cached = cache && cache.userId === userId ? cache : null;
    if (cached) setState({ listings: cached.listings, loading: false, error: null, source: "live", reason: null });
    else setState((s) => ({ ...s, loading: true, error: null }));

    fetchAvailableDonations()
      .then((rows) => {
        if (cancelled) return;
        cache = { userId, listings: rows };
        setState(
          rows.length > 0
            ? { listings: rows, loading: false, error: null, source: "live", reason: null }
            : SAMPLE("empty"),
        );
      })
      .catch((error) => {
        if (cancelled || cached) return; // keep showing the cached list if a background refresh fails
        if (import.meta.env.DEV) console.error("[listings]", error);
        setState({ listings: [], loading: false, error: friendlyDonationError(error), source: "live", reason: null });
      });

    return () => {
      cancelled = true;
    };
  }, [status, userId, attempt]);

  return { ...state, reload };
}

/**
 * One listing by id. Ids shaped like d-1048 are bundled sample listings (the homepage links to them);
 * UUIDs are real donations fetched from the database.
 *   reason "signed_out" | "unconfigured" => a real donation can't be loaded; the page shows why.
 */
export function useListing(id) {
  const { status, user } = useAuth();
  const userId = user?.id ?? null;
  const isReal = UUID.test(id ?? "");
  const [state, setState] = useState({ listing: null, loading: true, error: null, reason: null });
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!isReal) return;
    if (status === "loading") return;
    if (status === "unconfigured") return setState({ listing: null, loading: false, error: null, reason: "unconfigured" });
    if (!userId) return setState({ listing: null, loading: false, error: null, reason: "signed_out" });

    let cancelled = false;
    const hit = cache && cache.userId === userId ? cache.listings.find((l) => l.id === id) : null;
    if (hit) setState({ listing: hit, loading: false, error: null, reason: null });
    else setState({ listing: null, loading: true, error: null, reason: null });

    fetchDonation(id)
      .then((listing) => !cancelled && setState({ listing, loading: false, error: null, reason: null }))
      .catch((error) => {
        if (cancelled || hit) return;
        if (import.meta.env.DEV) console.error("[listing]", error);
        setState({ listing: null, loading: false, error: friendlyDonationError(error), reason: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id, isReal, status, userId, attempt]);

  if (!isReal) {
    return { listing: sampleListings.find((l) => l.id === id) ?? null, loading: false, error: null, reason: null, reload };
  }
  return { ...state, reload };
}
