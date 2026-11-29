import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { fetchProfile } from "@/services/profileService";
import * as authService from "@/services/authService";

export const AuthContext = createContext(null);

/**
 * Single source of truth for "who is signed in".
 *
 * status:
 *   "unconfigured"    Supabase env vars missing or refused. The public site still works.
 *   "loading"         Checking for a saved session, or loading the profile after sign-in.
 *   "unauthenticated" Nobody is signed in.
 *   "authenticated"   Signed in AND profile loaded (so `profile.role` is always available).
 *   "profile_error"   Signed in, but the profile could not be loaded (retry or sign out).
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [profile, setProfile] = useState(null);
  const [profileState, setProfileState] = useState("idle"); // idle | loading | ready | error
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const readyRef = useRef(false);

  const user = session?.user ?? null;
  const userId = user?.id ?? null;

  // 1. Session: restore the saved one, then follow every change (login, logout, token refresh).
  //    The listener only stores state. Calling other Supabase APIs inside it can deadlock,
  //    so the profile is loaded by a separate effect below.
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      readyRef.current = true;
      setSession(next);
      setAuthReady(true);
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      if (event === "SIGNED_OUT") setPasswordRecovery(false);
    });

    // Fallback in case the initial event is not delivered by an older client version.
    supabase.auth
      .getSession()
      .then(({ data: { session: current } }) => {
        if (!active || readyRef.current) return;
        readyRef.current = true;
        setSession(current);
        setAuthReady(true);
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // 2. Profile: (re)load whenever the signed-in user changes.
  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setProfileState("idle");
      return;
    }
    let cancelled = false;
    setProfileState("loading");
    fetchProfile(userId)
      .then((row) => {
        if (cancelled) return;
        setProfile(row);
        setProfileState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[auth] could not load profile", error);
        setProfile(null);
        setProfileState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    setProfileState("loading");
    try {
      setProfile(await fetchProfile(userId));
      setProfileState("ready");
    } catch (error) {
      if (import.meta.env.DEV) console.error("[auth] could not load profile", error);
      setProfileState("error");
    }
  }, [userId]);

  const signOut = useCallback(async () => {
    const result = await authService.signOut();
    setPasswordRecovery(false);
    return result;
  }, []);

  let status;
  if (!isSupabaseConfigured) status = "unconfigured";
  else if (!authReady) status = "loading";
  else if (!user) status = "unauthenticated";
  else if (profileState === "ready") status = "authenticated";
  else if (profileState === "error") status = "profile_error";
  else status = "loading";

  const value = useMemo(
    () => ({ status, user, profile, passwordRecovery, signOut, refreshProfile }),
    [status, user, profile, passwordRecovery, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
