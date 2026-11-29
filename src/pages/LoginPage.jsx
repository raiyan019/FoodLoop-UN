import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/hooks/useAuth";
import { useFormState } from "@/hooks/useFormState";
import { signIn } from "@/services/authService";
import { validateLogin } from "@/lib/authValidation";
import { TextField } from "@/components/donate/FormControls";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthUnavailable } from "@/components/auth/AuthStates";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";

const footer = (
  <p>
    New to FoodLoop?{" "}
    <Link to="/register" className="font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4">
      Create an account
    </Link>
  </p>
);

/** Rendered inside <GuestOnly>: signed-in visitors are redirected before they ever see this. */
export default function LoginPage() {
  usePageTitle("Log in");
  const { status } = useAuth();
  const form = useFormState({ email: "", password: "" }, validateLogin);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const busy = useRef(false);

  if (status === "unconfigured") {
    return (
      <AuthLayout title="Log in" footer={footer}>
        <AuthUnavailable inline />
      </AuthLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return; // ignore double clicks / repeated Enter
    form.setSubmitted(true);
    if (form.focusFirstError()) return;

    busy.current = true;
    setSubmitting(true);
    setFormError("");
    const result = await signIn(form.values);
    if (!result.ok) setFormError(result.message);
    // On success the auth listener updates the session and <GuestOnly> redirects.
    busy.current = false;
    setSubmitting(false);
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to share food or request a donation." footer={footer}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5" aria-label="Log in">
        <TextField {...form.fieldProps("email")} label="Email" required type="email" autoComplete="email" inputMode="email" />
        <PasswordField {...form.fieldProps("password")} label="Password" autoComplete="current-password" />
        <div className="-mt-1 text-right">
          <Link to="/forgot-password" className="text-sm font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4">
            Forgot your password?
          </Link>
        </div>
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton loading={submitting} loadingText="Logging in…">
          Log in
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
