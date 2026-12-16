import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  Layers,
  LayoutTemplate,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { HeroRadarStage } from '../components/landing/HeroRadarStage';
import { BrandLogo } from '../components/brand/BrandLogo';
import { MethodologyModal } from '../components/common/MethodologyModal';
import { TemplateThumbnail } from '../components/templates/TemplateThumbnail';
import { RESUME_TEMPLATES } from '../data/templates';
import './LandingPage.css';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Scan',
    desc: 'Upload your PDF or DOCX resume and optionally paste the role description you are targeting.',
    Icon: FileSearch,
  },
  {
    step: '02',
    title: 'Analyze',
    desc: 'Inspect parsing compatibility, standard section detection, formatting hygiene, skills, and keyword overlap.',
    Icon: SlidersHorizontal,
  },
  {
    step: '03',
    title: 'Improve',
    desc: 'Follow prioritized, concrete before-and-after edits and switch to parser-safe templates when needed.',
    Icon: Sparkles,
  },
];

const CAPABILITIES = [
  {
    title: 'Parsing Compatibility',
    desc: 'Detect image-only scans, layout tables, header traps, and file structure issues that confuse applicant tracking systems.',
    Icon: FileCheck2,
  },
  {
    title: 'Section & Hierarchy Detection',
    desc: 'Confirm that Contact, Summary, Experience, Skills, and Education headings map cleanly into standard candidate profiles.',
    Icon: Layers,
  },
  {
    title: 'Role Keyword Relevance',
    desc: 'Compare your resume copy against a specific job description to reveal authentic skill gaps without keyword stuffing.',
    Icon: Target,
  },
  {
    title: 'Transparent Methodology',
    desc: 'Every readiness dimension displays its exact weight and reasoning — never invented ATS approval promises.',
    Icon: Scale,
  },
];

