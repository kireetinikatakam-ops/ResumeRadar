import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../brand/BrandLogo';

/**
 * Guards personal workspace routes (/dashboard, /analyzer, /results, /templates, /resumes, /settings).
 * Redirects unauthenticated visitors to /login and preserves the intended destination.
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading, justSignedOut } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          background: 'var(--bg-canvas)',
          color: 'var(--text-secondary)',
        }}
      >
        <BrandLogo variant="full" height={54} interactive={false} />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
          <Loader2 size={17} style={{ animation: 'rr-radar-sweep 1s linear infinite', color: 'var(--accent-primary)' }} />
          <span>Verifying your session…</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={justSignedOut ? undefined : { from: location }}
      />
    );
  }

  return children || <Outlet />;
}
