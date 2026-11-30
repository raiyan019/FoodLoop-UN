// Turns database rows into what the request screens display, and decides which actions are allowed.
// Pure (no React, no "@/" imports) so it is unit-tested. IMPORTANT: "allowed" here only decides which
// buttons to show. The database enforces every rule again, so a modified frontend gains nothing.
import { mapDonationRow } from "./donationMapper.js";
import { formatQuantity } from "./donationUtils.js";
import { formatPickup } from "./listingUtils.js";
import { units } from "../data/units.js";

const qty = (n, unit) => formatQuantity(n, unit, units);

/** Why a donor can't approve a pending request right now, or null if they can. */
export function approveBlockedReason({ status, donationStatus, pickupAt, requested, remaining, remainingText }, now = new Date()) {
  if (status !== "pending") return null;
  if (donationStatus === "reserved") return "This donation is fully reserved.";
  if (donationStatus !== "available") return "This donation is no longer open.";
  if (new Date(pickupAt) <= now) return "The pickup time has passed.";
  if (requested > remaining) return remaining <= 0 ? "Nothing is left to reserve." : `Only ${remainingText} left, which is less than this request.`;
  return null;
}

/** A row of the incoming_requests view (what a donor sees about requests on their own donations). */
export function mapIncomingRow(row, now = new Date()) {
  const unit = row.donation_unit;
  const requested = Number(row.requested_quantity);
  const remaining = Math.max(0, Number(row.donation_quantity) - Number(row.donation_reserved));
  const base = {
    status: row.status,
    donationStatus: row.donation_status,
    pickupAt: row.pickup_deadline,
    requested,
    remaining,
    remainingText: qty(remaining, unit),
  };
  const blocked = approveBlockedReason(base, now);
  return {
    id: row.request_id,
    donationId: row.donation_id,
    donationTitle: row.donation_title,
    unit,
    requestedText: qty(requested, unit),
    remainingText: base.remainingText,
    status: row.status,
    message: row.message ?? "",
    createdAt: row.created_at,
    pickupAt: row.pickup_deadline,
    receiverName: row.receiver_name,
    receiverType: row.receiver_type === "organisation" ? "Organisation" : "Individual",
    donationStatus: row.donation_status,
    canApprove: row.status === "pending" && blocked === null,
    approveBlockedReason: blocked,
    canReject: row.status === "pending",
    canCollect: row.status === "approved",
  };
}

const ORDER = { pending: 0, approved: 1, collected: 2, rejected: 3, cancelled: 4 };

/** Needs-attention first (pending, then approved), then newest first. */
export function sortIncoming(list) {
  return [...list].sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || new Date(b.createdAt) - new Date(a.createdAt));
}

/** One of the receiver's own requests, combined with its donation, the donor's name and (if approved) pickup details. */
export function mapMyRequest({ request, donation, donor = null, privateDetails = null }, now = new Date()) {
  const listing = mapDonationRow(donation, { donor, now });
  const approved = request.status === "approved";
  return {
    id: request.id,
    donationId: donation.id,
    title: listing.title,
    donorName: listing.donor,
    area: listing.area,
    image: listing.image,
    requestedText: qty(Number(request.requested_quantity), listing.quantityUnit),
    message: request.message ?? "",
    status: request.status,
    createdAt: request.created_at,
    pickupAt: listing.pickupAt,
    pickupLabel: formatPickup(listing),
    donationStatus: donation.status,
    // Only ever present when the request is approved AND the database returned the private row
    // (it does so only for an approved receiver). Never derived from the public listing.
    pickup:
      approved && privateDetails
        ? {
            address: privateDetails.exact_pickup_address,
            privateNotes: privateDetails.additional_private_instructions ?? "",
            publicNotes: listing.pickupNote,
          }
        : null,
    canCancel: request.status === "pending" || approved,
  };
}

/** One sentence telling the receiver where their request stands. */
export function requestStatusMessage(r) {
  switch (r.status) {
    case "pending":
      return `Waiting for ${r.donorName} to review your request.`;
    case "approved":
      return `Approved. Collect it by ${r.pickupLabel}.`;
    case "rejected":
      return `${r.donorName} couldn't accept this request this time. You're welcome to request other food on Explore.`;
    case "collected":
      return "Collected. Thank you for rescuing this food.";
    case "cancelled":
      return r.donationStatus === "cancelled" ? "The donor cancelled this donation." : "You cancelled this request.";
    default:
      return "";
  }
}

/** "5 min ago", "3 hr ago", "2 days ago", then a date. */
export function timeAgo(iso, now = new Date()) {
  const minutes = Math.max(0, Math.round((now - new Date(iso)) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Why a receiver can't request this donation right now, or null if they can. (UI hint only: the
 * database re-checks all of this, so this can't be used to get around anything.)
 */
export function requestBlockedReason(listing, { hasOrganization = false } = {}, now = new Date()) {
  if (listing.status !== "available") return "This donation is no longer available.";
  if (new Date(listing.pickupAt) <= now) return "The pickup time for this donation has passed.";
  if (listing.quantityAmount <= 0) return "Everything has already been reserved.";
  if (listing.receiverPreference === "organizations" && !hasOrganization) return "This donation is open to organisations only.";
  if (listing.receiverPreference === "individuals" && hasOrganization) return "This donation is open to individuals only.";
  return null;
}
