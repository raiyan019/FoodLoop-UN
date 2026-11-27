import { useEffect, useState } from "react";
import { listings } from "@/data/listings";

// Shaped like a real data hook ({ listings, loading, error }) so swapping in Supabase later
// only changes this file. The short delay stands in for a network request, and only runs
// the first time per visit so coming back from a details page is instant.
let hasLoaded = false;

export function useListings() {
  const [loading, setLoading] = useState(!hasLoaded);

  useEffect(() => {
    if (hasLoaded) return;
    const timer = setTimeout(() => {
      hasLoaded = true;
      setLoading(false);
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  return { listings, loading, error: null };
}
