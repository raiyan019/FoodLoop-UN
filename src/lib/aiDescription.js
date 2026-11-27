// AI description service.
//
// STATUS: DEMO. Nothing here calls an AI model. `improveDescription` tidies the donor's own
// notes with a simple template and waits briefly so the loading state can be seen.
//
// TO CONNECT REAL AI LATER: keep this function's signature and replace the body with a call to
// your own server endpoint (e.g. a Supabase Edge Function that holds the API key), for example:
//
//   const res = await fetch("/api/improve-description", { method: "POST", body: JSON.stringify(input), signal });
//   const { text } = await res.json();
//   return { text, mode: "live" };
//
// Never call an AI provider directly from the browser: the API key would be public.

export const AI_MODE = "demo"; // "demo" | "live"
export const MIN_NOTES_LENGTH = 8;

const STORAGE_SENTENCE = {
  room: "Stored at room temperature.",
  refrigerated: "Kept refrigerated.",
  frozen: "Kept frozen.",
};

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Uses only what the donor typed. It adds no claims (freshness, quality) of its own. */
export function buildDemoDescription({ notes, quantityText, storage, area }) {
  const sentences = notes
    .split(/[\n.;!?]+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((s) => `${capitalise(s)}.`);

  if (quantityText) sentences.push(`Quantity available: ${quantityText}.`);
  if (STORAGE_SENTENCE[storage]) sentences.push(STORAGE_SENTENCE[storage]);
  if (area.trim()) sentences.push(`Pickup in ${area.trim()}.`);
  sentences.push("Please collect before the pickup deadline.");
  return sentences.join(" ");
}

/**
 * @param {{ notes: string, quantityText?: string, storage?: string, area?: string }} input
 * @returns {Promise<{ text: string, mode: "demo" | "live" }>}
 */
export async function improveDescription(input, { signal } = {}) {
  await wait(900, signal);
  return {
    text: buildDemoDescription({ quantityText: "", storage: "", area: "", ...input }),
    mode: AI_MODE,
  };
}
