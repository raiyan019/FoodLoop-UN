import { Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const link = "font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4";

/**
 * Shown above the listings whenever the cards are bundled demo data, so they can never be mistaken
 * for real food that someone is offering.
 */
export default function SampleNotice({ reason }) {
  const { profile } = useAuth();
  const copy = {
    unconfigured: <>These are sample listings. Real donations will appear here once FoodLoop is connected to its database.</>,
    signed_out: (
      <>
        These are sample listings. <Link to="/login" state={{ from: "/explore" }} className={link}>Log in</Link> or{" "}
        <Link to="/register" className={link}>create an account</Link> to see real food shared by donors.
      </>
    ),
    empty:
      profile?.role === "receiver" ? (
        <>No real donations have been shared yet, so these are sample listings. Please check back soon.</>
      ) : (
        <>
          No real donations have been shared yet, so these are sample listings.{" "}
          <Link to="/donate" className={link}>Be the first to share food</Link>.
        </>
      ),
  }[reason];

  if (!copy) return null;
  return (
    <p role="note" className="mt-8 flex items-start gap-3 rounded-xl bg-citrus/20 px-4 py-3.5 text-sm leading-relaxed text-ink/85">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <span>{copy}</span>
    </p>
  );
}
