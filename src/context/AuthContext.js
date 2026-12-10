"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

// Create the Auth context with safe default values
const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  profileError: null,
  refreshProfile: async () => null,
  signOut: async () => ({ error: null }),
});

// Small helper to pause between profile fetch retries
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Wraps the app and provides current auth user, database profile, loading state,
 * and signOut helper to all child components.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [profileError, setProfileError] = useState(null);

  /**
   * Loads the user's row from the `profiles` table.
   * Retries a few times by default because the signup database trigger
   * may take a moment to insert the row right after registration.
   */
  const refreshProfile = useCallback(
    async (userId, { retries = 3, delayMs = 400 } = {}) => {
      if (!isSupabaseConfigured || !supabase || !userId) {
        setProfile(null);
        return null;
      }

      setProfileError(null);

      for (let attempt = 1; attempt <= retries; attempt++) {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, role, phone, preferred_language")
          .eq("id", userId)
          .maybeSingle();

        if (error) {
          // If this was the last attempt, save the error for UI display
          if (attempt === retries) {
            setProfileError(error.message || "Could not load your profile.");
            setProfile(null);
            return null;
          }
        } else if (data) {
          setProfile(data);
          return data;
        }

        // Wait before trying again if the row isn't ready yet
        if (attempt < retries) {
          await wait(delayMs);
        }
      }

      setProfile(null);
      return null;
    },
    []
  );

  useEffect(() => {
    // If Supabase keys are missing, loading is already initialized to false
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let isMounted = true;

    async function initAuth() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (error) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await refreshProfile(currentUser.id);
      } else {
        setProfile(null);
      }

      if (isMounted) {
        setLoading(false);
      }
    }

    initAuth();

    // Listen for login, logout, and session updates across tabs/pages
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
        return;
      }

      // Defer profile fetch outside the auth state callback to avoid lock contention
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        setTimeout(() => {
          if (isMounted) {
            refreshProfile(nextUser.id);
          }
        }, 0);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  // Sign out the current user and clear local auth state
  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(null);
      setProfile(null);
      return { error: null };
    }

    const { error } = await supabase.auth.signOut();
    if (!error) {
      setUser(null);
      setProfile(null);
      setProfileError(null);
    }
    return { error };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        profileError,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook for reading auth state (`user`, `profile`, `loading`, `signOut`) in Client Components.
 */
export function useAuth() {
  return useContext(AuthContext);
}
