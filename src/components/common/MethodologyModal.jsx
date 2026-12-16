import { createPortal } from 'react-dom';
import { X, Scale, ShieldCheck, Info } from 'lucide-react';

export function MethodologyModal({ open, onClose }) {
  if (!open) return null;

  return createPortal(
    <div
      className="rr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-modal-title"
      onClick={onClose}
    >
      <div className="rr-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div>
            <span className="rr-eyebrow">
              <Scale size={14} /> Transparent Methodology
            </span>
            <h2
              id="methodology-modal-title"
              style={{ fontSize: '1.45rem', marginTop: '8px' }}
            >
              How ResumeRadar Evaluates Your Resume
            </h2>
          </div>
          <button
            type="button"
            className="rr-btn rr-btn-ghost rr-btn-sm"
            onClick={onClose}
            aria-label="Close methodology dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', marginBottom: '20px' }}>
          ResumeRadar never invents a black-box &ldquo;ATS approval percentage.&rdquo; Every
          readiness index is calculated from an explicit, weighted checklist across five observable
          document dimensions.
        </p>

        <div style={{ display: 'grid', gap: '10px', marginBottom: '22px' }}>
          {[
            {
              title: '1. Parsing & File Structure (25% with JD / 30% general)',
              desc: 'Checks file signature validity (.PDF / .DOCX), file size hygiene, text-layer presence, and layout table risks that can reorder text in older parsers.',
            },
            {
              title: '2. Core Section Detection (20% with JD / 25% general)',
              desc: 'Verifies whether conventional headings (Contact, Summary, Experience, Skills, Education) appear clearly so automated parsers map fields accurately.',
            },
            {
              title: '3. Formatting & Readability Hygiene (20% with JD / 25% general)',
              desc: 'Evaluates document length, word density, consistent chronological dates, and scannable hierarchy for both parsers and human recruiters.',
            },
            {
              title: '4. Skills & Evidence Clarity (15% with JD / 20% general)',
              desc: 'Identifies structured technical/domain skills and checks whether experience bullets anchor responsibilities with measurable outcomes.',
            },
            {
              title: '5. Job Keyword Relevance (20% when Job Description provided)',
              desc: 'Compares key skills and domain terms extracted from your pasted job description against your resume text to spotlight authentic alignment gaps.',
            },
          ].map((row) => (
            <div
              key={row.title}
              className="rr-card-cream"
              style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)' }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '4px' }}>
                {row.title}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {row.desc}
              </div>
            </div>
          ))}
        </div>

        <div className="rr-notice" style={{ marginBottom: '20px' }}>
          <ShieldCheck size={18} />
          <div>
            <strong>Honest Limitations &amp; No Guarantees:</strong> Applicant Tracking Systems
            (Workday, Greenhouse, Lever, Taleo, iCIMS) differ widely, and human hiring teams make
            final interview decisions. ResumeRadar helps you eliminate avoidable parsing barriers
            and clarify your value — it does not guarantee ATS passage or job selection.
          </div>
        </div>

        <div className="rr-notice" style={{ background: 'var(--bg-surface-muted)', borderColor: 'var(--border-subtle)' }}>
          <Info size={18} />
          <div>
            <strong>Client-Side Preview vs. Python Parsing Service:</strong> In local preview mode,
            DOCX files are parsed directly in your browser and PDFs undergo binary structure &amp;
            font-layer checks. Connecting the Python parsing backend enables deep compressed PDF
            extraction and semantic NLP matching.
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '22px' }}>
          <button type="button" className="rr-btn rr-btn-primary" onClick={onClose}>
            Understood
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
