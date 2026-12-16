import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Loader2, Mail } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function ForgotPasswordPage() {
  const { requestPasswordReset, isSupabaseConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await requestPasswordReset(email);
      if (error) {
        setErrorMsg(error.message || 'Unable to send reset instructions.');
        return;
      }
      setSuccessMsg(
        `If an account exists for ${email}, a password reset link has been sent. Open the link from your inbox to choose a new password.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Password Recovery"
      title="Reset your password"
      subtitle="Enter the email address associated with your ResumeRadar account and we will send a secure recovery link."
      footer={
        <>
          Remembered your password? <Link to="/login">Return to Sign In</Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div className="rr-auth-alert info">
          <Info size={16} />
          <div>
            <strong>Supabase Required for Email Recovery:</strong> Configure{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code>.env.local</code> to send recovery emails.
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
          <label className="rr-label" htmlFor="forgot-email">
            Account Email
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            className="rr-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
              Sending Reset Link…
            </>
          ) : (
            <>
              <Mail size={16} /> Send Reset Link
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
