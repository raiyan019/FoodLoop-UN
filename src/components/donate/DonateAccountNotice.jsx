import { Link } from "react-router-dom";
import { Info } from "lucide-react";

const link = "font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4";

/**
 * Tells the visitor, before they fill in the whole form, whether they can actually publish.
 * Renders nothing for a signed-in donor.
 */
export default function DonateAccountNotice({ status, role, onGoTo }) {
  let copy = null;

  if (status === "unconfigured") {
    copy = <>Publishing isn&apos;t available right now because FoodLoop isn&apos;t connected to its database. You can still explore the form.</>;
  } else if (status === "unauthenticated") {
    copy = (
      <>
        Log in with a donor account to publish. You can fill in the form first, and your answers are kept while you log in (the photo
        isn&apos;t, so you&apos;ll add it again).{" "}
        <button type="button" onClick={() => onGoTo("/login")} className={link}>
          Log in
        </button>{" "}
        or{" "}
        <button type="button" onClick={() => onGoTo("/register")} className={link}>
          create an account
        </button>
        .
      </>
    );
  } else if (status === "profile_error") {
    copy = <>We couldn&apos;t check your account just now. Please refresh the page before publishing.</>;
  } else if (status === "authenticated" && role !== "donor") {
    copy = (
      <>
        You&apos;re logged in with a <strong>receiver</strong> account, and only donor accounts can share food. To donate, create a separate
        account and choose &ldquo;Donor&rdquo; when you join.
      </>
    );
  }

  if (!copy) return null;
  return (
    <p role="note" className="flex items-start gap-3 rounded-xl bg-citrus/20 px-4 py-3.5 text-sm leading-relaxed text-ink/85">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <span>{copy}</span>
    </p>
  );
}
