// Every database call for the request workflow lives here.
//
// Security: nothing in this file decides who is allowed to do what. It calls database functions and
// reads tables, and the database (Row Level Security, guard triggers, the approval trigger) is what
// enforces ownership, the status order and the quantity limits. So even a modified frontend can't
// approve someone else's request, over-approve a donation, or read an address before approval.
//
// Writes RETURN { ok, ... } and never throw. Reads THROW (the hooks turn that into an error state).
import { supabase } from "@/lib/supabase";
import { friendlyDonationError } from "@/lib/donationErrors";
import { DONATION_COLUMNS } from "@/lib/donationMapper";
import { mapIncomingRow, mapMyRequest, sortIncoming } from "@/lib/requestMapper";
import { fetchDonors } from "./donationService";

const UNAVAILABLE = { ok: false, message: "Requests aren't available right now. Please try again later." };

function fail(error) {
  if (import.meta.env.DEV) console.error("[requests]", error);
  return { ok: false, message: friendlyDonationError(error) };
}

function requireClient() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

// ---------- receiver: make a request ----------

/** Creates a real pending request. The database re-checks everything (role, quantity left, deadline...). */
export async function createRequest({ donationId, quantity, message }) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { data, error } = await supabase.rpc("create_request", {
      p_donation_id: donationId,
      p_quantity: quantity,
      p_message: message?.trim() || null,
    });
    if (error) throw error;
    return {
      ok: true,
      request: { id: data.id, quantity: Number(data.requested_quantity), status: data.status, message: data.message ?? "" },
    };
  } catch (error) {
    return fail(error);
  }
}

// ---------- status changes (who may do which is decided by the database) ----------

async function setStatus(requestId, status) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { data, error } = await supabase.rpc("set_request_status", { p_request_id: requestId, p_status: status });
    if (error) throw error;
    return { ok: true, status: data.status };
  } catch (error) {
    return fail(error);
  }
}

export const approveRequest = (id) => setStatus(id, "approved"); //  donor
export const rejectRequest = (id) => setStatus(id, "rejected"); //   donor
export const markRequestCollected = (id) => setStatus(id, "collected"); // donor
export const cancelRequest = (id) => setStatus(id, "cancelled"); //  receiver

// ---------- donor: requests on my donations ----------

/** From the incoming_requests view: only rows for the caller's own donations, with the receiver's name and type. */
export async function fetchIncomingRequests() {
  const { data, error } = await requireClient()
    .from("incoming_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const now = new Date();
  return sortIncoming(data.map((row) => mapIncomingRow(row, now)));
}

// ---------- receiver: my requests ----------

/** The receiver's own requests, with each donation, the donor's name, and pickup details for approved ones. */
export async function fetchMyRequests(userId) {
  const db = requireClient();
  const { data: requests, error } = await db
    .from("donation_requests")
    .select("id, donation_id, requested_quantity, message, status, created_at, updated_at")
    .eq("receiver_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  if (requests.length === 0) return [];

  const donationIds = [...new Set(requests.map((r) => r.donation_id))];
  const { data: donations, error: donationError } = await db.from("donations").select(DONATION_COLUMNS).in("id", donationIds);
  if (donationError) throw donationError;
  const donationById = new Map(donations.map((d) => [d.id, d]));

  const donors = await fetchDonors(donations.map((d) => d.donor_id));

  // The database returns a private row ONLY where this receiver has an approved request. Asking for
  // every donation id is safe: pending, rejected and unrelated ones simply come back empty.
  const { data: privates, error: privateError } = await db
    .from("donation_private_details")
    .select("donation_id, exact_pickup_address, additional_private_instructions")
    .in("donation_id", donationIds);
  if (privateError) throw privateError;
  const privateById = new Map(privates.map((p) => [p.donation_id, p]));

  const now = new Date();
  return requests
    .filter((r) => donationById.has(r.donation_id))
    .map((request) => {
      const donation = donationById.get(request.donation_id);
      return mapMyRequest(
        { request, donation, donor: donors.get(donation.donor_id), privateDetails: privateById.get(request.donation_id) ?? null },
        now,
      );
    });
}

/** The receiver's most recent request on one donation (used by the details page), or null. */
export async function fetchMyRequestForDonation(donationId, userId) {
  const { data, error } = await requireClient()
    .from("donation_requests")
    .select("id, donation_id, requested_quantity, message, status, created_at")
    .eq("donation_id", donationId)
    .eq("receiver_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}
