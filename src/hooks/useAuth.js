import { useContext } from "react";
import { AuthContext } from "@/context/AuthContext";

/** Current auth state: { status, user, profile, passwordRecovery, signOut, refreshProfile }. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
