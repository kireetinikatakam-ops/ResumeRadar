import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getAuthRedirectUrl,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabaseClient';
import { resumeRepository } from '../services/resumeService';

const AuthContext = createContext(null);
const LOCAL_PREVIEW_SESSION_KEY = 'resumeradar-local-preview-session';

function readLocalPreviewSession() {
  // Never use local preview sessions when Supabase is configured
  if (isSupabaseConfigured) return null;
  try {
    const raw = localStorage.getItem(LOCAL_PREVIEW_SESSION_KEY);
    // Demo / Local Preview Mode is strictly opt-in — never auto-login a demo user
    if (!raw || raw === 'signed_out') return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.isLocalPreview && parsed.isDemoMode) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(() =>
    isSupabaseConfigured ? null : readLocalPreviewSession()
  );
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [isRecoverySession, setIsRecoverySession] = useState(false);
  const [justSignedOut, setJustSignedOut] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    // Ensure no legacy local preview session lingers when Supabase Auth is active
    try {
      localStorage.removeItem(LOCAL_PREVIEW_SESSION_KEY);
    } catch {
      // ignore
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (!error) {
          setSession(data?.session || null);
          setUser(data?.session?.user || null);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoverySession(true);
      } else if (event === 'SIGNED_IN') {
        setJustSignedOut(false);
      } else if (event === 'SIGNED_OUT') {
        setIsRecoverySession(false);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signUp = async ({ fullName, email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured in .env.local yet.'
        ),
        data: null,
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: getAuthRedirectUrl('/dashboard'),
      },
    });

    return {
      data,
      error,
      needsEmailConfirmation: Boolean(data?.user && !data?.session),
    };
  };

  const signIn = async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase is not configured in .env.local. Add your project URL and anon key to sign in with Supabase Auth, or explicitly enter Demo Mode below.'
        ),
        data: null,
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { data, error };
  };

  const signOut = async () => {
    setJustSignedOut(true);
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      resumeRepository.clearLocalWorkspace();
      setSession(null);
      setUser(null);
      setIsRecoverySession(false);
      return { error };
    }

    try {
      localStorage.setItem(LOCAL_PREVIEW_SESSION_KEY, 'signed_out');
    } catch {
      // ignore
    }
    setSession(null);
    setUser(null);
    return { error: null };
  };

  const requestPasswordReset = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase Auth is not configured in .env.local yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to send password reset emails.'
        ),
      };
    }

    const { data, error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: getAuthRedirectUrl('/reset-password'),
      }
    );
    return { data, error };
  };

  const updatePassword = async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase Auth is not configured in .env.local yet.'
        ),
      };
    }

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (!error) {
      setIsRecoverySession(false);
    }
    return { data, error };
  };

  /**
   * Explicitly enters Local Demo Mode ONLY when Supabase is not configured.
   * Seeds sample workspace data ONLY on explicit user opt-in.
   */
  const enterLocalPreview = ({ fullName = 'Elena Vance (Demo)', email = 'demo@resumeradar.local' } = {}) => {
    if (isSupabaseConfigured) return;
    if (!resumeRepository.hasLocalWorkspaceData()) {
      resumeRepository.resetDemoData();
    }
    const previewUser = {
      id: 'local-demo-user',
      email: email.trim() || 'demo@resumeradar.local',
      user_metadata: { full_name: fullName.trim() || 'Elena Vance (Demo)' },
      isLocalPreview: true,
      isDemoMode: true,
    };
    try {
      localStorage.setItem(LOCAL_PREVIEW_SESSION_KEY, JSON.stringify(previewUser));
    } catch {
      // ignore
    }
    setJustSignedOut(false);
    setUser(previewUser);
  };

  const value = useMemo(
    () => ({
      session,
      user,
      authLoading,
      isAuthenticated: Boolean(user),
      isSupabaseConfigured,
      isLocalPreviewSession: Boolean(user?.isLocalPreview),
      isDemoMode: Boolean(!isSupabaseConfigured && user?.isLocalPreview && user?.isDemoMode),
      isRecoverySession,
      justSignedOut,
      authMode: isSupabaseConfigured ? 'supabase' : 'demo-local',
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      enterLocalPreview,
    }),
    [session, user, authLoading, isRecoverySession, justSignedOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
