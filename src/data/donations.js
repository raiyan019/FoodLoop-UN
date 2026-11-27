// Homepage "Ready to collect" cards. Derived from the shared listings dataset so the homepage,
// Explore and Details always agree. Mark a listing `featured: true` in listings.js to show it here.
import { listings, getListing } from "./listings";
import { formatPickup, getUrgency } from "@/lib/listingUtils";

export const donations = listings
  .filter((l) => l.featured)
  .map((l) => ({
    ...l,
    pickupBy: formatPickup(l),
    urgent: getUrgency(l) !== "tomorrow",
  }));

export const getDonation = getListing;
