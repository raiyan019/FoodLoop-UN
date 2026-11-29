// Client-side checks for the auth forms. These are for fast, friendly feedback only. Real
// enforcement happens in Supabase Auth and the database, never here.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72; // bcrypt (used by Supabase Auth) ignores anything beyond 72 bytes

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const byteLength = (s) => new TextEncoder().encode(s).length;

function emailError(email) {
  const v = email.trim();
  if (!v) return "Enter your email address.";
  if (!EMAIL.test(v) || v.length > 254) return "Enter a valid email address.";
  return undefined;
}

function newPasswordError(password) {
  if (!password) return "Choose a password.";
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (byteLength(password) > PASSWORD_MAX_BYTES) return "That password is too long. Use 72 characters or fewer.";
  return undefined;
}

const clean = (errors) => Object.fromEntries(Object.entries(errors).filter(([, v]) => v));

export function validateLogin({ email, password }) {
  return clean({
    email: emailError(email),
    password: password ? undefined : "Enter your password.",
  });
}

export function validateRegister({ fullName, email, password, confirmPassword, role, organizationName }) {
  const name = fullName.trim();
  // Key order = on-screen field order.
  return clean({
    fullName: !name ? "Enter your name." : name.length < 2 ? "Use at least 2 characters." : name.length > 120 ? "That name is too long." : undefined,
    email: emailError(email),
    organizationName: organizationName.trim().length > 160 ? "Use 160 characters or fewer." : undefined,
    role: role === "donor" || role === "receiver" ? undefined : "Choose how you'll use FoodLoop.",
    password: newPasswordError(password),
    confirmPassword: !confirmPassword ? "Re-enter your password." : confirmPassword !== password ? "The passwords don't match." : undefined,
  });
}

export function validateForgotPassword({ email }) {
  return clean({ email: emailError(email) });
}

export function validateNewPassword({ password, confirmPassword }) {
  return clean({
    password: newPasswordError(password),
    confirmPassword: !confirmPassword ? "Re-enter your password." : confirmPassword !== password ? "The passwords don't match." : undefined,
  });
}
