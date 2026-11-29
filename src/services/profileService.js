// Reads and updates the signed-in user's own profile. Row Level Security guarantees a user can
// only ever see and change their own row, and column privileges block role/email/id changes.
import { supabase } from "@/lib/supabase";

const PROFILE_COLUMNS = "id, full_name, email, role, organization_name, phone, avatar_url, created_at";
const EDITABLE = ["full_name", "organization_name", "phone", "avatar_url"];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Loads a profile. The database trigger creates it at signup, so a missing row right after
 * signup is a brief race: we retry a couple of times before giving up. Throws if it never loads.
 */
export async function fetchProfile(userId, { attempts = 3, delayMs = 500 } = {}) {
  if (!supabase) throw new Error("Supabase is not configured");
  let lastError = new Error("Profile not found");
  for (let i = 0; i < attempts; i++) {
    const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
    if (!error && data) return data;
    lastError = error ?? lastError;
    if (i < attempts - 1) await sleep(delayMs);
  }
  throw lastError;
}

/** Updates only the fields a user is allowed to edit. Anything else is ignored client-side AND refused by the database. */
export async function updateProfile(userId, changes) {
  if (!supabase) throw new Error("Supabase is not configured");
  const clean = Object.fromEntries(EDITABLE.filter((k) => k in changes).map((k) => [k, changes[k]]));
  const { data, error } = await supabase.from("profiles").update(clean).eq("id", userId).select(PROFILE_COLUMNS).single();
  if (error) throw error;
  return data;
}
