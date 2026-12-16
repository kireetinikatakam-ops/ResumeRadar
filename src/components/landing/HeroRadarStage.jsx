import { useState } from 'react';
import { CheckCircle2, FileCheck2, Radar, Sparkles } from 'lucide-react';
import './HeroRadarStage.css';

/**
 * Subtle 2.5D Interactive Visual Stage for the Landing Page
 * Features a floating resume document illustration, animated champagne-gold
 * radar scanning rings, depth lighting, and gentle parallax tilt.
 */
export function HeroRadarStage() {
  const [tilt, setTilt] = useState({ rx: 6, ry: -8 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((6 - py * 10).toFixed(2)),
      ry: Number((-8 + px * 12).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 6, ry: -8 });
  };

  return (
    <div
      className="rr-radar-stage"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Interactive illustration of ResumeRadar scanning a resume document"
    >
      {/* Ambient warm champagne spotlight */}
      <div className="rr-radar-glow" aria-hidden="true" />

      {/* Concentric champagne-gold radar rings */}
      <div className="rr-radar-rings" aria-hidden="true">
        <span className="rr-ring rr-ring-1" />
        <span className="rr-ring rr-ring-2" />
        <span className="rr-ring rr-ring-3" />
        <span className="rr-ring-pulse rr-pulse-1" />
        <span className="rr-ring-pulse rr-pulse-2" />
        <div className="rr-radar-sweep" />
      </div>

      {/* 2.5D Floating Resume Document Sheet */}
      <div
        className="rr-doc-wrapper"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <div className="rr-doc-sheet">
          {/* Subtle animated gold scan beam */}
          <div className="rr-scan-beam" aria-hidden="true" />

          {/* Document Header */}
          <div className="rr-doc-head">
            <div className="rr-doc-avatar" />
            <div className="rr-doc-title-group">
              <div className="rr-doc-name">Elena Vance</div>
              <div className="rr-doc-role">Senior Frontend &amp; Systems Engineer</div>
              <div className="rr-doc-meta">San Francisco, CA • PDF Text Layer Verified</div>
            </div>
          </div>

          <div className="rr-doc-rule" />

          {/* Document Sections */}
          <div className="rr-doc-section">
            <div className="rr-doc-section-label">
              <span>EXPERIENCE</span>
              <span className="rr-doc-check-tag">Detected</span>
            </div>
            <div className="rr-doc-line rr-doc-line-strong" style={{ width: '78%' }} />
            <div className="rr-doc-line" style={{ width: '94%' }} />
            <div className="rr-doc-line" style={{ width: '86%' }} />
          </div>

          <div className="rr-doc-section">
            <div className="rr-doc-section-label">
              <span>SKILLS &amp; STACK</span>
              <span className="rr-doc-check-tag">12 Terms</span>
            </div>
            <div className="rr-doc-pills">
              <span>React</span>
              <span>TypeScript</span>
              <span>Design Systems</span>
              <span>WCAG 2.1</span>
              <span>Core Web Vitals</span>
            </div>
          </div>

          <div className="rr-doc-section">
            <div className="rr-doc-section-label">
              <span>EDUCATION</span>
              <span className="rr-doc-check-tag">Verified</span>
            </div>
            <div className="rr-doc-line" style={{ width: '68%' }} />
          </div>
        </div>
      </div>

      {/* Floating 2.5D Signal Chips */}
      <div className="rr-float-chip rr-chip-top">
        <FileCheck2 size={15} />
        <div>
          <div className="rr-chip-title">Parsing Compatibility</div>
          <div className="rr-chip-sub">Single-column • Selectable text</div>
        </div>
      </div>

      <div className="rr-float-chip rr-chip-bottom-left">
        <CheckCircle2 size={15} />
        <div>
          <div className="rr-chip-title">5 Core Sections Found</div>
          <div className="rr-chip-sub">Standard ATS-friendly headings</div>
        </div>
      </div>

      <div className="rr-float-chip rr-chip-bottom-right">
        <Radar size={15} />
        <div>
          <div className="rr-chip-title">4 Actionable Edits</div>
          <div className="rr-chip-sub">
            <Sparkles size={11} style={{ display: 'inline', marginRight: 3 }} />
            Role-aligned suggestions
          </div>
        </div>
      </div>
    </div>
  );
}
