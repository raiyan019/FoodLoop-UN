// Decides whether the Supabase settings in .env are usable. Pure (no React, no import.meta), so it
// can be tested in Node. Used by lib/supabase.js.
//
// It also refuses SECRET keys. The browser must only ever hold the public key: the "publishable"
// key (sb_publishable_...) or the legacy "anon" key. A service-role / secret key in frontend code
// would give every visitor full database access, so we refuse to start with one.

const PLACEHOLDER = /your[-_ ]|changeme/i; // matches the .env.example template values only

function decodeJwtRole(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
    return JSON.parse(json).role ?? null;
  } catch {
    return null;
  }
}

export function looksLikeSecretKey(key) {
  return key.startsWith("sb_secret_") || decodeJwtRole(key) === "service_role";
}

/** @returns {{ ok: true } | { ok: false, reason: "missing" | "bad_url" | "secret_key" }} */
export function evaluateSupabaseConfig({ url, key }) {
  const u = (url ?? "").trim();
  const k = (key ?? "").trim();
  if (!u || !k || PLACEHOLDER.test(u) || PLACEHOLDER.test(k)) return { ok: false, reason: "missing" };

  if (looksLikeSecretKey(k)) return { ok: false, reason: "secret_key" };

  try {
    const parsed = new URL(u);
    const local = ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && local)) return { ok: false, reason: "bad_url" };
  } catch {
    return { ok: false, reason: "bad_url" };
  }
  return { ok: true };
}
