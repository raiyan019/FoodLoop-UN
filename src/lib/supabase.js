import { createClient } from "@supabase/supabase-js";
import { evaluateSupabaseConfig } from "./supabaseConfig";

// Public settings only. Both values are visible to anyone who opens the site, which is fine for
// the publishable/anon key because Row Level Security (supabase/migrations) protects the data.
// NEVER put a service-role or secret key here or in any VITE_ variable.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const config = evaluateSupabaseConfig({ url, key });

export const isSupabaseConfigured = config.ok;
export const supabaseConfigProblem = config.ok ? null : config.reason;

if (!config.ok && import.meta.env.DEV) {
  const messages = {
    missing: "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set. Copy .env.example to .env, fill them in, then restart `npm run dev`.",
    bad_url: "VITE_SUPABASE_URL is not a valid https:// project URL.",
    secret_key: "A SECRET Supabase key was found in VITE_SUPABASE_ANON_KEY. Refusing to use it in the browser. Use the publishable (or anon) key instead.",
  };
  console.warn(`[FoodLoop] Supabase is not connected. ${messages[config.reason]}`);
}

/**
 * The shared Supabase client, or null when the environment is not configured. The rest of the
 * app is written to cope with null, so the public pages keep working without a backend.
 */
export const supabase = config.ok
  ? createClient(url.trim(), key.trim(), {
      auth: {
        persistSession: true, // keep the user signed in across reloads
        autoRefreshToken: true,
        detectSessionInUrl: true, // completes email-confirmation and password-reset links
        flowType: "pkce",
      },
    })
  : null;
