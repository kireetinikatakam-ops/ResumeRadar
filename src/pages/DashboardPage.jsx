import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckSquare,
  FileBarChart2,
  FilePenLine,
  FileStack,
  FileText,
  FileUp,
  Info,
  LayoutTemplate,
  Scale,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { MethodologyModal } from '../components/common/MethodologyModal';
import { formatBytes } from '../services/analysisService';
import './WorkspacePages.css';

function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}

export function DashboardPage() {
  const {
    resumes,
    analyses,
    profile,
    completedRecs,
    isDemoMode,
    syncError,
    toggleCompletedRec,
    setActiveAnalysisId,
  } = useAppState();
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const navigate = useNavigate();

  const latestAnalysis = analyses[0] || null;
  const primaryResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;
  const latestRecs = latestAnalysis?.recommendations || [];
  const completedCount = latestRecs.filter((r) => completedRecs.includes(r.id)).length;
  const firstName = (profile.fullName || '').trim().split(/\s+/)[0] || '';

  const openReport = (id) => {
    setActiveAnalysisId(id);
    navigate(`/results/${id}`);
  };

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Workspace Overview</span>
          <h1 className="rr-page-title">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome to ResumeRadar'}
          </h1>
          <p className="rr-page-subtitle">
            Track resume readiness, inspect recent analyses, and complete prioritized
            improvements{' '}
            {profile.targetRole
              ? `for your ${profile.targetRole} applications.`
              : 'for your upcoming applications.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="rr-btn rr-btn-secondary"
            onClick={() => setMethodologyOpen(true)}
          >
            <Scale size={15} />
            Rubric Methodology
          </button>
          <Link to="/analyzer" className="rr-btn rr-btn-primary">
            <FileUp size={15} />
            Analyze a Resume
          </Link>
        </div>
      </div>

      {syncError && (
        <div
          role="alert"
          style={{
            marginBottom: '20px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--status-risk-bg)',
            border: '1px solid var(--status-risk-border)',
            color: 'var(--status-risk)',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertCircle size={17} />
          <span>{syncError}</span>
        </div>
      )}

      {isDemoMode && profile.preferences?.includeSampleBanner && (
        <div className="rr-notice" style={{ marginBottom: '24px' }}>
          <Info size={18} />
          <div>
            <strong>Demo Mode Active (Illustrative Sample Data):</strong> You explicitly
            entered local Demo Mode with sample resumes and demonstration reports. Sign out
            or configure Supabase in <code>.env.local</code> for private per-user cloud accounts.
          </div>
        </div>
      )}

      {/* 2.5D Elevated KPI Cards */}
      <section className="rr-kpi-grid" aria-label="Workspace key metrics">
        <div className="rr-card rr-card-interactive rr-kpi-card">
          <div className="rr-kpi-top">
            <span>Resumes Managed</span>
            <FileStack size={17} />
          </div>
          <div className="rr-kpi-val">{resumes.length}</div>
          <div className="rr-kpi-sub">
            Primary: {primaryResume ? primaryResume.version : 'None set'}
          </div>
        </div>

        <div className="rr-card rr-card-interactive rr-kpi-card">
          <div className="rr-kpi-top">
            <span>Analysis Reports</span>
            <FileBarChart2 size={17} />
          </div>
          <div className="rr-kpi-val">{analyses.length}</div>
          <div className="rr-kpi-sub">
            {analyses.filter((a) => a.jobSpecific).length} role-specific comparisons
          </div>
        </div>

        <div className="rr-card rr-card-interactive rr-kpi-card">
          <div className="rr-kpi-top">
            <span>Latest Readiness Index</span>
            <Sparkles size={17} />
          </div>
          <div className="rr-kpi-val">
            {latestAnalysis?.overallIndex != null ? `${latestAnalysis.overallIndex}/100` : 'Pending'}
          </div>
          <div className="rr-kpi-sub">
            {latestAnalysis?.analysisMode === 'sample_preview'
              ? 'Illustrative sample rubric'
              : 'Weighted rubric v1.0'}
          </div>
        </div>

        <div className="rr-card rr-card-interactive rr-kpi-card">
          <div className="rr-kpi-top">
            <span>Edits Completed</span>
            <CheckSquare size={17} />
          </div>
          <div className="rr-kpi-val">
            {completedCount}/{latestRecs.length}
          </div>
          <div className="rr-kpi-sub">From most recent report</div>
        </div>
      </section>

      {/* Main Two-Column Dashboard Grid */}
      <div className="rr-dash-grid">
        {/* Left Column: Recent Analyses + Resume Library Snapshot */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <section className="rr-card rr-panel">
            <div className="rr-panel-head">
              <div>
                <h2 className="rr-panel-title">Recent Analyses</h2>
                <p className="rr-panel-sub">
                  Open any report to review parsing checks, sections, and keyword overlap.
                </p>
              </div>
              <Link to="/results" className="rr-btn rr-btn-ghost rr-btn-sm">
                View Latest <ArrowRight size={14} />
              </Link>
            </div>

            {analyses.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                No analysis reports yet. Upload a PDF or DOCX in{' '}
                <Link to="/analyzer" style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>
                  Resume Analyzer
                </Link>{' '}
                to inspect your first resume.
              </p>
            ) : (
              <div className="rr-list-stack">
                {analyses.map((item) => (
                  <div key={item.id} className="rr-list-row">
                    <div className="rr-list-row-left">
                      <div className="rr-file-icon">
                        <FileText size={18} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="rr-list-title">{item.fileName}</div>
                        <div className="rr-list-meta">
                          <span>{item.jobTitle}</span>
                          <span>•</span>
                          <span>{formatShortDate(item.analyzedAt)}</span>
                          {item.analysisMode === 'sample_preview' && (
                            <span className="rr-badge rr-badge-neutral">Sample Data</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rr-list-row-right">
                      <StatusBadge
                        status={item.parsingCompatibility?.level || 'neutral'}
                        showIcon={false}
                      >
                        {item.overallIndex != null ? `${item.overallIndex}/100` : 'Structure Check'}
                      </StatusBadge>
                      <button
                        type="button"
                        className="rr-btn rr-btn-secondary rr-btn-sm"
                        onClick={() => openReport(item.id)}
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rr-card rr-panel">
            <div className="rr-panel-head">
              <div>
                <h2 className="rr-panel-title">My Resumes Snapshot</h2>
                <p className="rr-panel-sub">
                  Keep tailored versions organized by target role.
                </p>
              </div>
              <Link to="/resumes" className="rr-btn rr-btn-ghost rr-btn-sm">
                Manage All <ArrowRight size={14} />
              </Link>
            </div>

            {resumes.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  You haven&rsquo;t added any resumes yet. Create a blank resume in the Editor
                  or upload an existing file to begin.
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Link to="/editor" className="rr-btn rr-btn-secondary rr-btn-sm">
                    <FilePenLine size={14} /> Create Blank Resume
                  </Link>
                  <Link to="/analyzer" className="rr-btn rr-btn-primary rr-btn-sm">
                    <FileUp size={14} /> Upload Resume
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rr-list-stack">
                {resumes.slice(0, 3).map((res) => (
                  <div key={res.id} className="rr-list-row">
                    <div className="rr-list-row-left">
                      <div className="rr-file-icon">
                        <FileStack size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="rr-list-title">
                          {res.title}{' '}
                          {res.isPrimary && (
                            <Star
                              size={13}
                              fill="var(--brand-champagne)"
                              color="var(--brand-champagne)"
                              style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 4 }}
                            />
                          )}
                        </div>
                        <div className="rr-list-meta">
                          <span>{res.fileType}</span>
                          <span>•</span>
                          <span>{formatBytes(res.fileSizeBytes)}</span>
                          {res.targetRole && (
                            <>
                              <span>•</span>
                              <span>{res.targetRole}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rr-list-row-right">
                      <StatusBadge
                        status={
                          res.status === 'Reviewed'
                            ? 'pass'
                            : res.status === 'Needs Revision'
                              ? 'warn'
                              : 'neutral'
                        }
                        showIcon={false}
                      >
                        {res.status}
                      </StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Actionable Improvement Checklist + Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <section className="rr-card rr-panel">
            <div className="rr-panel-head">
              <div>
                <h2 className="rr-panel-title">Priority Improvements</h2>
                <p className="rr-panel-sub">
                  {latestAnalysis
                    ? `From ${latestAnalysis.fileName}`
                    : 'Run an analysis to generate tailored edits.'}
                </p>
              </div>
            </div>

            {latestRecs.length > 0 ? (
              <div className="rr-list-stack">
                {latestRecs.map((rec) => {
                  const done = completedRecs.includes(rec.id);
                  return (
                    <label
                      key={rec.id}
                      className={`rr-check-row ${done ? 'done' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleCompletedRec(rec.id)}
                      />
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            marginBottom: '4px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.88rem',
                              fontWeight: 600,
                              textDecoration: done ? 'line-through' : 'none',
                            }}
                          >
                            {rec.title}
                          </span>
                          <span
                            className={`rr-badge ${
                              rec.priority === 'High'
                                ? 'rr-badge-warn'
                                : 'rr-badge-neutral'
                            }`}
                          >
                            {rec.priority}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
                          {rec.category}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                No recommendations yet. Upload a resume in the Analyzer to begin.
              </p>
            )}

            {latestAnalysis && (
              <div style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="rr-btn rr-btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => openReport(latestAnalysis.id)}
                >
                  Open Full Breakdown <ArrowRight size={14} />
                </button>
              </div>
            )}
          </section>

          <section className="rr-card-cream rr-panel">
            <span className="rr-eyebrow">Quick Actions</span>
            <h3 style={{ fontSize: '1.08rem', marginTop: '8px', marginBottom: '12px' }}>
              Prepare your next tailored submission
            </h3>
            <div style={{ display: 'grid', gap: '10px' }}>
              <Link to="/analyzer" className="rr-btn rr-btn-primary">
                <FileUp size={15} /> Upload PDF or DOCX
              </Link>
              <Link to="/templates" className="rr-btn rr-btn-secondary">
                <LayoutTemplate size={15} /> Browse ATS-Safe Templates
              </Link>
            </div>
          </section>
        </div>
      </div>

      <MethodologyModal open={methodologyOpen} onClose={() => setMethodologyOpen(false)} />
    </div>
  );
}
