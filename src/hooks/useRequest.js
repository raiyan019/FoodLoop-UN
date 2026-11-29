import { useSyncExternalStore } from "react";
import { requestStore } from "@/lib/requestStore";

/** The current demo request for a listing, or null. Re-renders when it changes. */
export function useRequest(listingId) {
  const all = useSyncExternalStore(requestStore.subscribe, requestStore.getSnapshot);
  return all[listingId] ?? null;
}
