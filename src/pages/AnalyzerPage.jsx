import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  FileUp,
  Loader2,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import {
  AnalysisError,
  analyzeResumeDocument,
  formatBytes,
  validateResumeFile,
} from '../services/analysisService';
import { checkParserHealth } from '../services/config';
import { SAMPLE_JOB_DESCRIPTIONS } from '../data/sampleResumes';
import { MethodologyModal } from '../components/common/MethodologyModal';
import { StatusBadge } from '../components/common/StatusBadge';
import './WorkspacePages.css';

export function AnalyzerPage() {
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { registerAnalysis, analyses, isDemoMode, setActiveAnalysisId } = useAppState();

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null); // { code, message, suggestion } | null
  const [isDragging, setIsDragging] = useState(false);

  const [jobSpecific, setJobSpecific] = useState(true);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStep, setScanStep] = useState('');
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [engineHealth, setEngineHealth] = useState({ checked: false, online: false, data: null });

  useEffect(() => {
    let active = true;
    checkParserHealth().then((res) => {
      if (active) setEngineHealth({ checked: true, online: res.online, data: res.data });
    });
    return () => {
      active = false;
    };
  }, []);

  const handleFileCandidate = (file) => {
    setFileError(null);
    const result = validateResumeFile(file);
    if (!result.valid) {
      setSelectedFile(null);
      setFileError({
        code: 'VALIDATION_ERROR',
        message: result.error,
        suggestion: 'Choose a valid, non-empty .PDF or .DOCX file under 10 MB.',
      });
      return;
    }
    setSelectedFile(file);
  };

  const onInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileCandidate(file);
    e.target.value = '';
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileCandidate(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileError(null);
  };

  const applySampleJD = (sample) => {
    setJobSpecific(true);
    setJobTitle(sample.label);
    setJobDescription(sample.text);
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFileError({
        code: 'VALIDATION_ERROR',
        message: 'Please upload a PDF or DOCX resume before running an analysis.',
        suggestion: 'Drag and drop or select a .pdf or .docx file above.',
      });
      return;
    }

    if (jobSpecific && jobDescription.trim().length > 0 && jobDescription.trim().length < 25) {
      setFileError({
        code: 'VALIDATION_ERROR',
        message: 'Please paste a fuller job description (at least 25 characters) or toggle off job-specific matching.',
        suggestion: 'Include role responsibilities and qualifications for meaningful requirement matching.',
      });
      return;
    }

    setFileError(null);
    setIsAnalyzing(true);

    try {
      setScanStep('Extracting document text & layout via Python engine (PyMuPDF / python-docx)…');
      const report = await analyzeResumeDocument({
        file: selectedFile,
        jobDescription: jobSpecific ? jobDescription : '',
        jobTitle: jobSpecific ? jobTitle : '',
      });

      setScanStep('Saving structured diagnostic report…');
      const saved = await registerAnalysis(report, jobSpecific ? jobTitle : '');
      navigate(`/results/${saved.id}`);
    } catch (err) {
      if (err instanceof AnalysisError) {
        setFileError({
          code: err.code,
          message: err.message,
          suggestion: err.suggestion,
        });
      } else {
        setFileError({
          code: 'ANALYSIS_FAILED',
          message: err?.message || 'Unable to analyze this document.',
          suggestion: 'Confirm the file is valid and the FastAPI backend is running on port 8000.',
        });
      }
    } finally {
      setIsAnalyzing(false);
      setScanStep('');
    }
  };

  const sampleReport = isDemoMode
    ? analyses.find((a) => a.analysisMode === 'sample_preview') || null
    : null;

  const openSampleReport = () => {
    if (sampleReport) {
      setActiveAnalysisId(sampleReport.id);
      navigate(`/results/${sampleReport.id}`);
    }
  };

  return (
    <div className="rr-animate-in">
      <div className="rr-page-header">
        <div>
          <span className="rr-eyebrow">Scan &amp; Inspect</span>
          <h1 className="rr-page-title">Resume Analyzer</h1>
          <p className="rr-page-subtitle">
            Upload your PDF or DOCX resume to evaluate parsing compatibility, section
            clarity, formatting hygiene, and optional job-description keyword alignment.
          </p>
        </div>

        <button
          type="button"
          className="rr-btn rr-btn-secondary"
          onClick={() => setMethodologyOpen(true)}
        >
          <Scale size={15} />
          Scoring Methodology
        </button>
      </div>

      <div className="rr-analyzer-grid">
        {/* Main Upload + JD Form */}
        <form onSubmit={handleRunAnalysis} className="rr-card rr-panel" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Step 1: Upload */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 className="rr-panel-title">1. Upload Resume Document</h2>
              <span className="rr-badge rr-badge-neutral">PDF or DOCX • Max 10 MB</span>
            </div>

            {!selectedFile ? (
              <div
                className={`rr-dropzone ${isDragging ? 'dragging' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Upload PDF or DOCX resume"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
              >
                <div className="rr-dropzone-icon">
                  <FileUp size={24} strokeWidth={1.75} />
                </div>
                <h3>Drag and drop your resume here</h3>
                <p style={{ marginBottom: '16px' }}>
                  or click to browse from your device (.pdf, .docx)
                </p>
                <span className="rr-btn rr-btn-secondary rr-btn-sm">
                  Choose File
                </span>
              </div>
            ) : (
              <div className="rr-file-attached">
                <div className="rr-list-row-left">
                  <div className="rr-file-icon">
                    <FileCheck2 size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="rr-list-title">{selectedFile.name}</div>
                    <div className="rr-list-meta">
                      <span>{selectedFile.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF'}</span>
                      <span>•</span>
                      <span>{formatBytes(selectedFile.size)}</span>
                      <span>•</span>
                      <span style={{ color: 'var(--status-pass)', fontWeight: 500 }}>
                        Validated
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="rr-btn rr-btn-secondary rr-btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzing}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    className="rr-btn rr-btn-danger-ghost rr-btn-sm"
                    onClick={handleRemoveFile}
                    disabled={isAnalyzing}
                    aria-label="Remove uploaded file"
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={onInputChange}
              style={{ display: 'none' }}
            />

            {fileError && (
              <div
                role="alert"
                style={{
                  marginTop: '14px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-risk-bg)',
                  border: '1px solid var(--status-risk-border)',
                  color: 'var(--status-risk)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ display: 'grid', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>{fileError.message}</strong>
                    {fileError.code && (
                      <span className="rr-badge rr-badge-risk font-mono" style={{ fontSize: '0.68rem' }}>
                        {fileError.code}
                      </span>
                    )}
                  </div>
                  {fileError.suggestion && (
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.81rem' }}>
                      {fileError.suggestion}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <hr className="rr-divider" />

          {/* Step 2: Optional Job-Specific Analysis */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="rr-toggle-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  2. Job-Specific Keyword Analysis (Optional)
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Compare your resume against a target role description to identify missing terms.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={jobSpecific}
                className={`rr-switch ${jobSpecific ? 'on' : ''}`}
                onClick={() => setJobSpecific((prev) => !prev)}
              >
                <span className="rr-switch-thumb" />
              </button>
            </div>

            {jobSpecific && (
              <>
                <div className="rr-field">
                  <label className="rr-label" htmlFor="target-job-title">
                    <span>Target Role Title</span>
                    <span className="rr-hint">Optional</span>
                  </label>
                  <input
                    id="target-job-title"
                    className="rr-input"
                    placeholder="e.g., Senior Frontend Engineer — Design Systems"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>

                <div className="rr-field">
                  <div className="rr-label">
                    <label htmlFor="job-description-input">Job Description</label>
                    <span className="rr-hint">
                      {jobDescription.trim()
                        ? `${jobDescription.trim().split(/\s+/).length} words`
                        : 'Paste full responsibilities & qualifications'}
                    </span>
                  </div>
                  <textarea
                    id="job-description-input"
                    className="rr-textarea"
                    rows={7}
                    placeholder="Paste the job posting text here to evaluate role-specific keyword relevance…"
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                  />
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Or load a realistic sample job description:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {SAMPLE_JOB_DESCRIPTIONS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        className="rr-filter-tab"
                        onClick={() => applySampleJD(sample)}
                      >
                        <Sparkles size={12} style={{ display: 'inline', marginRight: 5 }} />
                        {sample.label}
                      </button>
                    ))}
                    {jobDescription && (
                      <button
                        type="button"
                        className="rr-btn rr-btn-ghost rr-btn-sm"
                        onClick={() => {
                          setJobTitle('');
                          setJobDescription('');
                        }}
                      >
                        Clear JD
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <hr className="rr-divider" />

          {/* Submit Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {isAnalyzing
                ? scanStep
                : engineHealth.online
                  ? 'Connected to Python Analysis Engine (PyMuPDF + python-docx).'
                  : 'Real extraction requires the FastAPI backend on port 8000.'}
            </div>

            <button
              type="submit"
              className="rr-btn rr-btn-primary rr-btn-lg"
              disabled={!selectedFile || isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={17} style={{ animation: 'rr-radar-sweep 1s linear infinite' }} />
                  Analyzing Document…
                </>
              ) : (
                <>
                  Run Resume Analysis
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Side Info Column */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="rr-card rr-panel">
            <span className="rr-eyebrow">What We Inspect</span>
            <h3 style={{ fontSize: '1.05rem', marginTop: '8px', marginBottom: '14px' }}>
              Seven transparent diagnostic layers
            </h3>
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'grid',
                gap: '11px',
                fontSize: '0.87rem',
                color: 'var(--text-secondary)',
              }}
            >
              {[
                'Binary format & text-layer parseability',
                'Standard ATS section heading recognition',
                'Formatting, table traps & readability density',
                'Categorized technical & domain skill extraction',
                'Keyword overlap against your pasted JD',
                'Missing high-signal candidate information',
                'Prioritized before-and-after edit suggestions',
              ].map((line) => (
                <li key={line} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                  <CheckCircle2
                    size={16}
                    style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 2 }}
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rr-card rr-panel" style={{ display: 'grid', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.9rem' }}>
                <Server size={16} style={{ color: 'var(--accent-primary)' }} />
                Python Analysis Engine
              </span>
              <StatusBadge status={!engineHealth.checked ? 'neutral' : engineHealth.online ? 'pass' : 'warn'}>
                {!engineHealth.checked ? 'Checking…' : engineHealth.online ? 'Connected' : 'Offline'}
              </StatusBadge>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {engineHealth.online
                ? `Active extractors: ${engineHealth.data?.extractors?.pdf || 'PyMuPDF'} & ${engineHealth.data?.extractors?.docx || 'python-docx'}. Real text extraction, 11-section detection, 6-category skill parsing, and dual-evidence JD matching enabled.`
                : 'Start the FastAPI backend (uvicorn main:app --port 8000 in backend/) to analyze uploaded PDF and DOCX documents. Failures never fall back to sample data.'}
            </p>
          </div>

          <div className="rr-notice">
            <ShieldCheck size={18} />
            <div>
              <strong>Real Extraction Guarantee:</strong> Encrypted, corrupted, empty, or
              scanned image-only PDFs are reported transparently with exact limitations —
              never silently replaced with placeholder or sample results.
            </div>
          </div>

          {isDemoMode && sampleReport ? (
            <div className="rr-card-cream rr-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <FileText size={17} style={{ color: 'var(--accent-primary)' }} />
                <h3 style={{ fontSize: '0.98rem' }}>Explore Demo Sample Report</h3>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                Inspect the illustrative Demo Mode sample report to explore every diagnostic breakdown.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="rr-btn rr-btn-secondary rr-btn-sm"
                  onClick={openSampleReport}
                >
                  Open Sample Report <ArrowRight size={14} />
                </button>
                <Link to="/templates" className="rr-btn rr-btn-ghost rr-btn-sm">
                  View Templates
                </Link>
              </div>
            </div>
          ) : (
            <div className="rr-card-cream rr-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <FileText size={17} style={{ color: 'var(--accent-primary)' }} />
                <h3 style={{ fontSize: '0.98rem' }}>Building a resume from scratch?</h3>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                Start with a clean blank ATS-friendly document in the Resume Editor or pick a
                parser-safe layout template.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link to="/editor" className="rr-btn rr-btn-secondary rr-btn-sm">
                  Open Resume Editor <ArrowRight size={14} />
                </Link>
                <Link to="/templates" className="rr-btn rr-btn-ghost rr-btn-sm">
                  View Templates
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      <MethodologyModal open={methodologyOpen} onClose={() => setMethodologyOpen(false)} />
    </div>
  );
}
