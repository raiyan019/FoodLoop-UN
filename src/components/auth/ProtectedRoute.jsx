import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { AuthLoading, AuthUnavailable, NoAccess, ProfileLoadError } from "./AuthStates";

/**
 * Wrap a page to require a signed-in user. Optionally limit to roles: allowedRoles={["donor"]}.
 * This improves the experience only. The database (RLS) is what actually protects the data,
 * because anything in the browser can be bypassed.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { status, profile, refreshProfile, signOut } = useAuth();
  const location = useLocation();

  if (status === "loading") return <AuthLoading />;
  if (status === "unconfigured") return <AuthUnavailable />;
  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (status === "profile_error") return <ProfileLoadError onRetry={refreshProfile} onSignOut={signOut} />;
  if (allowedRoles && !allowedRoles.includes(profile.role)) return <NoAccess />;
  return children;
}

/** Only for signed-out visitors (login, register). Signed-in users are sent on to where they were headed. */
export function GuestOnly({ children }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") return <AuthLoading />;
  if (user) {
    const from = location.state?.from;
    // Only follow same-site paths ("/x"), never "//evil.com" or full URLs.
    const safe = typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/dashboard";
    return <Navigate to={safe} replace />;
  }
  return children;
}
