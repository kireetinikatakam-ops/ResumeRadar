import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import {
  createEmptyResumeDraft,
  createInitialResumeDraft,
  SECTION_TITLES,
} from '../data/defaultResumeDraft';
import { getTemplateByKey } from '../data/templates';
import {
  EDITOR_TEMPLATES,
  exportResumeAsDocx,
  exportResumeAsPdf,
} from '../services/exportService';
import { formatBytes } from '../services/analysisService';
import { ResumeLivePreview } from '../components/editor/ResumeLivePreview';
import { TemplateThumbnail } from '../components/templates/TemplateThumbnail';
import { ImprovementSuggestionsPanel } from '../components/editor/ImprovementSuggestionsPanel';
import './WorkspacePages.css';
import './ResumeEditor.css';

export function ResumeEditorPage() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    resumes,
    analyses,
    profile,
    workspaceLoading,
    createBlankResume,
    saveResumeContent,
  } = useAppState();

  const [selectedResumeId, setSelectedResumeId] = useState(
    () => resumeId || resumes[0]?.id || ''
  );

  const selectedResume = useMemo(
    () => resumes.find((r) => r.id === selectedResumeId) || resumes[0] || null,
    [resumes, selectedResumeId]
  );

  // Strictly match analysis report belonging ONLY to the selected resume
  const linkedAnalysis = useMemo(() => {
    if (!selectedResume) return null;
    if (selectedResume.latestAnalysisId) {
      const exact = analyses.find((a) => a.id === selectedResume.latestAnalysisId);
      if (exact) return exact;
    }
    return analyses.find((a) => a.resumeId === selectedResume.id) || null;
  }, [analyses, selectedResume]);

  const [templateKey, setTemplateKey] = useState(
    () => selectedResume?.templateKey || 'classic-professional'
  );
  const [atsSafeExport, setAtsSafeExport] = useState(false);
  const [hasCustomOrder, setHasCustomOrder] = useState(false);
  const activeTemplateMeta = useMemo(() => getTemplateByKey(templateKey), [templateKey]);

  const [draft, setDraft] = useState(() =>
    selectedResume
      ? createInitialResumeDraft({
          resume: selectedResume,
          analysisReport: linkedAnalysis,
          profile,
        })
      : createEmptyResumeDraft(profile)
  );

  // Create Blank Resume form state (empty state & "+ New Resume" modal)
  const [newResumeModalOpen, setNewResumeModalOpen] = useState(false);
  const [newResumeTitle, setNewResumeTitle] = useState('');
  const [newResumeRole, setNewResumeRole] = useState('');
  const [newResumeTemplate, setNewResumeTemplate] = useState('classic-professional');
  const [creatingResume, setCreatingResume] = useState(false);
  const [createError, setCreateError] = useState('');

  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' | 'suggestions'
  const [mobilePane, setMobilePane] = useState('edit'); // 'edit' | 'preview'
  const [newSkillInput, setNewSkillInput] = useState('');
  const [newAchievementInput, setNewAchievementInput] = useState('');

  // Export states
  const [exportingFormat, setExportingFormat] = useState(null); // 'pdf' | 'docx' | null
  const [exportNotice, setExportNotice] = useState(null); // { type: 'pass' | 'risk', message }

  const isHydratingRef = useRef(true);
  const isDirtyRef = useRef(false);
  const autosaveTimerRef = useRef(null);
  const latestStateRef = useRef({ resumeId: selectedResume?.id || null, draft, templateKey });

  latestStateRef.current = {
    resumeId: selectedResume?.id || null,
    draft,
    templateKey,
  };

  const persistNow = async (targetResumeId, targetDraft, targetTemplateKey) => {
    // Strictly persist ONLY to a real resume record (never unscoped localStorage)
    if (!targetResumeId) {
      isDirtyRef.current = false;
      return;
    }
    await saveResumeContent(targetResumeId, targetDraft, targetTemplateKey);
    isDirtyRef.current = false;
  };

  // Sync when route param changes, user switches, or active resume is deleted
  useEffect(() => {
    if (resumeId && resumes.some((r) => r.id === resumeId)) {
      setSelectedResumeId(resumeId);
    } else if (resumes.length > 0 && !resumes.some((r) => r.id === selectedResumeId)) {
      setSelectedResumeId(resumes[0].id);
    } else if (resumes.length === 0) {
      setSelectedResumeId('');
    }
  }, [resumeId, resumes, selectedResumeId]);

  // Reload draft when switching active resume or authenticated user (flushing any dirty edits first!)
  useEffect(() => {
    if (
      isDirtyRef.current &&
      latestStateRef.current.resumeId &&
      latestStateRef.current.resumeId !== selectedResume?.id &&
      resumes.some((r) => r.id === latestStateRef.current.resumeId)
    ) {
      persistNow(
        latestStateRef.current.resumeId,
        latestStateRef.current.draft,
        latestStateRef.current.templateKey
      ).catch(() => {});
    }

    isHydratingRef.current = true;
    isDirtyRef.current = false;
    setHasCustomOrder(false);
    const nextDraft = selectedResume
      ? createInitialResumeDraft({
          resume: selectedResume,
          analysisReport: linkedAnalysis,
          profile,
        })
      : createEmptyResumeDraft(profile);
    setDraft(nextDraft);
    setTemplateKey(selectedResume?.templateKey || 'classic-professional');
    setSaveState('saved');
    const timer = setTimeout(() => {
      isHydratingRef.current = false;
    }, 60);
    return () => clearTimeout(timer);
  }, [selectedResume?.id, user?.id, workspaceLoading]);

  // Debounced autosave (650ms) with clear saving/saved indicators
  useEffect(() => {
    if (isHydratingRef.current || !selectedResume?.id) return;
    isDirtyRef.current = true;
    setSaveState('saving');

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      try {
        await persistNow(selectedResume.id, draft, templateKey);
        setSaveState('saved');
        setLastSavedAt(new Date());
      } catch {
        setSaveState('error');
      }
    }, 650);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [draft, templateKey]);

  // Flush unsaved edits on unmount or browser reload/close so fast edits are NEVER dropped
  useEffect(() => {
    const flushOnUnload = () => {
      if (!isDirtyRef.current) return;
      const { resumeId: rid, draft: d, templateKey: tk } = latestStateRef.current;
      if (rid) {
        persistNow(rid, d, tk).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', flushOnUnload);
    return () => {
      window.removeEventListener('beforeunload', flushOnUnload);
      flushOnUnload();
    };
  }, []);

  const handleManualSave = async () => {
    if (!selectedResume?.id) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setSaveState('saving');
    try {
      await persistNow(selectedResume.id, draft, templateKey);
      setSaveState('saved');
      setLastSavedAt(new Date());
    } catch {
      setSaveState('error');
    }
  };

  const handleCreateBlankResume = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreatingResume(true);
    try {
      const created = await createBlankResume({
        title: newResumeTitle.trim() || 'Untitled Resume',
        targetRole: newResumeRole.trim(),
        templateKey: newResumeTemplate,
      });
      setNewResumeTitle('');
      setNewResumeRole('');
      setNewResumeModalOpen(false);
      setSelectedResumeId(created.id);
      navigate(`/editor/${created.id}`, { replace: true });
    } catch (err) {
      setCreateError(err?.message || 'Unable to create resume. Please try again.');
    } finally {
      setCreatingResume(false);
    }
  };

  // Contact updater
  const updateContact = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      contact: { ...prev.contact, [field]: value },
    }));
  };

  // Section Reordering
  const moveSection = (secKey, direction) => {
    setHasCustomOrder(true);
    setDraft((prev) => {
      const order = [...prev.sectionOrder];
      const idx = order.indexOf(secKey);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= order.length) return prev;
      [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
      return { ...prev, sectionOrder: order };
    });
  };

  // Template switch preserves 100% of user's existing resume data (never inserts sample text)
  const handleSelectTemplate = (tpl) => {
    setTemplateKey(tpl.key);
    if (!tpl.supportsAtsSafeToggle) {
      setAtsSafeExport(false);
    }
    if (!hasCustomOrder) {
      setDraft((prev) => ({
        ...prev,
        sectionOrder: [...tpl.defaultOrder],
      }));
    }
  };

  // Experience CRUD
  const addExperience = () => {
    setDraft((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: `exp-${Date.now()}`,
          role: '',
          company: '',
          location: '',
          dates: '',
          bullets: [''],
        },
      ],
    }));
  };

  const updateExperience = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    }));
  };

  const deleteExperience = (id) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.filter((e) => e.id !== id),
    }));
  };

  const updateExpBullet = (expId, bulletIdx, value) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((e) => {
        if (e.id !== expId) return e;
        const nextBullets = [...(e.bullets || [])];
        nextBullets[bulletIdx] = value;
        return { ...e, bullets: nextBullets };
      }),
    }));
  };

  const addExpBullet = (expId) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((e) =>
        e.id === expId ? { ...e, bullets: [...(e.bullets || []), ''] } : e
      ),
    }));
  };

  const removeExpBullet = (expId, bulletIdx) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((e) =>
        e.id === expId
          ? { ...e, bullets: (e.bullets || []).filter((_, i) => i !== bulletIdx) }
          : e
      ),
    }));
  };

  // Education CRUD
  const addEducation = () => {
    setDraft((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { id: `edu-${Date.now()}`, degree: '', institution: '', dates: '', details: '' },
      ],
    }));
  };

  const updateEducation = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    }));
  };

  const deleteEducation = (id) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.filter((e) => e.id !== id),
    }));
  };

  // Skills CRUD
  const handleAddSkill = (e) => {
    e.preventDefault();
    const cleaned = newSkillInput.trim();
    if (!cleaned) return;
    if (!draft.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setDraft((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  // Projects CRUD
  const addProject = () => {
    setDraft((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        { id: `proj-${Date.now()}`, name: '', tech: '', link: '', description: '' },
      ],
    }));
  };

  const updateProject = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    }));
  };

  const deleteProject = (id) => {
    setDraft((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  // Certifications CRUD
  const addCertification = () => {
    setDraft((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        { id: `cert-${Date.now()}`, name: '', issuer: '', date: '' },
      ],
    }));
  };

  const updateCertification = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      certifications: prev.certifications.map((c) =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    }));
  };

  const deleteCertification = (id) => {
    setDraft((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((c) => c.id !== id),
    }));
  };

  // Achievements CRUD
  const handleAddAchievement = (e) => {
    e.preventDefault();
    const cleaned = newAchievementInput.trim();
    if (!cleaned) return;
    setDraft((prev) => ({ ...prev, achievements: [...prev.achievements, cleaned] }));
    setNewAchievementInput('');
  };

  const handleUpdateAchievement = (idx, value) => {
    setDraft((prev) => ({
      ...prev,
      achievements: prev.achievements.map((a, i) => (i === idx ? value : a)),
    }));
  };

  const handleDeleteAchievement = (idx) => {
    setDraft((prev) => ({
      ...prev,
      achievements: prev.achievements.filter((_, i) => i !== idx),
    }));
  };

  // Apply Analysis Suggestion (strictly user-approved, replaces matching bullet in-place)
  const handleAcceptSuggestion = ({ target, matchedExpIdx = 0, matchedBulletIdx = -1, text }) => {
    if (target === 'summary') {
      setDraft((prev) => ({ ...prev, summary: text }));
      return;
    }

    setDraft((prev) => {
      if (prev.experience.length === 0) {
        return {
          ...prev,
          experience: [
            {
              id: `exp-applied-${Date.now()}`,
              role: profile?.targetRole || 'Experience Entry',
              company: 'Organization',
              location: '',
              dates: '',
              bullets: [text],
            },
          ],
        };
      }
      const nextExp = [...prev.experience];
      const targetIdx = matchedExpIdx >= 0 && matchedExpIdx < nextExp.length ? matchedExpIdx : 0;
      const entry = { ...nextExp[targetIdx] };
      const nextBullets = [...(entry.bullets || [])];
      if (matchedBulletIdx >= 0 && matchedBulletIdx < nextBullets.length) {
        nextBullets[matchedBulletIdx] = text;
      } else {
        nextBullets.push(text);
      }
      entry.bullets = nextBullets;
      nextExp[targetIdx] = entry;
      return { ...prev, experience: nextExp };
    });
  };

  const handleUndoSuggestion = (previousSnapshot) => {
    if (previousSnapshot && typeof previousSnapshot === 'object') {
      setDraft(previousSnapshot);
    }
  };

  // Real PDF & DOCX Exports (matching selected template + optional ATS-Safe single-column mode)
  const handleExport = async (format, forceAtsSafe = null) => {
    setExportNotice(null);
    setExportingFormat(format);
    const useAtsSafe =
      forceAtsSafe !== null
        ? Boolean(forceAtsSafe)
        : Boolean(activeTemplateMeta.supportsAtsSafeToggle && atsSafeExport);
    try {
      const baseName =
        selectedResume?.title || draft.contact?.fullName || 'ResumeRadar_Resume';
      const fn = format === 'pdf' ? exportResumeAsPdf : exportResumeAsDocx;
      const result = await fn({
        fileName: baseName,
        templateKey,
        atsSafe: useAtsSafe,
        resume: draft,
      });
      setExportNotice({
        type: 'pass',
        message: `Exported ${result.fileName} (${formatBytes(result.sizeBytes)})${
          useAtsSafe ? ' — ATS-Safe Single-Column' : ''
        }`,
      });
    } catch (err) {
      setExportNotice({
        type: 'risk',
        message: err?.message || `Failed to export ${format.toUpperCase()}.`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const renderSectionEditor = (secKey, idx, total) => {
    const reorderButtons = (
      <div className="rr-ed-sec-controls">
        <button
          type="button"
          className="rr-icon-mini-btn"
          onClick={() => moveSection(secKey, -1)}
          disabled={idx === 0}
          aria-label={`Move ${SECTION_TITLES[secKey]} up`}
          title="Move section up"
        >
          <ArrowUp size={13} />
        </button>
        <button
          type="button"
          className="rr-icon-mini-btn"
          onClick={() => moveSection(secKey, 1)}
          disabled={idx === total - 1}
          aria-label={`Move ${SECTION_TITLES[secKey]} down`}
          title="Move section down"
        >
          <ArrowDown size={13} />
        </button>
      </div>
    );

    if (secKey === 'summary') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Professional Summary</h2>
            {reorderButtons}
          </div>
          <textarea
            className="rr-textarea"
            rows={4}
            placeholder="Write a crisp 2–3 sentence summary anchored in your real scope and outcomes…"
            value={draft.summary}
            onChange={(e) => setDraft((prev) => ({ ...prev, summary: e.target.value }))}
            aria-label="Professional Summary"
          />
        </section>
      );
    }

    if (secKey === 'experience') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Work Experience</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="rr-btn rr-btn-secondary rr-btn-sm"
                onClick={addExperience}
              >
                <Plus size={14} /> Add Role
              </button>
              {reorderButtons}
            </div>
          </div>

          {draft.experience.length === 0 && (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              No experience entries yet. Click &ldquo;Add Role&rdquo; to add work history or internships.
            </p>
          )}

          {draft.experience.map((exp, eIdx) => (
            <div key={exp.id} className="rr-ed-entry-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.85rem' }}>
                  Role #{eIdx + 1} {exp.company ? `— ${exp.company}` : ''}
                </strong>
                <button
                  type="button"
                  className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                  onClick={() => deleteExperience(exp.id)}
                  aria-label={`Delete experience ${exp.role || eIdx + 1}`}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>

              <div className="rr-ed-grid-2">
                <input
                  className="rr-input"
                  placeholder="Role Title (e.g., Senior Frontend Engineer)"
                  value={exp.role}
                  onChange={(e) => updateExperience(exp.id, 'role', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Company / Organization"
                  value={exp.company}
                  onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Location (e.g., San Francisco, CA)"
                  value={exp.location}
                  onChange={(e) => updateExperience(exp.id, 'location', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Dates (e.g., Mar 2022 – Present)"
                  value={exp.dates}
                  onChange={(e) => updateExperience(exp.id, 'dates', e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                <span className="rr-label" style={{ fontSize: '0.78rem' }}>
                  Accomplishment Bullets
                </span>
                {(exp.bullets || []).map((b, bIdx) => (
                  <div key={bIdx} className="rr-ed-bullet-row">
                    <input
                      className="rr-input"
                      placeholder="Action verb + what you built + measurable outcome…"
                      value={b}
                      onChange={(e) => updateExpBullet(exp.id, bIdx, e.target.value)}
                    />
                    <button
                      type="button"
                      className="rr-icon-mini-btn"
                      onClick={() => removeExpBullet(exp.id, bIdx)}
                      aria-label="Remove bullet"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
                <div>
                  <button
                    type="button"
                    className="rr-btn rr-btn-ghost rr-btn-sm"
                    onClick={() => addExpBullet(exp.id)}
                  >
                    <Plus size={13} /> Add Bullet
                  </button>
                </div>
              </div>
            </div>
          ))}
        </section>
      );
    }

    if (secKey === 'education') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Education</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="rr-btn rr-btn-secondary rr-btn-sm"
                onClick={addEducation}
              >
                <Plus size={14} /> Add Education
              </button>
              {reorderButtons}
            </div>
          </div>

          {draft.education.map((edu, i) => (
            <div key={edu.id} className="rr-ed-entry-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.84rem' }}>Education #{i + 1}</strong>
                <button
                  type="button"
                  className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                  onClick={() => deleteEducation(edu.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div className="rr-ed-grid-2">
                <input
                  className="rr-input"
                  placeholder="Degree (e.g., B.S. Computer Science)"
                  value={edu.degree}
                  onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Institution / University"
                  value={edu.institution}
                  onChange={(e) => updateEducation(edu.id, 'institution', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Dates (e.g., 2019 – 2023)"
                  value={edu.dates}
                  onChange={(e) => updateEducation(edu.id, 'dates', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="GPA / Honors / Relevant Coursework (optional)"
                  value={edu.details}
                  onChange={(e) => updateEducation(edu.id, 'details', e.target.value)}
                />
              </div>
            </div>
          ))}
        </section>
      );
    }

    if (secKey === 'skills') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Technical Skills ({draft.skills.length})</h2>
            {reorderButtons}
          </div>

          <form onSubmit={handleAddSkill} style={{ display: 'flex', gap: 8 }}>
            <input
              className="rr-input"
              placeholder="Add a skill (e.g., React, Python, PostgreSQL, AWS)…"
              value={newSkillInput}
              onChange={(e) => setNewSkillInput(e.target.value)}
              aria-label="Add resume skill"
            />
            <button type="submit" className="rr-btn rr-btn-secondary rr-btn-sm">
              <Plus size={14} /> Add
            </button>
          </form>

          <div className="rr-pill-group">
            {draft.skills.map((skill) => (
              <span key={skill} className="rr-skill-pill rr-skill-pill-editable">
                <span>{skill}</span>
                <button
                  type="button"
                  className="rr-skill-remove-btn"
                  onClick={() => handleRemoveSkill(skill)}
                  aria-label={`Remove ${skill}`}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (secKey === 'projects') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Projects</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="rr-btn rr-btn-secondary rr-btn-sm"
                onClick={addProject}
              >
                <Plus size={14} /> Add Project
              </button>
              {reorderButtons}
            </div>
          </div>

          {draft.projects.map((proj, i) => (
            <div key={proj.id} className="rr-ed-entry-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.84rem' }}>Project #{i + 1}</strong>
                <button
                  type="button"
                  className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                  onClick={() => deleteProject(proj.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div className="rr-ed-grid-2">
                <input
                  className="rr-input"
                  placeholder="Project Name"
                  value={proj.name}
                  onChange={(e) => updateProject(proj.id, 'name', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Technologies Used (e.g., React, FastAPI)"
                  value={proj.tech}
                  onChange={(e) => updateProject(proj.id, 'tech', e.target.value)}
                />
              </div>
              <input
                className="rr-input"
                placeholder="Project URL / GitHub Link (optional)"
                value={proj.link}
                onChange={(e) => updateProject(proj.id, 'link', e.target.value)}
              />
              <textarea
                className="rr-textarea"
                style={{ minHeight: '76px' }}
                placeholder="Describe what you built and its measurable result…"
                value={proj.description}
                onChange={(e) => updateProject(proj.id, 'description', e.target.value)}
              />
            </div>
          ))}
        </section>
      );
    }

    if (secKey === 'certifications') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Certifications</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="rr-btn rr-btn-secondary rr-btn-sm"
                onClick={addCertification}
              >
                <Plus size={14} /> Add Certification
              </button>
              {reorderButtons}
            </div>
          </div>

          {draft.certifications.map((cert) => (
            <div key={cert.id} className="rr-ed-entry-box">
              <div className="rr-ed-grid-2">
                <input
                  className="rr-input"
                  placeholder="Certification Name"
                  value={cert.name}
                  onChange={(e) => updateCertification(cert.id, 'name', e.target.value)}
                />
                <input
                  className="rr-input"
                  placeholder="Issuing Organization"
                  value={cert.issuer}
                  onChange={(e) => updateCertification(cert.id, 'issuer', e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  className="rr-input"
                  placeholder="Year / Date (e.g., 2025)"
                  value={cert.date}
                  onChange={(e) => updateCertification(cert.id, 'date', e.target.value)}
                />
                <button
                  type="button"
                  className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                  onClick={() => deleteCertification(cert.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </section>
      );
    }

    if (secKey === 'achievements') {
      return (
        <section key={secKey} className="rr-card rr-ed-sec-card">
          <div className="rr-ed-sec-head">
            <h2 className="rr-panel-title">Achievements &amp; Honors</h2>
            {reorderButtons}
          </div>

          <form onSubmit={handleAddAchievement} style={{ display: 'flex', gap: 8 }}>
            <input
              className="rr-input"
              placeholder="Add an award, speaking talk, or verified achievement…"
              value={newAchievementInput}
              onChange={(e) => setNewAchievementInput(e.target.value)}
              aria-label="Add achievement"
            />
            <button type="submit" className="rr-btn rr-btn-secondary rr-btn-sm">
              <Plus size={14} /> Add
            </button>
          </form>

          {draft.achievements.map((ach, idx) => (
            <div key={idx} className="rr-ed-bullet-row">
              <input
                className="rr-input"
                value={ach}
                onChange={(e) => handleUpdateAchievement(idx, e.target.value)}
              />
              <button
                type="button"
                className="rr-icon-mini-btn"
                onClick={() => handleDeleteAchievement(idx)}
                aria-label="Delete achievement"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </section>
      );
    }

    return null;
  };

  if (workspaceLoading) {
    return (
      <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <Loader2
          size={24}
          style={{
            color: 'var(--accent-primary)',
            margin: '0 auto 12px',
            animation: 'rr-radar-sweep 1s linear infinite',
          }}
        />
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Loading your private resume workspace…
        </p>
      </div>
    );
  }

  if (!selectedResume) {
    return (
      <div className="rr-animate-in">
        <div className="rr-page-header" style={{ marginBottom: 18 }}>
          <div>
            <span className="rr-eyebrow">Editorial Workbench</span>
            <h1 className="rr-page-title">Resume Editor &amp; Live Export</h1>
            <p className="rr-page-subtitle">
              Create a blank ATS-friendly resume from scratch or upload an existing PDF/DOCX
              to start editing. Your account starts completely empty — no sample resume is
              ever auto-generated.
            </p>
          </div>
        </div>

        <div className="rr-card rr-panel" style={{ maxWidth: 640, margin: '0 auto', padding: '32px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div className="rr-file-icon">
              <FilePlus2 size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.2rem' }}>Create Your First Resume</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Starts completely blank so you enter only your own real details.
              </p>
            </div>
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
                fontSize: '0.83rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertCircle size={15} />
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreateBlankResume} style={{ display: 'grid', gap: 14, marginTop: 18 }}>
            <div className="rr-field">
              <label className="rr-label" htmlFor="first-resume-title">
                Resume Title
              </label>
              <input
                id="first-resume-title"
                className="rr-input"
                placeholder="e.g., Software Engineer Resume"
                value={newResumeTitle}
                onChange={(e) => setNewResumeTitle(e.target.value)}
                required
              />
            </div>

            <div className="rr-field">
              <label className="rr-label" htmlFor="first-resume-role">
                <span>Target Role</span>
                <span className="rr-hint">Optional</span>
              </label>
              <input
                id="first-resume-role"
                className="rr-input"
                placeholder="e.g., Backend Engineer, Product Analyst"
                value={newResumeRole}
                onChange={(e) => setNewResumeRole(e.target.value)}
              />
            </div>

            <div className="rr-field">
              <label className="rr-label" htmlFor="first-resume-template">
                ATS-Friendly Layout Template
              </label>
              <select
                id="first-resume-template"
                className="rr-select"
                value={newResumeTemplate}
                onChange={(e) => setNewResumeTemplate(e.target.value)}
              >
                {EDITOR_TEMPLATES.map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    {tpl.name} — {tpl.tagline}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="submit"
                className="rr-btn rr-btn-primary"
                disabled={creatingResume}
              >
                {creatingResume ? (
                  <>
                    <Loader2 size={15} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
                    Creating…
                  </>
                ) : (
                  <>
                    <Plus size={15} /> Create Blank Resume
                  </>
                )}
              </button>
              <Link to="/analyzer" className="rr-btn rr-btn-secondary">
                <FileUp size={15} /> Upload Existing PDF / DOCX
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header" style={{ marginBottom: 18 }}>
        <div>
          <span className="rr-eyebrow">Editorial Workbench</span>
          <h1 className="rr-page-title">Resume Editor &amp; Live Export</h1>
          <p className="rr-page-subtitle">
            Edit sections, reorder layout, apply verified analysis suggestions, switch
            between 4 ATS-friendly templates, and export selectable PDF or DOCX files.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="rr-btn rr-btn-secondary"
            onClick={() => handleExport('docx')}
            disabled={Boolean(exportingFormat)}
          >
            {exportingFormat === 'docx' ? (
              <Loader2 size={15} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
            ) : (
              <Download size={15} />
            )}
            Export ATS DOCX
          </button>

          {activeTemplateMeta.supportsAtsSafeToggle && !atsSafeExport && (
            <button
              type="button"
              className="rr-btn rr-btn-secondary"
              onClick={() => handleExport('pdf', true)}
              disabled={Boolean(exportingFormat)}
              title="Export a single-column ATS-safe PDF version of Modern Minimal"
            >
              <ShieldCheck size={15} />
              ATS-Safe PDF
            </button>
          )}

          <button
            type="button"
            className="rr-btn rr-btn-primary"
            onClick={() => handleExport('pdf')}
            disabled={Boolean(exportingFormat)}
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 size={15} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
            ) : (
              <Download size={15} />
            )}
            {activeTemplateMeta.supportsAtsSafeToggle && atsSafeExport
              ? 'Export ATS-Safe PDF'
              : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Document Selector + Autosave Indicator Bar */}
      <div className="rr-card rr-editor-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <FileText size={17} style={{ color: 'var(--accent-primary)' }} />
          {resumes.length > 0 && (
            <select
              className="rr-select"
              style={{ width: 'auto', minWidth: '240px' }}
              value={selectedResume?.id || ''}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              aria-label="Select resume to edit"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className="rr-btn rr-btn-secondary rr-btn-sm"
            onClick={() => {
              setCreateError('');
              setNewResumeTitle('');
              setNewResumeRole('');
              setNewResumeModalOpen(true);
            }}
          >
            <Plus size={14} /> New Resume
          </button>

          <div className="rr-filter-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'editor'}
              className={`rr-filter-tab ${activeTab === 'editor' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('editor');
                setMobilePane('edit');
              }}
            >
              Structured Editor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'suggestions'}
              className={`rr-filter-tab ${activeTab === 'suggestions' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('suggestions');
                setMobilePane('edit');
              }}
            >
              <Sparkles size={12} style={{ display: 'inline', marginRight: 5 }} />
              Apply Suggestions ({linkedAnalysis?.recommendations?.length || 0})
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`rr-editor-autosave ${saveState}`}>
            {saveState === 'saving' ? (
              <>
                <Loader2 size={14} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
                <span>Saving changes…</span>
              </>
            ) : saveState === 'error' ? (
              <>
                <AlertCircle size={14} style={{ color: 'var(--status-risk)' }} />
                <span style={{ color: 'var(--status-risk)' }}>Save failed</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>
                  {lastSavedAt
                    ? `Saved ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                    : 'All changes saved'}
                </span>
              </>
            )}
          </span>

          <button
            type="button"
            className="rr-btn rr-btn-secondary rr-btn-sm"
            onClick={handleManualSave}
          >
            <Save size={14} /> Save
          </button>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          style={{
            marginBottom: '18px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background:
              exportNotice.type === 'pass'
                ? 'var(--status-pass-bg)'
                : 'var(--status-risk-bg)',
            border: `1px solid ${
              exportNotice.type === 'pass'
                ? 'var(--status-pass-border)'
                : 'var(--status-risk-border)'
            }`,
            color:
              exportNotice.type === 'pass'
                ? 'var(--status-pass)'
                : 'var(--status-risk)',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {exportNotice.type === 'pass' ? <Check size={16} /> : <AlertCircle size={16} />}
            {exportNotice.message}
          </span>
          <button
            type="button"
            className="rr-btn rr-btn-ghost rr-btn-sm"
            onClick={() => setExportNotice(null)}
            aria-label="Dismiss export notice"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Mobile Edit / Preview Switcher */}
      <div className="rr-editor-mobile-tabs">
        <button
          type="button"
          className={`rr-btn rr-btn-sm ${mobilePane === 'edit' ? 'rr-btn-primary' : 'rr-btn-secondary'}`}
          onClick={() => setMobilePane('edit')}
        >
          Editor &amp; Suggestions
        </button>
        <button
          type="button"
          className={`rr-btn rr-btn-sm ${mobilePane === 'preview' ? 'rr-btn-primary' : 'rr-btn-secondary'}`}
          onClick={() => setMobilePane('preview')}
        >
          Live Preview ({EDITOR_TEMPLATES.find((t) => t.key === templateKey)?.name})
        </button>
      </div>

      {/* Main Split-Pane Editor + Sticky Live Preview */}
      <div className="rr-editor-layout">
        {/* Left Pane: Structured Sections OR Improvement Workflow */}
        <div className={`rr-editor-left ${mobilePane === 'preview' ? 'rr-editor-pane-hidden' : ''}`}>
          {activeTab === 'suggestions' ? (
            <ImprovementSuggestionsPanel
              analysisReport={linkedAnalysis}
              draft={draft}
              onAcceptSuggestion={handleAcceptSuggestion}
              onUndoSuggestion={handleUndoSuggestion}
              onUseSingleColumnTemplate={() => setTemplateKey('classic-professional')}
            />
          ) : (
            <>
              {/* Contact Information (Pinned Top) */}
              <section className="rr-card rr-ed-sec-card">
                <div className="rr-ed-sec-head">
                  <h2 className="rr-panel-title">Contact Information</h2>
                  <span className="rr-badge rr-badge-neutral">Body Header</span>
                </div>
                <div className="rr-ed-grid-2">
                  <input
                    className="rr-input"
                    placeholder="Full Name"
                    value={draft.contact.fullName}
                    onChange={(e) => updateContact('fullName', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="Professional Title / Headline"
                    value={draft.contact.headline}
                    onChange={(e) => updateContact('headline', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="Email Address"
                    value={draft.contact.email}
                    onChange={(e) => updateContact('email', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="Phone Number"
                    value={draft.contact.phone}
                    onChange={(e) => updateContact('phone', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="Location (City, State)"
                    value={draft.contact.location}
                    onChange={(e) => updateContact('location', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="LinkedIn URL"
                    value={draft.contact.linkedin}
                    onChange={(e) => updateContact('linkedin', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="GitHub URL"
                    value={draft.contact.github}
                    onChange={(e) => updateContact('github', e.target.value)}
                  />
                  <input
                    className="rr-input"
                    placeholder="Portfolio / Website"
                    value={draft.contact.portfolio}
                    onChange={(e) => updateContact('portfolio', e.target.value)}
                  />
                </div>
              </section>

              {/* Reorderable Sections */}
              {draft.sectionOrder.map((secKey, idx) =>
                renderSectionEditor(secKey, idx, draft.sectionOrder.length)
              )}
            </>
          )}
        </div>

        {/* Right Pane: 4-Template Thumbnail Switcher + Live Preview */}
        <aside className={`rr-editor-right ${mobilePane === 'edit' ? 'rr-editor-pane-hidden' : ''}`}>
          <div className="rr-card rr-panel" style={{ padding: '18px 20px', display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h2 className="rr-panel-title">Live Resume Preview</h2>
                <p className="rr-panel-sub">
                  Switch between 4 distinct layouts — preserves all your data &amp; autosaves
                </p>
              </div>
              {activeTemplateMeta.atsFriendly || atsSafeExport ? (
                <span className="rr-badge rr-badge-pass">
                  <ShieldCheck size={11} /> ATS-Safe Single-Column
                </span>
              ) : (
                <span className="rr-badge rr-badge-warn">
                  <AlertTriangle size={11} /> Sidebar Layout
                </span>
              )}
            </div>

            <div className="rr-tpl-switcher-grid" role="radiogroup" aria-label="Select resume template">
              {EDITOR_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  role="radio"
                  aria-checked={templateKey === tpl.key}
                  className={`rr-tpl-switch-btn ${templateKey === tpl.key ? 'active' : ''}`}
                  data-template-option={tpl.key}
                  onClick={() => handleSelectTemplate(tpl)}
                >
                  <TemplateThumbnail templateKey={tpl.key} size="sm" />
                  <div className="rr-tpl-switch-meta">
                    <span className="rr-tpl-switch-name">{tpl.name}</span>
                    <span className={`rr-tpl-switch-ats ${tpl.atsFriendly ? 'pass' : 'warn'}`}>
                      {tpl.atsFriendly ? 'ATS-Safe' : 'Sidebar'}
                    </span>
                  </div>
                  <span className="rr-tpl-switch-tag">{tpl.layout}</span>
                </button>
              ))}
            </div>

            {activeTemplateMeta.supportsAtsSafeToggle && (
              <div className="rr-ats-mode-bar" role="status">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flex: '1 1 200px' }}>
                  <AlertTriangle size={14} style={{ color: 'var(--status-warn)', flexShrink: 0 }} />
                  <span>
                    <strong>Sidebar layout notice:</strong> Use single-column export for strict
                    legacy ATS portals.
                  </span>
                </div>
                <div className="rr-filter-tabs" role="tablist" aria-label="Modern Minimal export mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!atsSafeExport}
                    className={`rr-filter-tab ${!atsSafeExport ? 'active' : ''}`}
                    onClick={() => setAtsSafeExport(false)}
                  >
                    Sidebar Visual
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={atsSafeExport}
                    className={`rr-filter-tab ${atsSafeExport ? 'active' : ''}`}
                    onClick={() => setAtsSafeExport(true)}
                  >
                    ATS Single-Column
                  </button>
                </div>
              </div>
            )}

            <div className="rr-paper-frame">
              <ResumeLivePreview
                draft={draft}
                templateKey={templateKey}
                atsSafePreview={Boolean(activeTemplateMeta.supportsAtsSafeToggle && atsSafeExport)}
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Create New Blank Resume Modal */}
      {newResumeModalOpen &&
        createPortal(
          <div
            className="rr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => !creatingResume && setNewResumeModalOpen(false)}
          >
            <div className="rr-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: '1.2rem' }}>Create Blank Resume</h2>
                <button
                  type="button"
                  className="rr-btn rr-btn-ghost rr-btn-sm"
                  onClick={() => setNewResumeModalOpen(false)}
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
                  }}
                >
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateBlankResume} style={{ display: 'grid', gap: 14 }}>
                <div className="rr-field">
                  <label className="rr-label" htmlFor="modal-resume-title">
                    Resume Title
                  </label>
                  <input
                    id="modal-resume-title"
                    className="rr-input"
                    placeholder="e.g., Product Manager Resume"
                    value={newResumeTitle}
                    onChange={(e) => setNewResumeTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="rr-field">
                  <label className="rr-label" htmlFor="modal-resume-role">
                    Target Role (Optional)
                  </label>
                  <input
                    id="modal-resume-role"
                    className="rr-input"
                    placeholder="e.g., Senior Product Manager"
                    value={newResumeRole}
                    onChange={(e) => setNewResumeRole(e.target.value)}
                  />
                </div>

                <div className="rr-field">
                  <label className="rr-label" htmlFor="modal-resume-template">
                    Layout Template
                  </label>
                  <select
                    id="modal-resume-template"
                    className="rr-select"
                    value={newResumeTemplate}
                    onChange={(e) => setNewResumeTemplate(e.target.value)}
                  >
                    {EDITOR_TEMPLATES.map((tpl) => (
                      <option key={tpl.key} value={tpl.key}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                  <button
                    type="button"
                    className="rr-btn rr-btn-secondary"
                    onClick={() => setNewResumeModalOpen(false)}
                    disabled={creatingResume}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="rr-btn rr-btn-primary" disabled={creatingResume}>
                    {creatingResume ? 'Creating…' : 'Create Blank Resume'}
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
