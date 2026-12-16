import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  FileCheck2,
  FileCode2,
  FilePenLine,
  FileUp,
  Info,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { MethodologyModal } from '../components/common/MethodologyModal';
import {
  formatBytes,
  rematchJobDescription,
  SKILL_CATEGORIES,
} from '../services/analysisService';
import './WorkspacePages.css';

function normalizeSkillCategories(skillsIdentified) {
  if (skillsIdentified?.categories) {
    const out = {};
    for (const cat of SKILL_CATEGORIES) {
      out[cat] = Array.isArray(skillsIdentified.categories[cat])
        ? skillsIdentified.categories[cat]
        : [];
    }
    return out;
  }
  // Backwards compatibility for preloaded sample reports
  return {
    'Programming Languages': [],
    'Frameworks and Libraries': skillsIdentified?.technical || [],
    Databases: [],
    'Developer Tools': skillsIdentified?.domain || [],
    'Cloud and Platforms': [],
    'Soft Skills': skillsIdentified?.leadership || [],
  };
}

export function AnalysisResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    analyses,
    activeAnalysisId,
    setActiveAnalysisId,
    completedRecs,
    toggleCompletedRec,
    updateAnalysisReport,
    deleteAnalysisReport,
  } = useAppState();

  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [expandedSections, setExpandedSections] = useState({});
  const [qualityTab, setQualityTab] = useState('parsing');
  const [jdFilter, setJdFilter] = useState('All');
  const [copiedId, setCopiedId] = useState(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [showRawText, setShowRawText] = useState(false);

  // Interactive Skill Correction State
  const [editingSkills, setEditingSkills] = useState(false);
  const [newSkillText, setNewSkillText] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState(SKILL_CATEGORIES[0]);
  const [rematching, setRematching] = useState(false);
  const [skillEditNote, setSkillEditNote] = useState('');

  const report =
    analyses.find((a) => a.id === id) ||
    analyses.find((a) => a.id === activeAnalysisId) ||
    analyses[0] ||
    null;

  if (!report) {
    return (
      <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <h1 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>No Analysis Report Yet</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Upload a PDF or DOCX resume in the Analyzer to inspect structure, sections, and
          keyword relevance.
        </p>
        <Link to="/analyzer" className="rr-btn rr-btn-primary">
          <FileUp size={15} /> Go to Resume Analyzer
        </Link>
      </div>
    );
  }

  const handleSelectReport = (nextId) => {
    setActiveAnalysisId(nextId);
    setExpandedSections({});
    setEditingSkills(false);
    setSkillEditNote('');
    navigate(`/results/${nextId}`);
  };

  const toggleSectionExpand = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopySuggestion = (rec) => {
    try {
      navigator.clipboard?.writeText(rec.exampleAfter);
      setCopiedId(rec.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const skillCategories = normalizeSkillCategories(report.skillsIdentified);
  const totalSkillsCount = SKILL_CATEGORIES.reduce(
    (acc, cat) => acc + skillCategories[cat].length,
    0
  );

  const persistSkillCorrections = async (nextCategories) => {
    const allSkills = SKILL_CATEGORIES.flatMap((cat) => nextCategories[cat]);

    // Update local report skills immediately
    updateAnalysisReport(report.id, (prev) => ({
      ...prev,
      skillsIdentified: {
        ...(prev.skillsIdentified || {}),
        categories: nextCategories,
        allSkills,
        totalCount: allSkills.length,
        userCorrected: true,
      },
    }));

    // If a Job Description is attached and backend is available, live re-match!
    if (report.keywordRelevance?.enabled && report.jobDescription) {
      setRematching(true);
      try {
        const updatedJd = await rematchJobDescription({
          extractedText: report.extraction?.rawText || '',
          sections: report.sectionDetection || [],
          skillsCategories: nextCategories,
          jobDescription: report.jobDescription,
          jobTitle: report.jobTitle || '',
        });
        updateAnalysisReport(report.id, (prev) => ({
          ...prev,
          keywordRelevance: updatedJd,
        }));
        setSkillEditNote('Skills updated & job description alignment refreshed.');
      } catch {
        setSkillEditNote('Skills updated locally (start Python backend to refresh JD evidence).');
      } finally {
        setRematching(false);
      }
    } else {
      setSkillEditNote('Skill list updated and saved to this report.');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    const cleaned = newSkillText.trim();
    if (!cleaned) return;
    const existing = skillCategories[newSkillCategory] || [];
    if (existing.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setNewSkillText('');
      return;
    }
    const nextCategories = {
      ...skillCategories,
      [newSkillCategory]: [...existing, cleaned],
    };
    setNewSkillText('');
    await persistSkillCorrections(nextCategories);
  };

  const handleRemoveSkill = async (category, skillToRemove) => {
    const nextCategories = {
      ...skillCategories,
      [category]: skillCategories[category].filter((s) => s !== skillToRemove),
    };
    await persistSkillCorrections(nextCategories);
  };

  const filteredSections = (report.sectionDetection || []).filter((sec) => {
    if (sectionFilter === 'Detected') return sec.detected === true;
    if (sectionFilter === 'Missing') return sec.detected === false;
    return true;
  });

  const detectedSectionCount = (report.sectionDetection || []).filter((s) => s.detected).length;
  const missingSectionCount = (report.sectionDetection || []).filter((s) => s.detected === false).length;

  const qualityGroups = {
    parsing: {
      title: 'Parsing Compatibility Checks',
      subtitle: 'Extractable text, contact details, reading order, structure, and complex elements',
      items: report.parsingCompatibility?.checks || [],
    },
    formatting: {
      title: 'Formatting & Layout Checks',
      subtitle: 'Columns, unusual symbols, heading consistency, whitespace, text encoding, and typography',
      items: report.formattingChecks || [],
    },
    content: {
      title: 'Content Quality & Clarity Checks',
      subtitle: 'Action verb strength, measurable achievements, phrase variety, specificity, and clarity',
      items: report.contentChecks || [],
    },
  };

  const activeQualityGroup = qualityGroups[qualityTab] || qualityGroups.parsing;

  const jdRequirements = report.keywordRelevance?.requirements || [];
  const filteredJdRequirements = jdRequirements.filter((req) => {
    if (jdFilter === 'Strong') return req.status === 'strong';
    if (jdFilter === 'Weak') return req.status === 'weak';
    if (jdFilter === 'Missing') return req.status === 'missing';
    return true;
  });

  const filteredRecs = (report.recommendations || []).filter(
    (rec) => priorityFilter === 'All' || rec.priority === priorityFilter
  );

  const completedInReport = (report.recommendations || []).filter((r) =>
    completedRecs.includes(r.id)
  ).length;

  const dialPercent = report.overallIndex != null ? `${report.overallIndex}%` : '0%';

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Diagnostic Report</span>
          <h1 className="rr-page-title">Analysis Results</h1>
          <p className="rr-page-subtitle">
            Transparent, evidence-backed breakdown of text extraction, 11-section detection,
            rule-based quality checks, categorized skills, and job description alignment.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {analyses.length > 1 && (
            <select
              className="rr-select"
              style={{ width: 'auto', minWidth: '230px' }}
              value={report.id}
              onChange={(e) => handleSelectReport(e.target.value)}
              aria-label="Switch analysis report"
            >
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fileName} (
                  {a.analysisMode === 'sample_preview'
                    ? 'Sample Data'
                    : a.analysisMode === 'python_engine'
                      ? 'Python Engine'
                      : 'Local Scan'}
                  )
                </option>
              ))}
            </select>
          )}
          <Link
            to={report.resumeId ? `/editor/${report.resumeId}` : '/editor'}
            className="rr-btn rr-btn-secondary"
          >
            <FilePenLine size={15} /> Apply in Editor
          </Link>
          <button
            type="button"
            className="rr-btn rr-btn-secondary"
            onClick={() => setMethodologyOpen(true)}
          >
            <Scale size={15} /> Methodology
          </button>
          <button
            type="button"
            className="rr-btn rr-btn-danger-ghost rr-btn-sm"
            onClick={async () => {
              await deleteAnalysisReport(report.id);
              navigate('/results');
            }}
            title="Delete this analysis report"
            aria-label="Delete this analysis report"
          >
            <Trash2 size={15} />
          </button>
          <Link to="/analyzer" className="rr-btn rr-btn-primary">
            <FileUp size={15} /> Analyze Another
          </Link>
        </div>
      </div>

      {/* Explicit Engine & Honesty Banner */}
      <div className="rr-notice" style={{ marginBottom: '22px' }}>
        <Info size={18} />
        <div>
          <strong>{report.engineLabel}:</strong>{' '}
          {report.analysisMode === 'sample_preview'
            ? 'This preloaded report uses realistic sample data so you can explore the workspace. Upload a real PDF or DOCX in Resume Analyzer for real PyMuPDF / python-docx analysis.'
            : report.needsOcr
              ? 'Real document inspection detected an image-only scanned PDF requiring OCR. No placeholder analysis or score was invented.'
              : 'Extracted and evaluated directly from your uploaded document using transparent rule-based checks.'}{' '}
          <em>
            No tool reproduces every employer&rsquo;s ATS; ResumeRadar helps eliminate parsing
            friction and improve clarity without guaranteeing selection.
          </em>
        </div>
      </div>

      {/* Scanned PDF / OCR Limitation Card */}
      {report.needsOcr && report.ocrLimitation && (
        <section
          className="rr-card-elevated rr-panel"
          style={{
            marginBottom: '24px',
            borderColor: 'var(--status-risk-border)',
            background: 'var(--status-risk-bg)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <ScanLine size={24} style={{ color: 'var(--status-risk)', flexShrink: 0, marginTop: 2 }} />
            <div style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1.18rem', color: 'var(--text-primary)' }}>
                {report.ocrLimitation.title}
              </h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {report.ocrLimitation.explanation}
              </p>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Why this matters:</strong> {report.ocrLimitation.whyItMatters}
              </p>
              <ul style={{ margin: '4px 0 0 18px', padding: 0, display: 'grid', gap: '6px', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                {report.ocrLimitation.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Top Hero Summary & Weighted Rubric */}
      <section className="rr-card-elevated rr-results-hero">
        <div
          className="rr-index-dial"
          style={{ '--dial-pct': dialPercent }}
          aria-label={
            report.overallIndex != null
              ? `Weighted readiness index ${report.overallIndex} out of 100`
              : 'Analysis paused pending OCR'
          }
        >
          <span className="rr-index-dial-num">
            {report.overallIndex != null ? report.overallIndex : '—'}
          </span>
          <span className="rr-index-dial-label">
            {report.overallIndex != null ? 'Rubric Index' : 'OCR Needed'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ fontSize: '1.28rem' }}>{report.fileName}</h2>
              <div className="rr-list-meta" style={{ marginTop: 4 }}>
                <span>{report.fileType} ({formatBytes(report.fileSizeBytes)})</span>
                {report.extraction?.wordCount != null && (
                  <>
                    <span>•</span>
                    <span>
                      {report.extraction.wordCount} words across {report.extraction.pageCount} page
                      {report.extraction.pageCount === 1 ? '' : 's'}
                    </span>
                  </>
                )}
                <span>•</span>
                <span>Target: {report.jobTitle}</span>
                <span>•</span>
                <span>{report.methodologyVersion}</span>
              </div>
            </div>
            <StatusBadge status={report.parsingCompatibility.level}>
              {report.parsingCompatibility.status}
            </StatusBadge>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {report.rubricBreakdown.map((dim) => {
              const pct =
                dim.achieved != null && dim.weight > 0
                  ? Math.round((dim.achieved / dim.weight) * 100)
                  : 0;
              return (
                <div key={dim.id} style={{ display: 'grid', gap: '5px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.84rem',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                      {dim.label}{' '}
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                        (Weight {dim.weight}%)
                      </span>
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {dim.achieved != null ? `${dim.achieved}/${dim.weight}` : 'Pending'}
                    </span>
                  </div>
                  <div className="rr-progress-track">
                    <div
                      className={`rr-progress-fill ${dim.status}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                    {dim.summary}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          1. QUALITY & PARSING CHECKS (Parsing, Formatting, Content — full detail)
          ===================================================================== */}
      <section className="rr-card rr-panel" style={{ marginBottom: '24px' }}>
        <div className="rr-panel-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <SlidersHorizontal size={18} style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h2 className="rr-panel-title">Quality &amp; Parsing Checks</h2>
              <p className="rr-panel-sub">
                Every rule-based check explains what was observed, why it matters, and how to improve it.
              </p>
            </div>
          </div>

          <div className="rr-filter-tabs" role="tablist" aria-label="Quality check categories">
            {[
              { id: 'parsing', label: `Parsing (${qualityGroups.parsing.items.length})` },
              { id: 'formatting', label: `Formatting (${qualityGroups.formatting.items.length})` },
              { id: 'content', label: `Content (${qualityGroups.content.items.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={qualityTab === tab.id}
                className={`rr-filter-tab ${qualityTab === tab.id ? 'active' : ''}`}
                onClick={() => setQualityTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
          {activeQualityGroup.subtitle}
        </div>

        {activeQualityGroup.items.length === 0 ? (
          <div className="rr-card-cream" style={{ padding: '18px', borderRadius: 'var(--radius-md)', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
            No checks in this category for the current report. Upload a PDF or DOCX in the Analyzer to run full rule-based Parsing, Formatting, and Content checks.
          </div>
        ) : (
          <div className="rr-list-stack">
            {activeQualityGroup.items.map((chk) => (
              <article key={chk.id || chk.label} className="rr-finding-card">
                <div className="rr-finding-head">
                  <h3 style={{ fontSize: '0.94rem' }}>{chk.label}</h3>
                  <StatusBadge status={chk.status} showIcon={false}>
                    {chk.status === 'pass' ? 'Pass' : chk.status === 'warn' ? 'Attention' : 'Risk'}
                  </StatusBadge>
                </div>

                <p className="rr-finding-explanation">
                  {chk.explanation || chk.detail}
                </p>

                {chk.evidence && chk.evidence.length > 0 && (
                  <div className="rr-evidence-strip">
                    <span className="rr-diff-label">Observed in Resume</span>
                    {chk.evidence.map((ev, idx) => (
                      <div key={`${chk.id}-ev-${idx}`} className="rr-evidence-line font-mono">
                        {ev}
                      </div>
                    ))}
                  </div>
                )}

                {(chk.whyItMatters || chk.suggestedImprovement) && (
                  <div className="rr-finding-meta-grid">
                    {chk.whyItMatters && (
                      <div className="rr-diff-box">
                        <span className="rr-diff-label">Why It Matters</span>
                        <span>{chk.whyItMatters}</span>
                      </div>
                    )}
                    {chk.suggestedImprovement && (
                      <div className="rr-diff-box after">
                        <span className="rr-diff-label">Suggested Improvement</span>
                        <span>{chk.suggestedImprovement}</span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          2. 11-SECTION DETECTION (with Confidence + Extracted Content preview)
          ===================================================================== */}
      {!report.needsOcr && (
        <section className="rr-card rr-panel" style={{ marginBottom: '24px' }}>
          <div className="rr-panel-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Layers size={18} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <h2 className="rr-panel-title">Resume Section Detection</h2>
                <p className="rr-panel-sub">
                  {detectedSectionCount} detected • {missingSectionCount} not detected (supports
                  alternative heading wordings &amp; shows extracted content)
                </p>
              </div>
            </div>

            <div className="rr-filter-tabs" role="tablist" aria-label="Filter sections">
              {[
                { key: 'All', label: `All (${(report.sectionDetection || []).length})` },
                { key: 'Detected', label: `Detected (${detectedSectionCount})` },
                { key: 'Missing', label: `Missing (${missingSectionCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={sectionFilter === tab.key}
                  className={`rr-filter-tab ${sectionFilter === tab.key ? 'active' : ''}`}
                  onClick={() => setSectionFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rr-sections-grid">
            {filteredSections.map((sec) => {
              const secKey = sec.id || sec.name;
              const isOpen = Boolean(expandedSections[secKey]);
              const hasContent = Boolean(sec.content && sec.content.trim().length > 0);

              return (
                <article key={secKey} className="rr-section-item-card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '0.93rem' }}>{sec.name}</h3>
                        {sec.isCore !== undefined && (
                          <span className="rr-badge rr-badge-neutral" style={{ fontSize: '0.68rem' }}>
                            {sec.isCore ? 'Core' : 'Optional'}
                          </span>
                        )}
                      </div>
                      {sec.matchedHeading && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)', marginTop: 3 }}>
                          Matched: &ldquo;{sec.matchedHeading}&rdquo;
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <StatusBadge status={sec.status} showIcon={false}>
                        {sec.detected ? 'Detected' : 'Missing'}
                      </StatusBadge>
                      {sec.confidence != null && sec.detected && (
                        <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {sec.confidenceLabel || 'High'} ({sec.confidence}%)
                        </span>
                      )}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 8 }}>
                    {sec.note}
                  </p>

                  {hasContent && (
                    <div style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="rr-inline-link"
                        style={{ fontSize: '0.78rem', textDecoration: 'none' }}
                        onClick={() => toggleSectionExpand(secKey)}
                        aria-expanded={isOpen}
                      >
                        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>
                          {isOpen
                            ? 'Hide extracted content'
                            : `View extracted content (${sec.lineCount || sec.contentLines?.length || 1} lines)`}
                        </span>
                      </button>

                      {isOpen && (
                        <pre className="rr-extracted-snippet font-mono">
                          {sec.content}
                        </pre>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          3. SKILLS & KEYWORD ANALYSIS (6 Categories + Interactive Correction)
          ===================================================================== */}
      {!report.needsOcr && (
        <section className="rr-card rr-panel" style={{ marginBottom: '24px' }}>
          <div className="rr-panel-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Sparkles size={18} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <h2 className="rr-panel-title">
                  Skills &amp; Keyword Analysis ({totalSkillsCount} Skills)
                </h2>
                <p className="rr-panel-sub">
                  Precision-matched into 6 categories — review and correct extracted skills anytime.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {rematching && (
                <span className="rr-badge rr-badge-gold">
                  <RefreshCw size={12} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
                  Updating JD match…
                </span>
              )}
              <button
                type="button"
                className={`rr-btn rr-btn-sm ${editingSkills ? 'rr-btn-primary' : 'rr-btn-secondary'}`}
                onClick={() => setEditingSkills((prev) => !prev)}
              >
                <Edit3 size={14} />
                {editingSkills ? 'Done Correcting' : 'Correct Skills'}
              </button>
            </div>
          </div>

          {editingSkills && (
            <form
              onSubmit={handleAddSkill}
              className="rr-card-cream"
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                marginBottom: '18px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                className="rr-input"
                style={{ flex: '1 1 200px' }}
                placeholder="Add a skill the parser missed (e.g., Terraform, GraphQL, Rust)…"
                value={newSkillText}
                onChange={(e) => setNewSkillText(e.target.value)}
                aria-label="Add missing skill"
              />
              <select
                className="rr-select"
                style={{ width: 'auto', minWidth: '210px' }}
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value)}
                aria-label="Skill category"
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button type="submit" className="rr-btn rr-btn-primary rr-btn-sm">
                <Plus size={14} /> Add Skill
              </button>
            </form>
          )}

          {skillEditNote && (
            <div style={{ fontSize: '0.8rem', color: 'var(--status-pass)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} />
              <span>{skillEditNote}</span>
            </div>
          )}

          <div className="rr-skills-6-grid">
            {SKILL_CATEGORIES.map((cat) => {
              const items = skillCategories[cat] || [];
              return (
                <div key={cat} className="rr-skill-cat-box">
                  <div className="rr-skill-cat-head">
                    <span>{cat}</span>
                    <span className="font-mono">{items.length}</span>
                  </div>
                  {items.length > 0 ? (
                    <div className="rr-pill-group">
                      {items.map((skill) => {
                        const ev = report.skillsIdentified?.evidence?.[skill];
                        const titleTip = ev
                          ? `Found in: ${ev.sectionsFound?.join(', ')}${ev.sampleSnippet ? ` — "${ev.sampleSnippet}"` : ''}`
                          : skill;
                        return (
                          <span
                            key={`${cat}-${skill}`}
                            className="rr-skill-pill rr-skill-pill-editable"
                            title={titleTip}
                          >
                            <span>{skill}</span>
                            {editingSkills && (
                              <button
                                type="button"
                                className="rr-skill-remove-btn"
                                onClick={() => handleRemoveSkill(cat, skill)}
                                aria-label={`Remove ${skill} from ${cat}`}
                                title={`Remove ${skill}`}
                              >
                                <X size={11} />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      None detected
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. JOB DESCRIPTION MATCHING WITH DUAL EVIDENCE + MISSING INFO
          ===================================================================== */}
      {!report.needsOcr && (
        <div className="rr-results-grid">
          <section className="rr-card rr-panel" style={{ gridColumn: report.keywordRelevance?.enabled && jdRequirements.length > 0 ? '1 / -1' : undefined }}>
            <div className="rr-panel-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Target size={18} style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 className="rr-panel-title">Job Description Matching &amp; Evidence</h2>
                  <p className="rr-panel-sub">
                    {report.keywordRelevance?.enabled
                      ? report.keywordRelevance.summary || `Compared against: ${report.jobTitle}`
                      : 'No job description provided for this scan'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {report.keywordRelevance?.coveragePercent != null && (
                  <span className="rr-badge rr-badge-gold font-mono">
                    {report.keywordRelevance.coveragePercent}% weighted alignment
                  </span>
                )}
                {report.keywordRelevance?.experienceRequirement && (
                  <span className="rr-badge rr-badge-neutral">
                    JD Experience Cue: {report.keywordRelevance.experienceRequirement}
                  </span>
                )}
              </div>
            </div>

            {!report.keywordRelevance?.enabled ? (
              <div className="rr-card-cream" style={{ padding: '18px', borderRadius: 'var(--radius-md)' }}>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Run a job-specific analysis by pasting a target job description in the
                  Analyzer to inspect requirement-by-requirement matching with evidence from
                  both your resume and the job posting.
                </p>
                <Link to="/analyzer" className="rr-btn rr-btn-secondary rr-btn-sm">
                  Add a Job Description
                </Link>
              </div>
            ) : jdRequirements.length > 0 ? (
              <>
                <div className="rr-filter-tabs" style={{ marginBottom: '16px' }} role="tablist" aria-label="Filter JD requirements">
                  {[
                    { key: 'All', label: `All (${jdRequirements.length})` },
                    { key: 'Strong', label: `Strong Match (${(report.keywordRelevance.matched || []).length})` },
                    { key: 'Weak', label: `Weak / Partial (${(report.keywordRelevance.weak || []).length})` },
                    { key: 'Missing', label: `Missing (${(report.keywordRelevance.missing || []).length})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={jdFilter === tab.key}
                      className={`rr-filter-tab ${jdFilter === tab.key ? 'active' : ''}`}
                      onClick={() => setJdFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="rr-list-stack">
                  {filteredJdRequirements.map((req) => (
                    <article key={req.id} className="rr-finding-card">
                      <div className="rr-finding-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <h3 style={{ fontSize: '0.94rem' }}>{req.requirement}</h3>
                          <span className="rr-badge rr-badge-neutral" style={{ fontSize: '0.7rem' }}>
                            {req.category}
                          </span>
                        </div>
                        <StatusBadge
                          status={
                            req.status === 'strong'
                              ? 'pass'
                              : req.status === 'weak'
                                ? 'warn'
                                : 'risk'
                          }
                          showIcon={false}
                        >
                          {req.status === 'strong'
                            ? 'Strong Match'
                            : req.status === 'weak'
                              ? 'Weak / Skill-Only'
                              : 'Missing'}
                        </StatusBadge>
                      </div>

                      <div className="rr-finding-meta-grid">
                        <div className="rr-diff-box">
                          <span className="rr-diff-label">Job Description Evidence</span>
                          <span>&ldquo;{req.jdEvidence}&rdquo;</span>
                        </div>
                        <div className={`rr-diff-box ${req.status === 'strong' ? 'after' : ''}`}>
                          <span className="rr-diff-label">
                            Resume Evidence
                            {req.resumeSection ? ` (${req.resumeSection})` : ''}
                          </span>
                          <span>
                            {req.resumeEvidence
                              ? `"${req.resumeEvidence}"`
                              : req.note}
                          </span>
                        </div>
                      </div>

                      {req.resumeEvidence && req.note && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {req.note}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </>
            ) : (
              /* Fallback pill display for legacy sample reports without per-requirement evidence */
              <div style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--status-pass)', marginBottom: '8px' }}>
                    Matched Terms ({(report.keywordRelevance.matched || []).length})
                  </div>
                  <div className="rr-pill-group">
                    {(report.keywordRelevance.matched || []).map((kw) => (
                      <span key={kw} className="rr-skill-pill matched">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--status-warn)', marginBottom: '8px' }}>
                    Unmatched JD Terms ({(report.keywordRelevance.missing || []).length})
                  </div>
                  <div className="rr-pill-group">
                    {(report.keywordRelevance.missing || []).map((kw) => (
                      <span key={kw} className="rr-skill-pill missing">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Missing Information */}
          <section
            className="rr-card rr-panel"
            style={{
              gridColumn:
                report.keywordRelevance?.enabled && jdRequirements.length > 0
                  ? '1 / -1'
                  : undefined,
            }}
          >
            <div className="rr-panel-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AlertTriangle size={18} style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 className="rr-panel-title">Missing Information &amp; Gaps</h2>
                  <p className="rr-panel-sub">High-signal elements worth confirming before applying</p>
                </div>
              </div>
            </div>

            {(report.missingInformation || []).length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--status-pass)', fontSize: '0.9rem' }}>
                <CheckCircle2 size={18} />
                <span>No critical missing fields flagged in this scan.</span>
              </div>
            ) : (
              <div className="rr-list-stack">
                {report.missingInformation.map((gap) => (
                  <div key={gap.item} className="rr-list-row" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{gap.item}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                        {gap.reason}
                      </div>
                    </div>
                    <StatusBadge status={gap.severity} showIcon={false}>
                      {gap.severity === 'risk'
                        ? 'Important'
                        : gap.severity === 'warn'
                          ? 'Suggested'
                          : 'Optional'}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          5. ACTIONABLE IMPROVEMENT RECOMMENDATIONS
          ===================================================================== */}
      <section className="rr-card rr-panel" style={{ marginBottom: '24px' }}>
        <div className="rr-panel-head">
          <div>
            <span className="rr-eyebrow">Action Plan</span>
            <h2 className="rr-panel-title" style={{ marginTop: 4 }}>
              Actionable Improvement Recommendations
            </h2>
            <p className="rr-panel-sub">
              Check off edits as you revise your document ({completedInReport} of{' '}
              {(report.recommendations || []).length} completed).
            </p>
          </div>

          <div className="rr-filter-tabs" role="tablist" aria-label="Filter recommendations by priority">
            {['All', 'High', 'Medium', 'Low'].map((level) => (
              <button
                key={level}
                type="button"
                role="tab"
                aria-selected={priorityFilter === level}
                className={`rr-filter-tab ${priorityFilter === level ? 'active' : ''}`}
                onClick={() => setPriorityFilter(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="rr-list-stack">
          {filteredRecs.map((rec) => {
            const done = completedRecs.includes(rec.id);
            return (
              <article
                key={rec.id}
                className={`rr-rec-card ${done ? 'completed' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleCompletedRec(rec.id)}
                      style={{ marginTop: 4, width: 17, height: 17, accentColor: 'var(--brand-bronze)' }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3
                          style={{
                            fontSize: '0.98rem',
                            textDecoration: done ? 'line-through' : 'none',
                          }}
                        >
                          {rec.title}
                        </h3>
                        <span
                          className={`rr-badge ${
                            rec.priority === 'High'
                              ? 'rr-badge-warn'
                              : rec.priority === 'Medium'
                                ? 'rr-badge-gold'
                                : 'rr-badge-neutral'
                          }`}
                        >
                          {rec.priority} Priority
                        </span>
                        <span className="rr-badge rr-badge-neutral">{rec.category}</span>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                        {rec.rationale}
                      </p>
                    </div>
                  </label>

                  <button
                    type="button"
                    className="rr-btn rr-btn-ghost rr-btn-sm"
                    onClick={() => handleCopySuggestion(rec)}
                  >
                    {copiedId === rec.id ? (
                      <>
                        <Check size={14} /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Copy Example
                      </>
                    )}
                  </button>
                </div>

                <div className="rr-diff-grid">
                  <div className="rr-diff-box">
                    <span className="rr-diff-label">Current Pattern / Evidence</span>
                    <span>{rec.exampleBefore}</span>
                  </div>
                  <div className="rr-diff-box after">
                    <span className="rr-diff-label">Suggested Improvement</span>
                    <span>{rec.exampleAfter}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={15} style={{ color: 'var(--accent-primary)' }} />
            Rule-based transparency — aims to improve clarity and parseability, never guaranteed ATS approval.
          </span>
          <Link to="/templates" className="rr-inline-link">
            Switch to a parser-safe template
          </Link>
        </div>
      </section>

      {/* =====================================================================
          6. EXTRACTED DOCUMENT TEXT INSPECTOR (Verifiable Transparency)
          ===================================================================== */}
      {report.extraction?.rawText && (
        <section className="rr-card rr-panel">
          <div className="rr-panel-head" style={{ marginBottom: showRawText ? 14 : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FileCode2 size={18} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <h2 className="rr-panel-title">Extracted Document Text</h2>
                <p className="rr-panel-sub">
                  Exact text read by {report.extraction.extractor} ({report.extraction.wordCount}{' '}
                  words, {report.extraction.charCount} characters)
                </p>
              </div>
            </div>

            <button
              type="button"
              className="rr-btn rr-btn-secondary rr-btn-sm"
              onClick={() => setShowRawText((prev) => !prev)}
              aria-expanded={showRawText}
            >
              {showRawText ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {showRawText ? 'Hide Raw Text' : 'Inspect Extracted Text'}
            </button>
          </div>

          {showRawText && (
            <pre className="rr-extracted-snippet rr-extracted-snippet-lg font-mono">
              {report.extraction.rawText}
            </pre>
          )}
        </section>
      )}

      <MethodologyModal open={methodologyOpen} onClose={() => setMethodologyOpen(false)} />
    </div>
  );
}
