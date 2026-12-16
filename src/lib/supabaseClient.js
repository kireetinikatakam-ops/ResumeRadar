import { createClient } from '@supabase/supabase-js';

/**
 * ResumeRadar Supabase Client
 *
 * Reads ONLY public browser-safe VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
 * from Vite environment variables. Never hardcode credentials or service_role keys.
 */
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'resumeradar-supabase-auth',
      },
    })
  : null;

export function getAuthRedirectUrl(path = '/reset-password') {
  const configuredOrigin = (import.meta.env.VITE_APP_URL || '').trim().replace(/\/+$/, '');
  const origin =
    configuredOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${origin}${normalizedPath}`;
}
