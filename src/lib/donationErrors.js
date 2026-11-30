// Plain-language messages for database and storage failures. Raw errors can reveal table names, policy
// names and internals, so users only ever see these. Developers see the real error in the console (DEV).

const GENERIC = "Something went wrong on our side. Please try again in a moment.";
const NETWORK = "We couldn't reach the server. Check your internet connection and try again.";

const WORKFLOW = {
  not_signed_in: "Please log in to continue.",
  not_receiver: "Only receiver accounts can request food.",
  donation_unavailable: "This donation isn't available any more.",
  own_donation: "You can't request your own donation.",
  donation_expired: "The pickup time for this donation has passed.",
  preference_mismatch: "The donor has limited who can request this donation, and your account type isn't included.",
  invalid_quantity: "Enter a quantity greater than zero.",
  over_quantity: "That's more than what's left. Please ask for a smaller amount.",
  over_capacity: "There isn't enough left to approve this request. Other approved requests have already reserved most of it.",
  invalid_transition: "That change isn't allowed for this request's current status.",
  invalid_change: "That change isn't allowed.",
  quantity_locked: "The quantity and unit can't be changed once a request has been approved.",
  not_editable: "Only donations that are still available can be edited.",
  not_found: "We couldn't find that request. It may have been changed already.",
};

export function friendlyDonationError(error) {
  if (!error) return GENERIC;

  const code = String(error.code ?? "");
  const text = String(error.message ?? "").toLowerCase();
  const status = Number(error.status ?? error.statusCode ?? 0);

  if (error.name === "AuthRetryableFetchError" || /failed to fetch|networkerror|network request failed|load failed/.test(text)) {
    return NETWORK;
  }

  // Stable codes raised by the database for the request workflow ("foodloop:over_capacity" ...)
  const coded = /foodloop:([a-z_]+)/.exec(text);
  if (coded && WORKFLOW[coded[1]]) return WORKFLOW[coded[1]];

  // Our own client-side image problems
  if (text === "image_decode_failed") return "We couldn't read that image. Try a different photo (JPG, PNG or WebP).";
  if (text === "image_encode_failed") return "We couldn't prepare that image. Try a different photo.";

  // Storage
  if (status === 413 || /payload too large|maximum allowed size|exceeded the maximum/.test(text)) {
    return "That photo is too large. Please choose one under 5 MB.";
  }
  if (/mime type|not supported|invalid.*type/.test(text) && !code) return "That file type isn't allowed. Please use a JPG, PNG or WebP photo.";
  if (/bucket not found/.test(text)) return "Photo storage isn't set up yet. Please try again later.";
  if (status === 401 || /jwt expired|invalid jwt|not authenticated/.test(text)) return "Your session has ended. Please log in again.";
  if (status === 403 || (/row-level security|unauthorized/.test(text) && !code)) {
    return "You don't have permission to do that. Make sure you're logged in with a donor account.";
  }

  // Postgres
  switch (code) {
    case "42501":
      return "You don't have permission to do that. Make sure you're logged in with a donor account, and that the donation can still be changed.";
    case "23514":
      return "Some details are outside the allowed limits. Please check the form and try again.";
    case "22023":
      return "The photo link isn't valid. Please upload the photo again.";
    case "P0002":
      return "That donation can't be changed any more. It may have been cancelled, expired or collected.";
    case "23505":
      return "You already have an active request for this donation.";
    case "42P01":
      return "The database isn't fully set up yet. Please try again later.";
    case "PGRST116":
      return "We couldn't find that donation.";
    default:
      return GENERIC;
  }
}
