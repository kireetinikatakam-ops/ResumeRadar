import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Database,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  Server,
  ShieldCheck,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import { checkParserHealth, getBackendStatus, SERVICE_CONFIG } from '../services/config';
import { StatusBadge } from '../components/common/StatusBadge';
import './WorkspacePages.css';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const {
    profile,
    resumes,
    analyses,
    isDemoMode,
    updateProfile,
    deleteResume,
    deleteAnalysisReport,
    clearAnalysisHistory,
    deleteAccountData,
    resetDemoWorkspace,
  } = useAppState();
  const { user, isSupabaseConfigured, signOut } = useAuth();
  const navigate = useNavigate();
  const backend = getBackendStatus();

  const [form, setForm] = useState({
    fullName: profile.fullName,
    email: profile.email,
    headline: profile.headline,
    location: profile.location,
    targetRole: profile.targetRole,
    targetIndustry: profile.targetIndustry,
    experienceLevel: profile.experienceLevel,
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');
  const [parserHealth, setParserHealth] = useState({ checked: false, online: false, data: null });

  useEffect(() => {
    setForm({
      fullName: profile.fullName || '',
      email: profile.email || user?.email || '',
      headline: profile.headline || '',
      location: profile.location || '',
      targetRole: profile.targetRole || '',
      targetIndustry: profile.targetIndustry || '',
      experienceLevel: profile.experienceLevel || '',
    });
  }, [profile, user]);

  useEffect(() => {
    let active = true;
    checkParserHealth().then((res) => {
      if (active) setParserHealth({ checked: true, online: res.online, data: res.data });
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      await updateProfile(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setProfileError(err?.message || 'Unable to save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const handleClearHistory = async () => {
    await clearAnalysisHistory();
    setPrivacyNotice('All saved analysis reports have been cleared.');
    setTimeout(() => setPrivacyNotice(''), 3000);
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeletingAccount(true);
    setDeleteAccountError('');
    try {
      await deleteAccountData();
      await signOut();
      setDeleteModalOpen(false);
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteAccountError(
        err?.message ||
          'Account deletion failed. Ensure migration 003_resume_editor_and_privacy.sql has been applied in Supabase.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const togglePref = (key) => {
    updateProfile({
      preferences: {
        [key]: !profile.preferences?.[key],
      },
    });
  };

  const handleResetDemo = () => {
    resetDemoWorkspace();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 2600);
  };

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Account &amp; Workspace</span>
          <h1 className="rr-page-title">Profile &amp; Settings</h1>
          <p className="rr-page-subtitle">
            Manage your candidate profile, theme appearance, analysis preferences, and
            backend integration configuration.
          </p>
        </div>
      </div>

      <div className="rr-settings-grid">
        {/* Left: Candidate Profile + Analysis Preferences */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <form onSubmit={handleSaveProfile} className="rr-card rr-panel" style={{ display: 'grid', gap: 16 }}>
            <div className="rr-panel-head" style={{ marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <User size={18} style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 className="rr-panel-title">Candidate Profile</h2>
                  <p className="rr-panel-sub">Personalizes your workspace and template drafts</p>
                </div>
              </div>
              {savedNotice && (
                <StatusBadge status="pass">
                  <Check size={12} /> {isSupabaseConfigured ? 'Synced to Supabase' : 'Saved locally'}
                </StatusBadge>
              )}
            </div>

            {profileError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--status-risk-bg)',
                  border: '1px solid var(--status-risk-border)',
                  color: 'var(--status-risk)',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={15} />
                <span>{profileError}</span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-name">Full Name</label>
                <input
                  id="prof-name"
                  className="rr-input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>

              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-email">Email</label>
                <input
                  id="prof-email"
                  type="email"
                  className="rr-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="rr-field">
              <label className="rr-label" htmlFor="prof-headline">Professional Headline</label>
              <input
                id="prof-headline"
                className="rr-input"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-role">Primary Target Role</label>
                <input
                  id="prof-role"
                  className="rr-input"
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                />
              </div>

              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-industry">Target Industry</label>
                <input
                  id="prof-industry"
                  className="rr-input"
                  value={form.targetIndustry}
                  onChange={(e) => setForm({ ...form, targetIndustry: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-location">Location Preference</label>
                <input
                  id="prof-location"
                  className="rr-input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              <div className="rr-field">
                <label className="rr-label" htmlFor="prof-level">Experience Level</label>
                <select
                  id="prof-level"
                  className="rr-select"
                  value={form.experienceLevel}
                  onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                >
                  <option value="">Select experience level</option>
                  <option>Early Career / Graduate (0–2 years)</option>
                  <option>Mid-Level (2–5 years)</option>
                  <option>Senior (5–8 years)</option>
                  <option>Staff / Principal (8+ years)</option>
                  <option>Leadership / Executive</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
              <button type="submit" className="rr-btn rr-btn-primary" disabled={savingProfile}>
                {savingProfile ? (
                  <>
                    <Loader2 size={15} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save size={15} /> Save Profile
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Preferences */}
          <section className="rr-card rr-panel" style={{ display: 'grid', gap: 12 }}>
            <div className="rr-panel-head" style={{ marginBottom: 4 }}>
              <div>
                <h2 className="rr-panel-title">Analysis &amp; Workspace Preferences</h2>
                <p className="rr-panel-sub">Customize how rubric diagnostics appear in your workspace</p>
              </div>
            </div>

            {[
              {
                key: 'showRubricWeights',
                title: 'Display Explicit Rubric Weights',
                desc: 'Show exact percentage weight for each dimension on analysis reports.',
              },
              {
                key: 'strictHeadingCheck',
                title: 'Strict Standard Section Headings',
                desc: 'Flag creative headings (e.g., "Toolkit") in favor of ATS-conventional titles.',
              },
              ...(isDemoMode
                ? [
                    {
                      key: 'includeSampleBanner',
                      title: 'Show Demo Mode Notice on Dashboard',
                      desc: 'Keep the Demo Mode sample data indicator visible while exploring.',
                    },
                  ]
                : []),
            ].map((item) => {
              const checked = Boolean(profile.preferences?.[item.key]);
              return (
                <div key={item.key} className="rr-toggle-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</div>
                    <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    className={`rr-switch ${checked ? 'on' : ''}`}
                    onClick={() => togglePref(item.key)}
                  >
                    <span className="rr-switch-thumb" />
                  </button>
                </div>
              );
            })}
          </section>

          {/* Privacy Controls & Data Deletion */}
          <section className="rr-card rr-panel" style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Lock size={17} style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 className="rr-panel-title">Privacy Controls &amp; Data Deletion</h2>
                  <p className="rr-panel-sub">
                    Full control over your resumes, saved analysis history, and account records
                  </p>
                </div>
              </div>
              {privacyNotice && <StatusBadge status="pass">{privacyNotice}</StatusBadge>}
            </div>

            <div className="rr-card-cream" style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', fontSize: '0.81rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <strong>How ResumeRadar handles your files:</strong> Uploaded PDF and DOCX files are
              parsed in memory by the FastAPI engine and are not permanently stored as raw files on
              disk. Your metadata, edited drafts, and reports are isolated per user via PostgreSQL
              Row Level Security (or kept strictly in your browser in Local Preview Mode).
            </div>

            <div className="rr-list-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                  Saved Analysis History ({analyses.length} report{analyses.length === 1 ? '' : 's'})
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Permanently remove all saved analysis reports while keeping your resume library.
                </div>
              </div>
              <button
                type="button"
                className="rr-btn rr-btn-secondary rr-btn-sm"
                onClick={handleClearHistory}
                disabled={analyses.length === 0}
              >
                <Trash2 size={14} /> Clear History
              </button>
            </div>

            {analyses.length > 0 && (
              <div style={{ display: 'grid', gap: 8, maxHeight: '240px', overflowY: 'auto', overflowX: 'hidden', minWidth: 0 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Delete Individual Analysis Reports ({analyses.length})
                </div>
                {analyses.map((rep) => (
                  <div key={rep.id} className="rr-list-row" style={{ padding: '10px 12px', minWidth: 0 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="rr-list-title" style={{ fontSize: '0.83rem' }}>
                        {rep.fileName}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {rep.jobTitle}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                      onClick={() => deleteAnalysisReport(rep.id)}
                      aria-label={`Delete report for ${rep.fileName}`}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                ))}
              </div>
            )}

            {resumes.length > 0 && (
              <div style={{ display: 'grid', gap: 8, maxHeight: '240px', overflowY: 'auto', overflowX: 'hidden', minWidth: 0 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Delete Saved Resume Metadata ({resumes.length})
                </div>
                {resumes.map((res) => (
                  <div key={res.id} className="rr-list-row" style={{ padding: '10px 12px', minWidth: 0 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="rr-list-title" style={{ fontSize: '0.83rem' }}>
                        {res.title}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {res.fileName}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                      onClick={() => deleteResume(res.id)}
                      aria-label={`Delete resume ${res.title}`}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                ))}
              </div>
            )}

            <hr className="rr-divider" />

            <div className="rr-list-row" style={{ borderColor: 'var(--status-risk-border)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--status-risk)' }}>
                  Delete Account &amp; All Associated Records
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Permanently deletes your account, profile, resumes, analysis reports, saved
                  templates, and preferences.
                </div>
              </div>
              <button
                type="button"
                className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeleteAccountError('');
                  setDeleteModalOpen(true);
                }}
              >
                <Trash2 size={14} /> Delete Account
              </button>
            </div>
          </section>
        </div>

        {/* Right: Theme Appearance & Backend Service Readiness */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <section className="rr-card rr-panel">
            <h2 className="rr-panel-title" style={{ marginBottom: 4 }}>Appearance</h2>
            <p className="rr-panel-sub" style={{ marginBottom: 16 }}>
              Your selection persists automatically across visits.
            </p>

            <div className="rr-theme-choice-grid">
              <button
                type="button"
                className={`rr-theme-choice ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
              >
                <div
                  className="rr-theme-swatch"
                  style={{ background: '#F8F3E9', borderColor: 'rgba(33,27,22,0.14)' }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#EDE2CF', border: '1px solid rgba(33,27,22,0.12)' }} />
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#211B16' }} />
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#D6B47A' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                  <Sun size={14} /> Light Ivory
                </div>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Ivory canvas, cream cards, espresso ink
                </span>
              </button>

              <button
                type="button"
                className={`rr-theme-choice ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <div
                  className="rr-theme-swatch"
                  style={{ background: '#15120F', borderColor: 'rgba(248,243,233,0.12)' }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#211B16', border: '1px solid rgba(248,243,233,0.12)' }} />
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#F8F3E9' }} />
                  <span style={{ width: 18, height: 18, borderRadius: 6, background: '#D6B47A' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                  <Moon size={14} /> Dark Espresso
                </div>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Deep espresso canvas, warm bronze accents
                </span>
              </button>
            </div>
          </section>

          {/* Backend Architecture Readiness */}
          <section className="rr-card rr-panel" style={{ display: 'grid', gap: 14 }}>
            <div>
              <span className="rr-eyebrow">Service Architecture</span>
              <h2 className="rr-panel-title" style={{ marginTop: 6 }}>
                Backend Connection Status
              </h2>
              <p className="rr-panel-sub">
                Frontend services are cleanly abstracted for drop-in Supabase &amp; Python integration.
              </p>
            </div>

            <div className="rr-list-row">
              <div className="rr-list-row-left">
                <div className="rr-file-icon">
                  <Database size={17} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Supabase (Auth &amp; Storage)</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {backend.supabaseConnected
                      ? SERVICE_CONFIG.supabaseUrl
                      : 'Local browser persistence active'}
                  </div>
                </div>
              </div>
              <StatusBadge status={backend.supabaseConnected ? 'pass' : 'gold'} showIcon={false}>
                {backend.supabaseConnected ? 'Connected' : 'Ready'}
              </StatusBadge>
            </div>

            <div className="rr-list-row">
              <div className="rr-list-row-left">
                <div className="rr-file-icon">
                  <Server size={17} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Python Analysis Engine</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {parserHealth.online
                      ? `${parserHealth.data?.extractors?.pdf || 'PyMuPDF'} & ${parserHealth.data?.extractors?.docx || 'python-docx'} (${SERVICE_CONFIG.parserApiUrl})`
                      : `Offline — start uvicorn main:app --port 8000 (${SERVICE_CONFIG.parserApiUrl})`}
                  </div>
                </div>
              </div>
              <StatusBadge status={!parserHealth.checked ? 'neutral' : parserHealth.online ? 'pass' : 'warn'} showIcon={false}>
                {!parserHealth.checked ? 'Checking' : parserHealth.online ? 'Connected' : 'Offline'}
              </StatusBadge>
            </div>

            <div
              className="rr-card-cream font-mono"
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.74rem',
                color: 'var(--text-secondary)',
                wordBreak: 'break-all',
                lineHeight: 1.6,
              }}
            >
              VITE_SUPABASE_URL=&lt;project-url&gt;
              <br />
              VITE_SUPABASE_ANON_KEY=&lt;anon-key&gt;
              <br />
              VITE_PARSER_API_URL=https://&lt;your-api-host&gt;/api/v1
            </div>
          </section>

          {/* Account & Session Security */}
          <section className="rr-card rr-panel" style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} style={{ color: 'var(--accent-primary)' }} />
                <h2 className="rr-panel-title">Account &amp; Security</h2>
              </div>
              <StatusBadge status={isSupabaseConfigured ? 'pass' : 'gold'} showIcon={false}>
                {isSupabaseConfigured ? 'Supabase Auth' : 'Preview Session'}
              </StatusBadge>
            </div>

            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Signed in as <strong style={{ color: 'var(--text-primary)' }}>{user?.email || profile.email}</strong>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/reset-password" className="rr-btn rr-btn-secondary rr-btn-sm">
                <KeyRound size={14} /> Update Password
              </Link>
              <button
                type="button"
                className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                onClick={handleSignOut}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </section>

          {/* Local Demo Data Reset (only shown when explicitly in Demo Mode) */}
          {isDemoMode && (
            <section className="rr-card rr-panel">
              <h3 style={{ fontSize: '0.96rem', marginBottom: 6 }}>Demo Mode Sample Data</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Restore the illustrative sample resumes and demonstration analysis reports in Demo Mode.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="rr-btn rr-btn-secondary rr-btn-sm"
                  onClick={handleResetDemo}
                >
                  <RotateCcw size={14} /> Reset Demo Sample Data
                </button>
                {resetNotice && <StatusBadge status="pass">Demo data restored</StatusBadge>}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Account Deletion Confirmation Modal */}
      {deleteModalOpen &&
        createPortal(
          <div
            className="rr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onClick={() => !deletingAccount && setDeleteModalOpen(false)}
          >
            <div className="rr-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                <div>
                  <span className="rr-eyebrow" style={{ color: 'var(--status-risk)' }}>
                    Permanent Action
                  </span>
                  <h2 id="delete-account-title" style={{ fontSize: '1.25rem', marginTop: 4 }}>
                    Delete your ResumeRadar account?
                  </h2>
                </div>
                <button
                  type="button"
                  className="rr-btn rr-btn-ghost rr-btn-sm"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deletingAccount}
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.55 }}>
                This permanently removes your profile, all {resumes.length} resume record(s), all{' '}
                {analyses.length} analysis report(s), saved templates, and preferences. This cannot
                be undone.
              </p>

              {deleteAccountError && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 14,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--status-risk-bg)',
                    border: '1px solid var(--status-risk-border)',
                    color: 'var(--status-risk)',
                    fontSize: '0.82rem',
                  }}
                >
                  {deleteAccountError}
                </div>
              )}

              <form onSubmit={handleDeleteAccount} style={{ display: 'grid', gap: 14 }}>
                <div className="rr-field">
                  <label className="rr-label" htmlFor="confirm-delete-input">
                    Type <strong>DELETE</strong> to confirm
                  </label>
                  <input
                    id="confirm-delete-input"
                    className="rr-input"
                    placeholder="DELETE"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="rr-btn rr-btn-secondary"
                    onClick={() => setDeleteModalOpen(false)}
                    disabled={deletingAccount}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rr-btn rr-btn-primary"
                    style={{
                      background: 'var(--status-risk)',
                      color: '#FFFDF9',
                      borderColor: 'var(--status-risk)',
                    }}
                    disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || deletingAccount}
                  >
                    {deletingAccount ? 'Deleting…' : 'Permanently Delete Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
