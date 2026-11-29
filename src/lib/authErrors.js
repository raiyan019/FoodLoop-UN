// Turns Supabase/network errors into plain-language messages. The raw error is never shown to
// users (it can reveal backend details); only the friendly text below is.

const MESSAGES = {
  invalid_credentials: "That email and password don't match. Please check them and try again.",
  email_not_confirmed: "Please confirm your email first. We sent you a link when you signed up.",
  user_already_exists: "An account with this email already exists. Try logging in instead.",
  weak_password: "Please choose a stronger password with at least 8 characters.",
  same_password: "Your new password must be different from your current one.",
  over_request_rate_limit: "Too many attempts. Please wait a minute and try again.",
  over_email_send_rate_limit: "We've sent several emails already. Please wait a few minutes and try again.",
  signup_disabled: "Sign-ups are paused right now. Please try again later.",
  email_address_invalid: "That email address doesn't look right. Please check it.",
  validation_failed: "Some of the details don't look right. Please check them and try again.",
  session_not_found: "Your session has ended. Please log in again.",
  otp_expired: "That link has expired. Please request a new one.",
};

const GENERIC = "Something went wrong on our side. Please try again in a moment.";
const NETWORK = "We couldn't reach the server. Check your internet connection and try again.";

export function friendlyAuthError(error) {
  if (!error) return GENERIC;

  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];

  const text = String(error.message ?? "").toLowerCase();
  const name = String(error.name ?? "");

  if (name === "AuthRetryableFetchError" || /failed to fetch|networkerror|network request failed|load failed/.test(text)) {
    return NETWORK;
  }
  if (error.status === 429 || /rate limit|too many/.test(text)) return MESSAGES.over_request_rate_limit;
  if (/invalid login credentials/.test(text)) return MESSAGES.invalid_credentials;
  if (/email not confirmed/.test(text)) return MESSAGES.email_not_confirmed;
  if (/already registered|already been registered/.test(text)) return MESSAGES.user_already_exists;
  if (/password should be at least|weak password/.test(text)) return MESSAGES.weak_password;
  if (/different from the old password/.test(text)) return MESSAGES.same_password;
  if (/expired|invalid.*(token|link|code)|flow state/.test(text)) return MESSAGES.otp_expired;

  return GENERIC;
}
