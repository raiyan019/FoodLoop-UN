// Every database call for donations lives here, so pages and hooks never write queries themselves.
//
// Security note: this file uses the signed-in user's own session (the public key). Every query is
// filtered again by Row Level Security in the database, so even a modified frontend could not read
// another donor's data, see an exact address, or change someone else's donation.
//
// Reads THROW on failure (hooks turn that into an error state with friendlyDonationError).
// Writes RETURN { ok, message } and never throw, like authService.
import { supabase } from "@/lib/supabase";
import { friendlyDonationError } from "@/lib/donationErrors";
import { DONATION_COLUMNS, mapDonationRow, toCreateParams, toUpdateParams } from "@/lib/donationMapper";
import { removeFoodImage, uploadFoodImage } from "./storageService";

const UNAVAILABLE = { ok: false, message: "Donations aren't available right now. Please try again later." };

function fail(error) {
  if (import.meta.env.DEV) console.error("[donations]", error);
  return { ok: false, message: friendlyDonationError(error) };
}

function requireClient() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

/** id -> { full_name, organization_name } from the safe donor view (never email or phone). */
export async function fetchDonors(ids) {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return new Map();
  const { data, error } = await requireClient()
    .from("public_donor_profiles")
    .select("id, full_name, organization_name")
    .in("id", unique);
  if (error) {
    // Donor names are a nicety. Listings still work without them.
    if (import.meta.env.DEV) console.warn("[donations] could not load donor names", error);
    return new Map();
  }
  return new Map(data.map((d) => [d.id, d]));
}

// ---------- reads ----------

/** Donations anyone signed in may browse: status available and pickup deadline still in the future. */
export async function fetchAvailableDonations() {
  const { data, error } = await requireClient()
    .from("donations")
    .select(DONATION_COLUMNS)
    .eq("status", "available")
    .gt("pickup_deadline", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const donors = await fetchDonors(data.map((r) => r.donor_id));
  const now = new Date();
  return data.map((row) => mapDonationRow(row, { donor: donors.get(row.donor_id), now }));
}

/** One donation by id, or null. Row Level Security decides whether the caller may see it. */
export async function fetchDonation(id) {
  const { data, error } = await requireClient().from("donations").select(DONATION_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const donors = await fetchDonors([data.donor_id]);
  return mapDonationRow(data, { donor: donors.get(data.donor_id) });
}

/** The signed-in donor's own donations (all statuses) with a count of pending requests on each. */
export async function fetchMyDonations(userId) {
  const db = requireClient();
  const { data, error } = await db
    .from("donations")
    .select(DONATION_COLUMNS)
    .eq("donor_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const pending = new Map();
  if (data.length > 0) {
    const { data: requests, error: requestError } = await db
      .from("donation_requests")
      .select("donation_id")
      .eq("status", "pending")
      .in("donation_id", data.map((r) => r.id));
    // Counts are secondary: if they fail, show the donations without them.
    if (!requestError) for (const r of requests) pending.set(r.donation_id, (pending.get(r.donation_id) ?? 0) + 1);
  }
  const now = new Date();
  return data.map((row) => ({ ...mapDonationRow(row, { now }), pendingRequests: pending.get(row.id) ?? 0 }));
}

/** The raw rows behind the edit form: the donation and its private pickup details (donor only, by RLS). */
export async function fetchDonationForEdit(id) {
  const db = requireClient();
  const { data: row, error } = await db.from("donations").select(DONATION_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const { data: privateRow, error: privateError } = await db
    .from("donation_private_details")
    .select("exact_pickup_address, additional_private_instructions")
    .eq("donation_id", id)
    .maybeSingle();
  if (privateError) throw privateError;
  return { row, privateRow };
}

/** Exact address + private notes. Returns null unless the caller is the donor (or an approved receiver, later). */
export async function fetchPrivateDetails(donationId) {
  const { data, error } = await requireClient()
    .from("donation_private_details")
    .select("exact_pickup_address, additional_private_instructions")
    .eq("donation_id", donationId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- writes ----------

/**
 * Publishes a donation: uploads the (cleaned) photo, then saves listing + private address in one
 * database transaction. If saving fails after the upload, the photo is removed again.
 */
export async function createDonation({ values, imageFile, userId }) {
  if (!supabase) return UNAVAILABLE;
  let uploaded = null;
  try {
    if (imageFile) uploaded = await uploadFoodImage(imageFile, userId);
    const { data, error } = await supabase.rpc("create_donation", toCreateParams(values, uploaded?.url));
    if (error) throw error;
    return { ok: true, id: data };
  } catch (error) {
    if (uploaded) await removeFoodImage(uploaded.path);
    return fail(error);
  }
}

/** Saves edits to the listing and its private details together (photo is not editable here). */
export async function updateDonation(id, values) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { error } = await supabase.rpc("update_donation", toUpdateParams(id, values));
    if (error) throw error;
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Marks the donor's own donation as cancelled. It disappears from Explore; history is kept. */
export async function cancelDonation(id) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { data, error } = await supabase.from("donations").update({ status: "cancelled" }).eq("id", id).select("id");
    if (error) throw error;
    // Zero rows means it isn't the caller's donation (or can't be cancelled): RLS filtered it out.
    if (!data || data.length === 0) return { ok: false, message: friendlyDonationError({ code: "P0002" }) };
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
