import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Copy,
  Edit3,
  FileBarChart2,
  FilePenLine,
  FilePlus2,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatBytes } from '../services/analysisService';
import './WorkspacePages.css';

const STATUS_FILTERS = ['All', 'Reviewed', 'Needs Revision', 'Draft'];

export function MyResumesPage() {
  const {
    resumes,
    workspaceLoading,
    createBlankResume,
    setPrimaryResume,
    renameResume,
    duplicateResume,
    deleteResume,
    setActiveAnalysisId,
  } = useAppState();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editRole, setEditRole] = useState('');
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  const navigate = useNavigate();

  const handleCreateResume = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreatingBusy(true);
    try {
      const created = await createBlankResume({
        title: newTitle.trim() || 'Untitled Resume',
        targetRole: newRole.trim(),
      });
      setCreatingOpen(false);
      setNewTitle('');
      setNewRole('');
      navigate(`/editor/${created.id}`);
    } catch (err) {
      setCreateError(err?.message || 'Could not create resume.');
    } finally {
      setCreatingBusy(false);
    }
  };

  const filtered = resumes.filter((item) => {
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.fileName.toLowerCase().includes(q) ||
      item.targetRole.toLowerCase().includes(q) ||
      (item.tags || []).some((t) => t.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const openEditModal = (res) => {
    setEditing(res);
    setEditTitle(res.title);
    setEditRole(res.targetRole);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editing) return;
    renameResume(editing.id, editTitle, editRole);
    setEditing(null);
  };

  const handleOpenReport = (analysisId) => {
    setActiveAnalysisId(analysisId);
    navigate(`/results/${analysisId}`);
  };

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Document Library</span>
          <h1 className="rr-page-title">My Resumes</h1>
          <p className="rr-page-subtitle">
            Organize tailored resume versions by role, designate your primary copy, and
            jump straight into linked analysis reports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="rr-btn rr-btn-secondary"
            onClick={() => {
              setCreateError('');
              setNewTitle('');
              setNewRole('');
              setCreatingOpen(true);
            }}
          >
            <Plus size={15} />
            Create New Resume
          </button>
          <Link to="/analyzer" className="rr-btn rr-btn-primary">
            <FileUp size={15} />
            Upload &amp; Analyze New
          </Link>
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="rr-toolbar">
        <div className="rr-search-wrap">
          <Search size={16} />
          <input
            type="search"
            className="rr-input"
            placeholder="Search by title, role, filename, or skill…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search resumes"
          />
        </div>

        <div className="rr-filter-tabs" role="tablist" aria-label="Filter resumes by status">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              className={`rr-filter-tab ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Resume List */}
      {workspaceLoading ? (
        <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '52px 24px' }}>
          <Loader2
            size={24}
            style={{
              color: 'var(--accent-primary)',
              margin: '0 auto 12px',
              animation: 'rr-radar-sweep 1s linear infinite',
            }}
          />
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Loading your resumes…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '52px 24px' }}>
          <FileText size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>
            {resumes.length === 0 ? 'Your resume library is empty' : 'No matching resumes found'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '18px' }}>
            {resumes.length === 0
              ? 'Create a blank resume from scratch in the Editor or upload an existing PDF/DOCX in the Resume Analyzer.'
              : 'Try clearing your filter or upload a fresh PDF/DOCX in the Resume Analyzer.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {(query || statusFilter !== 'All') && (
              <button
                type="button"
                className="rr-btn rr-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('All');
                }}
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              className="rr-btn rr-btn-secondary"
              onClick={() => {
                setCreateError('');
                setNewTitle('');
                setNewRole('');
                setCreatingOpen(true);
              }}
            >
              <FilePlus2 size={15} /> Create Blank Resume
            </button>
            <Link to="/analyzer" className="rr-btn rr-btn-primary">
              <FileUp size={15} /> Analyze a Resume
            </Link>
          </div>
        </div>
      ) : (
        <div className="rr-list-stack">
          {filtered.map((res) => (
            <article key={res.id} className="rr-card rr-card-interactive rr-panel" style={{ padding: '20px 22px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div className="rr-list-row-left" style={{ alignItems: 'flex-start' }}>
                  <div className="rr-file-icon" style={{ marginTop: 2 }}>
                    <FileText size={19} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h2 style={{ fontSize: '1.02rem' }}>{res.title}</h2>
                      {res.isPrimary && (
                        <span className="rr-badge rr-badge-gold">
                          <Star size={11} fill="currentColor" /> Primary
                        </span>
                      )}
                      {res.isSample && (
                        <span className="rr-badge rr-badge-neutral">Sample Data</span>
                      )}
                    </div>

                    <div className="rr-list-meta" style={{ marginTop: '6px' }}>
                      <span className="font-mono">{res.fileName}</span>
                      <span>•</span>
                      <span>{res.fileType} ({formatBytes(res.fileSizeBytes)})</span>
                      <span>•</span>
                      <span>Target: {res.targetRole}</span>
                      <span>•</span>
                      <span>{res.version}</span>
                    </div>

                    {res.tags && res.tags.length > 0 && (
                      <div className="rr-pill-group" style={{ marginTop: '12px' }}>
                        {res.tags.map((tag) => (
                          <span key={tag} className="rr-skill-pill">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                  <StatusBadge
                    status={
                      res.status === 'Reviewed'
                        ? 'pass'
                        : res.status === 'Needs Revision'
                          ? 'warn'
                          : 'neutral'
                    }
                  >
                    {res.status}
                  </StatusBadge>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <Link
                      to={`/editor/${res.id}`}
                      className="rr-btn rr-btn-secondary rr-btn-sm"
                    >
                      <FilePenLine size={14} /> Open Editor
                    </Link>

                    {res.latestAnalysisId ? (
                      <button
                        type="button"
                        className="rr-btn rr-btn-primary rr-btn-sm"
                        onClick={() => handleOpenReport(res.latestAnalysisId)}
                      >
                        <FileBarChart2 size={14} /> View Analysis
                      </button>
                    ) : (
                      <Link to="/analyzer" className="rr-btn rr-btn-secondary rr-btn-sm">
                        <FileUp size={14} /> Run Scan
                      </Link>
                    )}

                    {!res.isPrimary && (
                      <button
                        type="button"
                        className="rr-btn rr-btn-ghost rr-btn-sm"
                        onClick={() => setPrimaryResume(res.id)}
                        title="Set as primary resume"
                      >
                        <Star size={14} /> Primary
                      </button>
                    )}

                    <button
                      type="button"
                      className="rr-btn rr-btn-ghost rr-btn-sm"
                      onClick={() => openEditModal(res)}
                      title="Rename or update target role"
                    >
                      <Edit3 size={14} /> Edit
                    </button>

                    <button
                      type="button"
                      className="rr-btn rr-btn-ghost rr-btn-sm"
                      onClick={() => duplicateResume(res.id)}
                      title="Duplicate resume entry"
                    >
                      <Copy size={14} />
                    </button>

                    <button
                      type="button"
                      className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                      onClick={() => deleteResume(res.id)}
                      title="Remove from library"
                      aria-label={`Delete ${res.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Rename Modal */}
      {editing &&
        createPortal(
          <div
            className="rr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => setEditing(null)}
          >
          <div className="rr-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: '1.2rem' }}>Edit Resume Details</h2>
              <button
                type="button"
                className="rr-btn rr-btn-ghost rr-btn-sm"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 16 }}>
              <div className="rr-field">
                <label className="rr-label" htmlFor="edit-resume-title">
                  Display Title
                </label>
                <input
                  id="edit-resume-title"
                  className="rr-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>

              <div className="rr-field">
                <label className="rr-label" htmlFor="edit-resume-role">
                  Target Role
                </label>
                <input
                  id="edit-resume-role"
                  className="rr-input"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="rr-btn rr-btn-secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="rr-btn rr-btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
      {/* Create Blank Resume Modal */}
      {creatingOpen &&
        createPortal(
          <div
            className="rr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => !creatingBusy && setCreatingOpen(false)}
          >
            <div className="rr-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <h2 style={{ fontSize: '1.2rem' }}>Create New Resume</h2>
                <button
                  type="button"
                  className="rr-btn rr-btn-ghost rr-btn-sm"
                  onClick={() => setCreatingOpen(false)}
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              {createError && (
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
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AlertCircle size={15} />
                  <span>{createError}</span>
                </div>
              )}

              <form onSubmit={handleCreateResume} style={{ display: 'grid', gap: 16 }}>
                <div className="rr-field">
                  <label className="rr-label" htmlFor="create-resume-title">
                    Resume Title
                  </label>
                  <input
                    id="create-resume-title"
                    className="rr-input"
                    placeholder="e.g., Full-Stack Engineer Resume"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="rr-field">
                  <label className="rr-label" htmlFor="create-resume-role">
                    Target Role (Optional)
                  </label>
                  <input
                    id="create-resume-role"
                    className="rr-input"
                    placeholder="e.g., Software Engineer"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                  <button
                    type="button"
                    className="rr-btn rr-btn-secondary"
                    onClick={() => setCreatingOpen(false)}
                    disabled={creatingBusy}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="rr-btn rr-btn-primary" disabled={creatingBusy}>
                    {creatingBusy ? 'Creating…' : 'Create & Open Editor'}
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
