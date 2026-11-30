import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/hooks/useAuth";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import FormAlert from "@/components/auth/FormAlert";
import MyDonationsSection from "@/components/dashboard/MyDonationsSection";
import NotificationsSection from "@/components/notifications/NotificationsSection";
import IncomingRequestsSection from "@/components/requests/IncomingRequestsSection";
import MyRequestsSection from "@/components/requests/MyRequestsSection";

const ROLE_LABEL = { donor: "Donor", receiver: "Receiver", admin: "Admin" };

/**
 * Phase 1 dashboard: shows the real signed-in account (loaded from the profiles table) and
 * nothing else. Donation and request management arrive in later phases.
 * Rendered inside <ProtectedRoute>, so `profile` is always present here.
 */
export default function DashboardPage() {
  usePageTitle("Dashboard");
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const notice = useLocation().state?.notice; // e.g. "Your donation was updated." after saving an edit
  const [signingOut, setSigningOut] = useState(false);
  const [donationsVersion, setDonationsVersion] = useState(0); // bumps when a request changes one of my donations

  const firstName = profile.full_name.split(" ")[0];
  const joined = new Date(profile.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const rows = [
    ["Name", profile.full_name],
    ["Email", profile.email],
    ["Account type", ROLE_LABEL[profile.role] ?? profile.role],
    ["Organisation", profile.organization_name || "None"],
    ["Member since", joined],
  ];

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <Container className="pb-24 pt-12 md:pb-32 md:pt-16">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.98] tracking-[-0.02em] text-forest">Welcome, {firstName}.</h1>
        <Badge tone="solid">{ROLE_LABEL[profile.role] ?? profile.role}</Badge>
      </div>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/75">You&apos;re signed in to FoodLoop.</p>
      {notice && <FormAlert tone="success" className="mt-6 max-w-xl">{notice}</FormAlert>}

      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <section aria-labelledby="account-heading" className="rounded-card border border-forest/10 bg-white p-6 sm:p-8 lg:col-span-7">
          <h2 id="account-heading" className="text-3xl text-forest">
            Your account
          </h2>
          <dl className="mt-6 divide-y divide-forest/10">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="text-sm text-ink/65">{label}</dt>
                <dd className="font-semibold text-ink [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="next-heading" className="rounded-card bg-sand p-6 sm:p-8 lg:col-span-5">
          <h2 id="next-heading" className="text-3xl text-forest">
            What&apos;s next
          </h2>
          <p className="mt-4 leading-relaxed text-ink/80">
            {profile.role === "donor"
              ? "Share surplus food from Donate Food. When someone requests it, you'll see the request below, and you decide whether to approve it."
              : "Browse available food on Explore and request what you can collect. Your requests, and the pickup details once approved, appear below."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {profile.role === "donor" && <Button to="/donate">Donate Food</Button>}
            <Button to="/explore" variant={profile.role === "donor" ? "outline" : "primary"}>
              Find Food
            </Button>
          </div>
        </section>
      </div>

      <NotificationsSection />

      {profile.role === "donor" && (
        <>
          <IncomingRequestsSection onChanged={() => setDonationsVersion((v) => v + 1)} />
          <MyDonationsSection userId={profile.id} refreshKey={donationsVersion} />
        </>
      )}
      {profile.role === "receiver" && <MyRequestsSection userId={profile.id} />}

      <Button variant="outline" onClick={handleSignOut} disabled={signingOut} className="mt-14 disabled:opacity-70">
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {signingOut ? "Logging out…" : "Log out"}
      </Button>
    </Container>
  );
}
