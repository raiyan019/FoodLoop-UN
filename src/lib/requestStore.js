// Demo request store. In-memory only: lives for this browser tab and is cleared on reload.
// Nothing is sent anywhere. Shaped like a tiny external store (subscribe / getSnapshot) so the
// UI code won't change when it is replaced by real Supabase calls.
import { nextStatus } from "./requestUtils.js";

let requests = {}; // listingId -> request
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export const requestStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => requests,

  create(listingId, { quantity, message }) {
    const request = { listingId, quantity, message, status: "pending", createdAt: Date.now() };
    requests = { ...requests, [listingId]: request };
    emit();
    return request;
  },

  /** Demo only: stands in for the donor approving, then the collector collecting. */
  advance(listingId) {
    const current = requests[listingId];
    const status = current && nextStatus(current.status);
    if (!status) return;
    requests = { ...requests, [listingId]: { ...current, status } };
    emit();
  },

  cancel(listingId) {
    if (!requests[listingId]) return;
    const { [listingId]: _removed, ...rest } = requests;
    requests = rest;
    emit();
  },
};
