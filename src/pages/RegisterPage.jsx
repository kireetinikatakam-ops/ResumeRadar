import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { signUp, isAuthenticated, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error, needsEmailConfirmation } = await signUp({
        fullName,
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message || 'Unable to create your account.');
        return;
      }

      if (needsEmailConfirmation) {
        setSuccessMsg(
          `Account created for ${email}. Please check your inbox and confirm your email address before signing in.`
        );
      } else {
        navigate('/dashboard', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Create Account"
      title="Start optimizing with ResumeRadar"
      subtitle="Save your resumes, track analysis history, and bookmark ATS-safe templates in your private workspace."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div className="rr-auth-alert info">
          <Info size={16} />
          <div>
            <strong>Supabase Not Configured Yet:</strong> Copy <code>.env.example</code> to{' '}
            <code>.env.local</code> with your Supabase URL and Anon Key to register real
            accounts.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rr-auth-alert error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rr-auth-alert success" role="status">
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rr-auth-form">
        <div className="rr-field">
          <label className="rr-label" htmlFor="reg-name">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            className="rr-input"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        <div className="rr-field">
          <label className="rr-label" htmlFor="reg-email">
            Email Address
          </label>
          <input
            id="reg-email"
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
            <label htmlFor="reg-password">Password</label>
            <span className="rr-hint">Minimum 8 characters</span>
          </div>
          <div className="rr-input-password-wrap">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="rr-input"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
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

        <div className="rr-field">
          <label className="rr-label" htmlFor="reg-confirm">
            Confirm Password
          </label>
          <input
            id="reg-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className="rr-input"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />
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
              Creating Account…
            </>
          ) : (
            <>
              Create Account <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
