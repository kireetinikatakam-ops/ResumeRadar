import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function ResetPasswordPage() {
  const { updatePassword, isSupabaseConfigured, isAuthenticated, isRecoverySession } =
    useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setErrorMsg(error.message || 'Could not update password. Try requesting a fresh reset link.');
        return;
      }
      setSuccessMsg('Your password has been updated. Redirecting to your workspace…');
      setTimeout(() => navigate('/dashboard', { replace: true }), 1400);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Set New Password"
      title="Choose a new password"
      subtitle="Enter a strong new password to regain secure access to your ResumeRadar workspace."
      footer={
        <>
          Need a new link? <Link to="/forgot-password">Request password reset</Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div className="rr-auth-alert info">
          <Info size={16} />
          <div>
            <strong>Supabase Not Configured:</strong> Configure your Supabase keys in{' '}
            <code>.env.local</code> to complete password resets.
          </div>
        </div>
      )}

      {isSupabaseConfigured && !isAuthenticated && !isRecoverySession && (
        <div className="rr-auth-alert info">
          <Info size={16} />
          <div>
            Open this page directly from the password reset email link sent by Supabase so
            your recovery token is verified automatically.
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
          <div className="rr-label">
            <label htmlFor="reset-password">New Password</label>
            <span className="rr-hint">Minimum 8 characters</span>
          </div>
          <div className="rr-input-password-wrap">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="rr-input"
              placeholder="Enter new password"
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
          <label className="rr-label" htmlFor="reset-confirm">
            Confirm New Password
          </label>
          <input
            id="reset-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className="rr-input"
            placeholder="Repeat new password"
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
          style={{ width: '100%' }}
        >
          {submitting ? (
            <>
              <Loader2 size={16} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
              Updating Password…
            </>
          ) : (
            <>
              <KeyRound size={16} /> Update Password
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
