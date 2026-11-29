import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/hooks/useAuth";
import { useFormState } from "@/hooks/useFormState";
import { updatePassword } from "@/services/authService";
import { validateNewPassword } from "@/lib/authValidation";
import Button from "@/components/ui/Button";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthLoading, AuthUnavailable } from "@/components/auth/AuthStates";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";

/**
 * Landing page for the link in the password-reset email. Supabase turns that link into a
 * temporary session, which is what lets us call updatePassword. No session = bad or expired link.
 * (Deliberately NOT wrapped in <GuestOnly>: the recovery session counts as "signed in".)
 */
export default function ResetPasswordPage() {
  usePageTitle("Choose a new password");
  const { status, user } = useAuth();
  const form = useFormState({ password: "", confirmPassword: "" }, validateNewPassword);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  if (status === "unconfigured") {
    return (
      <AuthLayout title="Choose a new password">
        <AuthUnavailable inline />
      </AuthLayout>
    );
  }
  if (status === "loading") return <AuthLoading />;

  if (!user) {
    return (
      <AuthLayout title="This link has expired">
        <p className="leading-relaxed text-ink/80">
          Reset links work once, expire after a while, and must be opened in the same browser you requested them from. Request a new one
          and try again.
        </p>
        <Button to="/forgot-password" className="mt-7">
          Request a new link
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password updated">
        <FormAlert tone="success">Your password has been changed. You&apos;re signed in.</FormAlert>
        <Button to="/dashboard" className="mt-7">
          Go to your dashboard
        </Button>
      </AuthLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    form.setSubmitted(true);
    if (form.focusFirstError()) return;

    busy.current = true;
    setSubmitting(true);
    setFormError("");
    const result = await updatePassword(form.values.password);
    if (result.ok) setDone(true);
    else setFormError(result.message);
    busy.current = false;
    setSubmitting(false);
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick something you don't use anywhere else."
      footer={
        <p>
          <Link to="/dashboard" className="font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4">
            Skip for now
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5" aria-label="Choose a new password">
        <PasswordField {...form.fieldProps("password")} label="New password" autoComplete="new-password" hint="At least 8 characters." />
        <PasswordField {...form.fieldProps("confirmPassword")} label="Confirm new password" autoComplete="new-password" />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton loading={submitting} loadingText="Saving…">
          Save new password
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
