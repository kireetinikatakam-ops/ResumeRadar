/**
 * ResumeRadar Service Configuration
 * Connects to the FastAPI + PyMuPDF + python-docx Analysis Engine
 * (proxied via /api/v1 in Vite dev or configured via VITE_PARSER_API_URL)
 * and remains ready for Supabase Auth, Postgres, and Storage.
 */

export const SERVICE_CONFIG = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, ''),
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(),
  parserApiUrl: (import.meta.env.VITE_PARSER_API_URL || '/api/v1')
    .trim()
    .replace(/\/+$/, ''),
};

export function getBackendStatus() {
  const supabaseConnected = Boolean(
    SERVICE_CONFIG.supabaseUrl && SERVICE_CONFIG.supabaseAnonKey
  );
  const parserConfigured = Boolean(SERVICE_CONFIG.parserApiUrl);

  return {
    supabaseConnected,
    parserConnected: parserConfigured,
    mode: parserConfigured ? 'python-engine' : 'local-preview',
    summary: supabaseConnected
      ? 'Connected to Supabase & Python Analysis Engine'
      : 'Python Analysis Engine (FastAPI + PyMuPDF + python-docx) • Local browser workspace',
  };
}

export async function checkParserHealth() {
  try {
    const res = await fetch(`${SERVICE_CONFIG.parserApiUrl}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { online: false, data: null };
    const data = await res.json();
    return { online: data?.status === 'ok', data };
  } catch {
    return { online: false, data: null };
  }
}
