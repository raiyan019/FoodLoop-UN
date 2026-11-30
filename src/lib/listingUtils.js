// Pure helpers for listings. No React and no "@/" imports, so they are easy to test.

export const DEFAULT_SORT = "recent";

const minutesOf = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** Minutes from "today 00:00" until pickup. Used for sorting by deadline. */
export const pickupOrder = (listing) => listing.pickupDay * 1440 + minutesOf(listing.pickupTime);

export function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Today, 6:30 PM" / "Tomorrow, 10:00 AM" / "Sat, 5 Dec, 6:30 PM" (any other day, needs `pickupAt`) */
export function formatPickup(listing) {
  const time = formatTime(listing.pickupTime);
  if (listing.pickupDay === 0) return `Today, ${time}`;
  if (listing.pickupDay === 1 || !listing.pickupAt) return `Tomorrow, ${time}`;
  const d = new Date(listing.pickupAt);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}, ${time}`;
}

/**
 * Urgency is derived from the pickup deadline so labels can never disagree with it:
 * - later:    pickup is two or more days away (real listings can be scheduled ahead)
 * - tomorrow: pickup is the next day
 * - high:     today, at 5:00 PM or earlier
 * - today:    today, later than 5:00 PM
 */
export function getUrgency(listing) {
  if (listing.pickupDay > 1) return "later";
  if (listing.pickupDay > 0) return "tomorrow";
  return pickupOrder(listing) <= 17 * 60 ? "high" : "today";
}

export function formatListedAgo(minutes) {
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} hr ago`;
}

/** Search matches food name, donor name and area. Every word typed must match something. */
export function filterListings(list, { query = "", category = "all", area = "all" }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((l) => {
    if (category !== "all" && l.categoryId !== category) return false;
    if (area !== "all" && l.area !== area) return false;
    const haystack = `${l.title} ${l.donor} ${l.area}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export function sortListings(list, sort) {
  const copy = [...list];
  if (sort === "deadline") return copy.sort((a, b) => pickupOrder(a) - pickupOrder(b));
  if (sort === "nearest") return copy.sort((a, b) => a.distanceKm - b.distanceKm);
  return copy.sort((a, b) => a.listedMinutesAgo - b.listedMinutesAgo);
}

/** Per-category counts, honouring the current search and area but not the category itself. */
export function countByCategory(list, categories, { query, area }) {
  const base = filterListings(list, { query, area, category: "all" });
  return Object.fromEntries(
    categories.map((c) => [c.id, c.id === "all" ? base.length : base.filter((l) => l.categoryId === c.id).length]),
  );
}
