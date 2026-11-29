import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/hooks/useAuth";
import { useFormState } from "@/hooks/useFormState";
import { requestPasswordReset } from "@/services/authService";
import { validateForgotPassword } from "@/lib/authValidation";
import { TextField } from "@/components/donate/FormControls";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthUnavailable } from "@/components/auth/AuthStates";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";

const footer = (
  <p>
    Remembered it?{" "}
    <Link to="/login" className="font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4">
      Back to log in
    </Link>
  </p>
);

export default function ForgotPasswordPage() {
  usePageTitle("Reset password");
  const { status } = useAuth();
  const form = useFormState({ email: "" }, validateForgotPassword);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const busy = useRef(false);

  if (status === "unconfigured") {
    return (
      <AuthLayout title="Reset your password" footer={footer}>
        <AuthUnavailable inline />
      </AuthLayout>
    );
  }

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" footer={footer}>
        <div role="status">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-ivory">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          {/* Same wording whether or not the address has an account, so this page can't be used to find out who is registered. */}
          <p className="mt-5 leading-relaxed text-ink/80">
            If an account exists for <strong className="text-ink">{sentTo}</strong>, we&apos;ve sent a link to reset the password. Open it
            in this same browser. It can take a minute to arrive.
          </p>
        </div>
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
    const result = await requestPasswordReset(form.values.email);
    if (result.ok) setSentTo(form.values.email.trim());
    else setFormError(result.message);
    busy.current = false;
    setSubmitting(false);
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new one." footer={footer}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5" aria-label="Reset password">
        <TextField {...form.fieldProps("email")} label="Email" required type="email" autoComplete="email" inputMode="email" />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton loading={submitting} loadingText="Sending…">
          Send reset link
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