export function LandingPage() {
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  return (
    <div className="rr-landing">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="rr-hero">
        <div className="rr-hero-bg" aria-hidden="true" />
        <div className="rr-container rr-hero-grid">
          <div className="rr-hero-copy rr-animate-in">
            <div className="rr-eyebrow-pill">
              <Sparkles size={13} />
              <span>Scan. Analyze. Improve.</span>
            </div>

            <h1 className="rr-hero-title">
              Make your resume ready for the next opportunity.
            </h1>

            <p className="rr-hero-desc">
              Analyze your resume, discover improvement opportunities and create a
              stronger application with ResumeRadar.
            </p>

            <div className="rr-hero-actions">
              <Link to="/analyzer" className="rr-btn rr-btn-primary rr-btn-lg">
                Analyze My Resume
                <ArrowRight size={17} />
              </Link>
              <Link to="/templates" className="rr-btn rr-btn-secondary rr-btn-lg">
                <LayoutTemplate size={16} />
                Explore Templates
              </Link>
            </div>

            <div className="rr-hero-trust">
              <div className="rr-hero-trust-item">
                <CheckCircle2 size={15} />
                <span>PDF &amp; DOCX ready</span>
              </div>
              <div className="rr-hero-trust-item">
                <CheckCircle2 size={15} />
                <span>Job-specific comparison</span>
              </div>
              <button
                type="button"
                className="rr-inline-link"
                onClick={() => setMethodologyOpen(true)}
              >
                <Scale size={14} />
                <span>View scoring methodology</span>
              </button>
            </div>
          </div>

          <div className="rr-hero-visual">
            <HeroRadarStage />
          </div>
        </div>
      </section>

      {/* Editorial Brand Strip */}
      <section className="rr-brand-strip">
        <div className="rr-container rr-brand-strip-inner">
          <BrandLogo variant="full" height={54} interactive={false} />
          <div className="rr-strip-metrics">
            <div>
              <span className="rr-strip-value">5 Dimensions</span>
              <span className="rr-strip-label">Weighted transparent rubric</span>
            </div>
            <div>
              <span className="rr-strip-value">PDF &amp; DOCX</span>
              <span className="rr-strip-label">Client validation &amp; structure check</span>
            </div>
            <div>
              <span className="rr-strip-value">4 Templates</span>
              <span className="rr-strip-label">Distinct editorial &amp; ATS-ready layouts</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="rr-section">
        <div className="rr-container">
          <div className="rr-section-head">
            <span className="rr-eyebrow">Workflow</span>
            <h2 className="rr-section-title">
              Clarity at every step of your application.
            </h2>
            <p className="rr-section-sub">
              Designed like a calm editorial workbench — remove formatting friction and
              highlight the impact recruiters look for.
            </p>
          </div>

          <div className="rr-steps-grid">
            {WORKFLOW_STEPS.map(({ step, title, desc, Icon }) => (
              <article key={step} className="rr-card rr-card-interactive rr-step-card">
                <div className="rr-step-top">
                  <span className="rr-step-num font-mono">{step}</span>
                  <div className="rr-icon-tile">
                    <Icon size={19} strokeWidth={1.75} />
                  </div>
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="rr-section rr-section-alt">
        <div className="rr-container">
          <div className="rr-section-head rr-section-head-split">
            <div>
              <span className="rr-eyebrow">Diagnostic Precision</span>
              <h2 className="rr-section-title">
                Inspect what actually matters to parsers and hiring teams.
              </h2>
            </div>
            <Link to="/results" className="rr-btn rr-btn-secondary">
              Inspect Sample Report
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="rr-cap-grid">
            {CAPABILITIES.map(({ title, desc, Icon }) => (
              <article key={title} className="rr-card rr-card-interactive rr-cap-card">
                <div className="rr-icon-tile">
                  <Icon size={20} strokeWidth={1.75} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Templates Preview */}
      <section className="rr-section">
        <div className="rr-container">
          <div className="rr-section-head rr-section-head-split">
            <div>
              <span className="rr-eyebrow">Editorial Templates</span>
              <h2 className="rr-section-title">
                Refined layouts engineered to parse cleanly.
              </h2>
            </div>
            <Link to="/templates" className="rr-btn rr-btn-secondary">
              Explore All Templates
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="rr-tpl-preview-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            {RESUME_TEMPLATES.map((tpl) => (
              <article key={tpl.id} className="rr-card rr-card-interactive rr-tpl-teaser">
                <div style={{ padding: '14px 14px 0' }}>
                  <TemplateThumbnail templateKey={tpl.key} size="lg" />
                </div>
                <div className="rr-tpl-teaser-body">
                  <div className="rr-tpl-teaser-top">
                    <h3>{tpl.name}</h3>
                    <span className={`rr-badge ${tpl.atsFriendly ? 'rr-badge-pass' : 'rr-badge-warn'}`}>
                      {tpl.atsFriendly ? 'ATS-Safe' : 'Sidebar + ATS'}
                    </span>
                  </div>
                  <p>{tpl.layout}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Transparency Pledge & CTA */}
      <section className="rr-section rr-section-cta">
        <div className="rr-container">
          <div className="rr-card-elevated rr-cta-panel">
            <div className="rr-cta-panel-copy">
              <span className="rr-eyebrow">
                <ShieldCheck size={14} /> Built on Honesty
              </span>
              <h2>No magic guarantees. Just sharper, cleaner resumes.</h2>
              <p>
                No tool can promise automatic ATS approval or guaranteed interviews.
                ResumeRadar gives you structured visibility into how your document parses,
                where key information is missing, and how to communicate your work more
                effectively.
              </p>
              <div className="rr-hero-actions">
                <Link to="/analyzer" className="rr-btn rr-btn-primary rr-btn-lg">
                  Start Analyzing Now
                  <ArrowRight size={17} />
                </Link>
                <Link to="/dashboard" className="rr-btn rr-btn-secondary rr-btn-lg">
                  Open Dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <MethodologyModal open={methodologyOpen} onClose={() => setMethodologyOpen(false)} />
    </div>
  );
}
