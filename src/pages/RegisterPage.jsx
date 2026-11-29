import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/hooks/useAuth";
import { useFormState } from "@/hooks/useFormState";
import { signUp } from "@/services/authService";
import { validateRegister } from "@/lib/authValidation";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/donate/FormControls";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthUnavailable } from "@/components/auth/AuthStates";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import RoleSelector from "@/components/auth/RoleSelector";
import SubmitButton from "@/components/auth/SubmitButton";

const initial = { fullName: "", email: "", organizationName: "", role: "", password: "", confirmPassword: "" };

const footer = (
  <p>
    Already have an account?{" "}
    <Link to="/login" className="font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4">
      Log in
    </Link>
  </p>
);

export default function RegisterPage() {
  usePageTitle("Create account");
  const { status } = useAuth();
  const form = useFormState(initial, validateRegister);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmEmailFor, setConfirmEmailFor] = useState("");
  const busy = useRef(false);

  if (status === "unconfigured") {
    return (
      <AuthLayout title="Create your account" footer={footer}>
        <AuthUnavailable inline />
      </AuthLayout>
    );
  }

  // The project requires email confirmation: no session exists yet, so show the next step.
  if (confirmEmailFor) {
    return (
      <AuthLayout title="Check your email" footer={footer}>
        <div role="status">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-ivory">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-5 leading-relaxed text-ink/80">
            If <strong className="text-ink">{confirmEmailFor}</strong> can be used for a new account, we&apos;ve sent a confirmation link
            to it. Open the link, then log in. It can take a minute to arrive, so check your spam folder too.
          </p>
          <Button to="/login" className="mt-7">
            Go to log in
          </Button>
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
    const result = await signUp(form.values);
    if (!result.ok) setFormError(result.message);
    else if (result.needsEmailConfirmation) setConfirmEmailFor(form.values.email.trim());
    // Otherwise a session was created: the auth listener signs them in and <GuestOnly> redirects.
    busy.current = false;
    setSubmitting(false);
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join FoodLoop to share surplus food or find food to collect." footer={footer}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5" aria-label="Create account">
        <TextField {...form.fieldProps("fullName")} label="Full name" required autoComplete="name" maxLength={120} />
        <TextField {...form.fieldProps("email")} label="Email" required type="email" autoComplete="email" inputMode="email" />
        <TextField
          {...form.fieldProps("organizationName")}
          label="Business or organisation"
          autoComplete="organization"
          maxLength={160}
          hint="Restaurant, shop, charity or community group. Leave blank if you're joining as an individual."
        />
        <RoleSelector value={form.values.role} error={form.fieldProps("role").error} onChange={form.setField} onBlur={form.fieldProps("role").onBlur} />
        <PasswordField {...form.fieldProps("password")} label="Password" autoComplete="new-password" hint="At least 8 characters." />
        <PasswordField {...form.fieldProps("confirmPassword")} label="Confirm password" autoComplete="new-password" />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton loading={submitting} loadingText="Creating your account…">
          Create account
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
