// Keeps a half-filled donation form safe while the donor goes to log in, then restores it.
// Stored in sessionStorage (this tab only, cleared when the tab closes). The photo cannot be kept.
// Storage is passed in so this stays testable.

const KEY = "foodloop:donate-draft";

export function saveDraft(values, storage) {
  try {
    storage.setItem(KEY, JSON.stringify(values));
  } catch {
    /* storage full or blocked: losing the draft is acceptable */
  }
}

/** Reads and validates a saved draft against the empty form `base`. Does NOT delete it (see clearDraft). */
export function loadDraft(storage, base) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    const out = { ...base };
    for (const [key, fallback] of Object.entries(base)) {
      if (key === "confirm") {
        out.confirm = Object.fromEntries(
          Object.keys(fallback).map((k) => [k, parsed.confirm?.[k] === true]),
        );
      } else if (typeof fallback === "string" && typeof parsed[key] === "string") {
        out[key] = parsed[key].slice(0, 1000);
      }
    }
    return out;
  } catch {
    return null;
  }
}

export function clearDraft(storage) {
  try {
    storage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
