import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const {
    signIn,
    isAuthenticated,
    isSupabaseConfigured,
    enterLocalPreview,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await signIn({ email, password });
      if (error) {
        setErrorMsg(error.message || 'Invalid email or password.');
        return;
      }
      navigate(redirectTo, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocalPreview = () => {
    enterLocalPreview();
    navigate(redirectTo, { replace: true });
  };

  return (
    <AuthLayout
      eyebrow="Sign In"
      title="Welcome back to ResumeRadar"
      subtitle="Access your personal resume library, saved templates, and analysis history."
      footer={
        <>
          New to ResumeRadar? <Link to="/register">Create an account</Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div className="rr-auth-alert info">
          <Info size={16} />
          <div>
            <strong>Supabase Environment Pending:</strong> Add{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code>.env.local</code> to sign in to a private cloud account, or explicitly
            explore with sample data in Demo Mode below.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rr-auth-alert error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rr-auth-form">
        <div className="rr-field">
          <label className="rr-label" htmlFor="login-email">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="rr-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="rr-field">
          <div className="rr-label">
            <label htmlFor="login-password">Password</label>
            <Link
              to="/forgot-password"
              style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 500 }}
            >
              Forgot password?
            </Link>
          </div>
          <div className="rr-input-password-wrap">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="rr-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="rr-password-eye"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="rr-btn rr-btn-primary rr-btn-lg"
          disabled={submitting}
          style={{ width: '100%', marginTop: '4px' }}
        >
          {submitting ? (
            <>
              <Loader2 size={16} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
              Signing In…
            </>
          ) : (
            <>
              Sign In <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      {!isSupabaseConfigured && (
        <button
          type="button"
          className="rr-btn rr-btn-secondary"
          onClick={handleLocalPreview}
          style={{ width: '100%' }}
        >
          <Sparkles size={15} />
          Enter Demo Mode (Sample Data)
        </button>
      )}
    </AuthLayout>
  );
}
