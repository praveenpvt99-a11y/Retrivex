import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface AuthActionResult {
  error: string | null;
  requiresEmailVerification?: boolean;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  isRecoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  refreshSession: () => Promise<Session | null>;
  clearRecoveryMode: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: AuthError | Error | unknown): string {
  if (!error) return "An unexpected authentication error occurred.";
  if (typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "An unexpected authentication error occurred.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!isMounted) return;
        if (error) {
          setSession(null);
          setUser(null);
        } else {
          setSession(data.session ?? null);
          setUser(data.session?.user ?? null);
        }
      } catch {
        if (!isMounted) return;
        setSession(null);
        setUser(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);

      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
      } else if (event === "SIGNED_OUT") {
        setIsRecoveryMode(false);
      }

      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: formatAuthError(error) };
    }
    return { error: null };
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const emailRedirectTo = `${window.location.origin}/verify-email`;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo },
    });
    if (error) {
      return { error: formatAuthError(error) };
    }
    const requiresEmailVerification = !data.session;
    return { error: null, requiresEmailVerification };
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      setSession(null);
      setUser(null);
      return { error: null };
    }
    const { error } = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setIsRecoveryMode(false);
    if (error) {
      return { error: formatAuthError(error) };
    }
    return { error: null };
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      return { error: formatAuthError(error) };
    }
    return { error: null };
  }, []);

  const resendVerificationEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/verify-email` },
    });
    if (error) {
      return { error: formatAuthError(error) };
    }
    return { error: null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase environment variables are not configured." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: formatAuthError(error) };
    }
    setIsRecoveryMode(false);
    return { error: null };
  }, []);

  const refreshSession = useCallback(async (): Promise<Session | null> => {
    if (!isSupabaseConfigured) return null;
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) return null;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      return data.session ?? null;
    } catch {
      return null;
    }
  }, []);

  const clearRecoveryMode = useCallback(() => setIsRecoveryMode(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      isConfigured: isSupabaseConfigured,
      isRecoveryMode,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      resendVerificationEmail,
      updatePassword,
      refreshSession,
      clearRecoveryMode,
    }),
    [
      user,
      session,
      isLoading,
      isRecoveryMode,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      resendVerificationEmail,
      updatePassword,
      refreshSession,
      clearRecoveryMode,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
