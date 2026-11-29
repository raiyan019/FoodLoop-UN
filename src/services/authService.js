// All Supabase Auth calls live here, so pages never touch the client directly and the
// friendly-error handling is in one place. Every function returns { ok, message?, ... } and
// never throws. Session state is NOT returned: it arrives through AuthContext's listener.
import { supabase } from "@/lib/supabase";
import { friendlyAuthError } from "@/lib/authErrors";

const UNAVAILABLE = { ok: false, message: "Accounts aren't available right now. Please try again later." };

function fail(error) {
  if (import.meta.env.DEV) console.error("[auth]", error); // developers see detail; users get friendly text
  return { ok: false, message: friendlyAuthError(error) };
}

/**
 * `role` is only a REQUEST. The database trigger accepts "donor" or "receiver" and turns
 * anything else (including "admin") into "receiver".
 */
export async function signUp({ email, password, fullName, role, organizationName }) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName.trim(),
          role,
          organization_name: organizationName?.trim() || null,
        },
      },
    });
    if (error) return fail(error);
    // No session means the project requires email confirmation first.
    return { ok: true, needsEmailConfirmation: !data.session };
  } catch (err) {
    return fail(err);
  }
}

export async function signIn({ email, password }) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    return error ? fail(error) : { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function signOut() {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.auth.signOut();
    return error ? fail(error) : { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function requestPasswordReset(email) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return error ? fail(error) : { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function updatePassword(newPassword) {
  if (!supabase) return UNAVAILABLE;
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return error ? fail(error) : { ok: true };
  } catch (err) {
    return fail(err);
  }
}
