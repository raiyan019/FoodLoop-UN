// Pure helpers for the request flow and the details page. No React, no "@/" imports (tested in Node).
import { getUrgency } from "./listingUtils.js";

export const STATUS_FLOW = ["pending", "approved", "collected"];
export const STATUS_LABEL = { pending: "Pending Approval", approved: "Approved", collected: "Collected" };

export const nextStatus = (status) => STATUS_FLOW[STATUS_FLOW.indexOf(status) + 1] ?? null;

// Whole numbers for countable units; decimals only for weight.
const allowsDecimals = (unit) => ["kg", "kilograms", "litres"].includes(unit);

/**
 * Rules from the brief: the requested quantity must be positive and no more than what is available.
 * Returns { field: "message" }; empty object when valid.
 */
export function validateRequest({ quantity, confirmed }, listing) {
  const e = {};
  const raw = String(quantity).trim();
  const { quantityAmount: max, quantityUnit: unit } = listing;

  if (!raw) e.quantity = "Enter how much you would like to collect.";
  else if (!/^\d+(\.\d+)?$/.test(raw) || Number(raw) <= 0) e.quantity = "Enter a number greater than 0.";
  else if (!allowsDecimals(unit) && !Number.isInteger(Number(raw))) e.quantity = `Enter a whole number of ${unit}.`;
  else if (Number(raw) > max) e.quantity = `Only ${max} ${unit} available. Enter ${max} or fewer.`;

  if (!confirmed) e.confirmed = "Please confirm you can collect it in time.";
  return e;
}

export function getAvailability(listing) {
  // Real donations carry a status. Only the donor (or someone who requested it) can ever see a non-available one.
  if (listing.status && listing.status !== "available") {
    return { label: listing.status.charAt(0).toUpperCase() + listing.status.slice(1), note: "Not open for requests" };
  }
  return getUrgency(listing) === "high"
    ? { label: "Available", note: "Pickup closing soon" }
    : { label: "Available", note: "Open for requests" };
}

/** Ranks other listings by similarity: same category, then same area, then closest distance. */
export function getSimilarListings(listing, all, count = 3) {
  return all
    .filter((l) => l.id !== listing.id)
    .map((l) => ({
      l,
      score: (l.categoryId === listing.categoryId ? 3 : 0) + (l.area === listing.area ? 2 : 0),
      gap: Math.abs(l.distanceKm - listing.distanceKm),
    }))
    .sort((a, b) => b.score - a.score || a.gap - b.gap)
    .slice(0, count)
    .map((x) => x.l);
}
