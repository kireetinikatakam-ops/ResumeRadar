import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Eye,
  FilePenLine,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { RESUME_TEMPLATES } from '../data/templates';
import { useAppState } from '../context/AppStateContext';
import { TemplateThumbnail } from '../components/templates/TemplateThumbnail';
import { ResumeLivePreview } from '../components/editor/ResumeLivePreview';
import './WorkspacePages.css';
import './ResumeEditor.css';

const FILTERS = [
  'All',
  'ATS-Safe',
  'Saved',
  'Corporate & Traditional',
  'Contemporary & Design',
  'Software & Engineering',
  'Students & Early Career',
];

export function TemplatesPage() {
  const {
    resumes,
    savedTemplates,
    toggleSavedTemplate,
    addTemplateAsResume,
    applyTemplateToResume,
  } = useAppState();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [previewTpl, setPreviewTpl] = useState(null);
  const [previewAtsMode, setPreviewAtsMode] = useState(false);
  const [targetResumeId, setTargetResumeId] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [statusNotice, setStatusNotice] = useState('');
  const navigate = useNavigate();

  const primaryUserResume = useMemo(
    () => resumes.find((r) => r.isPrimary) || resumes[0] || null,
    [resumes]
  );

  const selectedResumeForApply = useMemo(
    () => resumes.find((r) => r.id === targetResumeId) || primaryUserResume || null,
    [resumes, targetResumeId, primaryUserResume]
  );

  // When previewing a template in the full-size modal, show the user's OWN saved
  // resume content if it has real sections; otherwise show a clearly labeled
  // illustrative layout specimen (which is NEVER copied into any user resume).
  const userResumeHasContent = Boolean(
    selectedResumeForApply?.contentJson &&
      (selectedResumeForApply.contentJson.summary?.trim() ||
        selectedResumeForApply.contentJson.experience?.length > 0 ||
        selectedResumeForApply.contentJson.education?.length > 0 ||
        selectedResumeForApply.contentJson.skills?.length > 0 ||
        selectedResumeForApply.contentJson.projects?.length > 0)
  );

  const filtered = RESUME_TEMPLATES.filter((tpl) => {
    const matchesFilter =
      filter === 'All'
        ? true
        : filter === 'ATS-Safe'
          ? tpl.atsFriendly
          : filter === 'Saved'
            ? savedTemplates.includes(tpl.id)
            : tpl.category === filter;

    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      tpl.name.toLowerCase().includes(q) ||
      tpl.category.toLowerCase().includes(q) ||
      tpl.layout.toLowerCase().includes(q) ||
      tpl.tagline.toLowerCase().includes(q) ||
      tpl.recommendedFor.some((r) => r.toLowerCase().includes(q));

    return matchesFilter && matchesQuery;
  });

  const openPreview = (tpl) => {
    setPreviewTpl(tpl);
    setPreviewAtsMode(false);
    if (!targetResumeId && primaryUserResume) {
      setTargetResumeId(primaryUserResume.id);
    }
  };

  const handleApplyToExisting = async (tpl, resumeIdToUpdate) => {
    if (!resumeIdToUpdate) return;
    setBusyId(tpl.id);
    try {
      await applyTemplateToResume(resumeIdToUpdate, tpl.key);
      setPreviewTpl(null);
      navigate(`/editor/${resumeIdToUpdate}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateBlankWithTemplate = async (tpl) => {
    setBusyId(tpl.id);
    try {
      const created = await addTemplateAsResume(tpl);
      setStatusNotice(`Created blank "${tpl.name}" resume.`);
      setPreviewTpl(null);
      if (created?.id) {
        navigate(`/editor/${created.id}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const previewDraftForModal = useMemo(() => {
    if (!previewTpl) return null;
    if (userResumeHasContent && selectedResumeForApply?.contentJson) {
      return {
        ...selectedResumeForApply.contentJson,
        sectionOrder:
          selectedResumeForApply.contentJson.sectionOrder?.length > 0
            ? selectedResumeForApply.contentJson.sectionOrder
            : [...previewTpl.defaultOrder],
      };
    }
    return previewTpl.sampleDraft;
  }, [previewTpl, userResumeHasContent, selectedResumeForApply]);

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Editorial Layout System</span>
          <h1 className="rr-page-title">Resume Templates</h1>
          <p className="rr-page-subtitle">
            Four structurally distinct layouts crafted for corporate, contemporary, technical,
            and early-career roles. Switching templates preserves all of your existing resume
            data and never inserts sample content.
          </p>
        </div>

        <button
          type="button"
          className="rr-btn rr-btn-secondary"
          onClick={() => navigate('/resumes')}
        >
          Go to My Resumes
        </button>
      </div>

      {statusNotice && (
        <div className="rr-notice" style={{ marginBottom: 18 }}>
          <Check size={16} />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rr-toolbar">
        <div className="rr-search-wrap">
          <Search size={16} />
          <input
            type="search"
            className="rr-input"
            placeholder="Search templates by role, structure, or style…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search resume templates"
          />
        </div>

        <div className="rr-filter-tabs" role="tablist" aria-label="Filter templates by category">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              className={`rr-filter-tab ${filter === cat ? 'active' : ''}`}
              onClick={() => setFilter(cat)}
            >
              {cat}
              {cat === 'Saved' && savedTemplates.length > 0 ? ` (${savedTemplates.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive 2x2 Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '52px 24px' }}>
          <h3 style={{ fontSize: '1.08rem', marginBottom: '8px' }}>No templates match your filter</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '16px' }}>
            Reset your category or search query to view all four resume layouts.
          </p>
          <button
            type="button"
            className="rr-btn rr-btn-secondary"
            onClick={() => {
              setFilter('All');
              setQuery('');
            }}
          >
            Show All Templates
          </button>
        </div>
      ) : (
        <div className="rr-templates-grid rr-templates-grid-4">
          {filtered.map((tpl) => {
            const isSaved = savedTemplates.includes(tpl.id);
            const isBusy = busyId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="rr-card rr-card-interactive rr-template-card"
                data-template-card={tpl.key}
              >
                {/* Accurate Live Structural Thumbnail — click opens full-size live preview */}
                <button
                  type="button"
                  className="rr-template-thumb-btn"
                  onClick={() => openPreview(tpl)}
                  aria-label={`Preview ${tpl.name} full-size layout`}
                >
                  <TemplateThumbnail templateKey={tpl.key} size="lg" />
                  <span className="rr-template-thumb-overlay">
                    <Eye size={14} /> Full-Size Live Preview
                  </span>
                </button>

                <div className="rr-template-body">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <h2 style={{ fontSize: '1.1rem' }}>{tpl.name}</h2>
                      <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        {tpl.layout} • {tpl.density}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rr-btn rr-btn-ghost rr-btn-sm"
                      onClick={() => toggleSavedTemplate(tpl.id)}
                      aria-label={isSaved ? `Unsave ${tpl.name}` : `Save ${tpl.name}`}
                      title={isSaved ? 'Saved' : 'Save template'}
                    >
                      <Bookmark
                        size={16}
                        fill={isSaved ? 'var(--accent-primary)' : 'none'}
                        color={isSaved ? 'var(--accent-primary)' : 'currentColor'}
                      />
                    </button>
                  </div>

                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {tpl.tagline}
                  </p>

                  <div className="rr-pill-group">
                    <span className="rr-badge rr-badge-gold">{tpl.category}</span>
                    {tpl.atsFriendly ? (
                      <span className="rr-badge rr-badge-pass">
                        <ShieldCheck size={11} /> {tpl.atsBadge}
                      </span>
                    ) : (
                      <span className="rr-badge rr-badge-warn">
                        <AlertTriangle size={11} /> {tpl.atsBadge}
                      </span>
                    )}
                  </div>

                  {tpl.atsWarning && (
                    <div className="rr-template-ats-note">
                      <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{tpl.atsWarning}</span>
                    </div>
                  )}

                  <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                    Best for: {tpl.recommendedFor.join(', ')}
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="rr-btn rr-btn-secondary rr-btn-sm"
                      style={{ flex: '1 1 110px' }}
                      onClick={() => openPreview(tpl)}
                    >
                      <Eye size={14} /> Live Preview
                    </button>

                    {primaryUserResume ? (
                      <button
                        type="button"
                        className="rr-btn rr-btn-primary rr-btn-sm"
                        style={{ flex: '1 1 140px' }}
                        disabled={isBusy}
                        onClick={() => handleApplyToExisting(tpl, primaryUserResume.id)}
                      >
                        <FilePenLine size={14} /> Apply to My Resume
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="rr-btn rr-btn-primary rr-btn-sm"
                        style={{ flex: '1 1 140px' }}
                        disabled={isBusy}
                        onClick={() => handleCreateBlankWithTemplate(tpl)}
                      >
                        <Plus size={14} /> Start Blank
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Size Live Preview Modal */}
      {previewTpl &&
        createPortal(
          <div
            className="rr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tpl-preview-title"
            onClick={() => setPreviewTpl(null)}
          >
            <div className="rr-modal rr-tpl-preview-modal" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="rr-eyebrow">{previewTpl.category}</span>
                    {previewTpl.atsFriendly ? (
                      <span className="rr-badge rr-badge-pass">
                        <ShieldCheck size={11} /> {previewTpl.atsBadge}
                      </span>
                    ) : (
                      <span className="rr-badge rr-badge-warn">
                        <AlertTriangle size={11} /> {previewTpl.atsBadge}
                      </span>
                    )}
                  </div>
                  <h2 id="tpl-preview-title" style={{ fontSize: '1.4rem', marginTop: 6 }}>
                    {previewTpl.name}
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    {previewTpl.layout} • {previewTpl.density}
                  </p>
                </div>
                <button
                  type="button"
                  className="rr-btn rr-btn-ghost rr-btn-sm"
                  onClick={() => setPreviewTpl(null)}
                  aria-label="Close preview"
                >
                  <X size={19} />
                </button>
              </div>

              {/* Preview Source Clarity + Modern Minimal ATS Toggle */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 14,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-muted)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span>
                  {userResumeHasContent ? (
                    <>
                      Previewing with your resume:{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {selectedResumeForApply.title}
                      </strong>
                    </>
                  ) : (
                    <>
                      <strong>Illustrative layout preview only:</strong> Applying or creating a
                      resume uses your own data (or starts blank) — sample text is never inserted.
                    </>
                  )}
                </span>

                {previewTpl.supportsAtsSafeToggle && (
                  <div className="rr-filter-tabs" role="tablist" aria-label="Preview layout mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={!previewAtsMode}
                      className={`rr-filter-tab ${!previewAtsMode ? 'active' : ''}`}
                      onClick={() => setPreviewAtsMode(false)}
                    >
                      Sidebar Layout
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewAtsMode}
                      className={`rr-filter-tab ${previewAtsMode ? 'active' : ''}`}
                      onClick={() => setPreviewAtsMode(true)}
                    >
                      ATS-Safe Single-Column Export
                    </button>
                  </div>
                )}
              </div>

              {/* Real Full-Size ResumeLivePreview Sheet */}
              <div className="rr-paper-frame" style={{ maxHeight: '56vh', marginBottom: 18 }}>
                <ResumeLivePreview
                  draft={previewDraftForModal}
                  templateKey={previewTpl.key}
                  atsSafePreview={previewAtsMode}
                />
              </div>

              {/* ATS & Layout Notes */}
              <div className="rr-card-cream" style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', marginBottom: 18 }}>
                <div style={{ fontWeight: 600, fontSize: '0.87rem', marginBottom: 8 }}>
                  {previewTpl.atsFriendly
                    ? 'ATS Compatibility & Structure'
                    : 'Layout & ATS Export Guidance'}
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {previewTpl.atsNotes.map((note) => (
                    <div key={note} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <CheckCircle2 size={14} style={{ color: 'var(--status-pass)', flexShrink: 0 }} />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Actions: Apply to Existing Resume (preserving data) OR Create Blank */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                {resumes.length > 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <label htmlFor="tpl-apply-select" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Apply to:
                    </label>
                    <select
                      id="tpl-apply-select"
                      className="rr-select"
                      style={{ width: 'auto', minWidth: 200 }}
                      value={selectedResumeForApply?.id || ''}
                      onChange={(e) => setTargetResumeId(e.target.value)}
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Starts a clean blank resume in the Editor
                  </span>
                )}

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="rr-btn rr-btn-secondary"
                    onClick={() => handleCreateBlankWithTemplate(previewTpl)}
                    disabled={busyId === previewTpl.id}
                  >
                    <Plus size={15} /> Create Blank Resume
                  </button>

                  {selectedResumeForApply && (
                    <button
                      type="button"
                      className="rr-btn rr-btn-primary"
                      onClick={() => handleApplyToExisting(previewTpl, selectedResumeForApply.id)}
                      disabled={busyId === previewTpl.id}
                    >
                      <FilePenLine size={15} /> Apply to Selected Resume
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
