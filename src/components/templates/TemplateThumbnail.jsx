import { resolveTemplateKey } from '../../data/templates';
import './TemplateThumbnail.css';

/**
 * Accurate structural miniature preview for each of the 4 ResumeRadar layouts.
 * Visually mirrors the real geometry, header style, sidebar/column layout,
 * typography cues, and section hierarchy of each template — never generic boxes.
 *
 * Props:
 *   - templateKey: 'classic-professional' | 'experienced-professional' | 'technical-resume' | 'student-fresher'
 *   - size: 'sm' (editor switcher card) | 'lg' (Templates gallery card)
 */
export function TemplateThumbnail({ templateKey, size = 'lg' }) {
  const key = resolveTemplateKey(templateKey);
  const compact = size === 'sm';

  if (key === 'classic-professional') {
    return (
      <div
        className={`rr-thumb rr-thumb-${size} rr-thumb-classic`}
        aria-hidden="true"
        data-template-thumb="classic-professional"
      >
        <div className="rr-th-classic-head">
          <div className="rr-th-classic-name">{compact ? 'NAME' : 'CLAIRE HENDERSON'}</div>
          <div className="rr-th-classic-sub">{compact ? 'Title' : 'Director of Strategy & Operations'}</div>
          <div className="rr-th-classic-contact">
            {compact ? 'City • Email • LinkedIn' : 'Chicago, IL  •  email@example.com  •  linkedin.com/in/profile'}
          </div>
          <div className="rr-th-classic-double-rule" />
        </div>

        <div className="rr-th-body">
          <div className="rr-th-block">
            <div className="rr-th-classic-sec">PROFESSIONAL SUMMARY</div>
            <div className="rr-th-line w-95" />
            <div className="rr-th-line w-82" />
          </div>

          <div className="rr-th-block">
            <div className="rr-th-classic-sec">WORK EXPERIENCE</div>
            <div className="rr-th-row">
              <span className="rr-th-line strong w-55" />
              <span className="rr-th-line muted w-22" />
            </div>
            <div className="rr-th-bullet-line w-90" />
            <div className="rr-th-bullet-line w-78" />
            {!compact && (
              <>
                <div className="rr-th-row" style={{ marginTop: 4 }}>
                  <span className="rr-th-line strong w-48" />
                  <span className="rr-th-line muted w-22" />
                </div>
                <div className="rr-th-bullet-line w-85" />
              </>
            )}
          </div>

          <div className="rr-th-block">
            <div className="rr-th-classic-sec">EDUCATION</div>
            <div className="rr-th-row">
              <span className="rr-th-line strong w-60" />
              <span className="rr-th-line muted w-18" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (key === 'experienced-professional') {
    // Modern Minimal — true asymmetric 2-column tinted sidebar + crisp white main narrative
    return (
      <div
        className={`rr-thumb rr-thumb-${size} rr-thumb-modern`}
        aria-hidden="true"
        data-template-thumb="experienced-professional"
      >
        <div className="rr-th-modern-grid">
          <div className="rr-th-modern-side">
            <div className="rr-th-modern-monogram">SA</div>
            <div className="rr-th-modern-side-sec">CONTACT</div>
            <div className="rr-th-line w-85" />
            <div className="rr-th-line w-75" />
            <div className="rr-th-line w-65" />

            <div className="rr-th-modern-side-sec" style={{ marginTop: compact ? 5 : 8 }}>
              SKILLS
            </div>
            <div className="rr-th-modern-pills">
              <span />
              <span />
              <span />
              {!compact && <span />}
            </div>

            <div className="rr-th-modern-side-sec" style={{ marginTop: compact ? 5 : 8 }}>
              EDUCATION
            </div>
            <div className="rr-th-line strong w-90" />
            <div className="rr-th-line muted w-70" />
          </div>

          <div className="rr-th-modern-main">
            <div className="rr-th-modern-name">{compact ? 'Sofia A.' : 'Sofia Alvarez'}</div>
            <div className="rr-th-modern-role">{compact ? 'Product Lead' : 'Lead Product Designer'}</div>
            <div className="rr-th-modern-accent-bar" />

            <div className="rr-th-block" style={{ marginTop: compact ? 4 : 7 }}>
              <div className="rr-th-modern-sec">PROFILE</div>
              <div className="rr-th-line w-95" />
              <div className="rr-th-line w-80" />
            </div>

            <div className="rr-th-block">
              <div className="rr-th-modern-sec">EXPERIENCE</div>
              <div className="rr-th-modern-timeline">
                <div className="rr-th-row">
                  <span className="rr-th-line strong w-55" />
                  <span className="rr-th-line muted w-22" />
                </div>
                <div className="rr-th-line w-92" />
                <div className="rr-th-line w-84" />
                {!compact && (
                  <>
                    <div className="rr-th-row" style={{ marginTop: 4 }}>
                      <span className="rr-th-line strong w-50" />
                      <span className="rr-th-line muted w-22" />
                    </div>
                    <div className="rr-th-line w-88" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (key === 'technical-resume') {
    // Tech Professional — Dark slate banner header + monospace link bar + skills chips + project cards
    return (
      <div
        className={`rr-thumb rr-thumb-${size} rr-thumb-tech`}
        aria-hidden="true"
        data-template-thumb="technical-resume"
      >
        <div className="rr-th-tech-banner">
          <div className="rr-th-tech-name">{compact ? 'MARCUS C.' : 'MARCUS CHEN'}</div>
          <div className="rr-th-tech-role">
            {compact ? 'Full-Stack Eng' : 'Senior Full-Stack & Systems Engineer'}
          </div>
          <div className="rr-th-tech-links">
            <span>github.com/dev</span>
            {!compact && <span>portfolio.dev</span>}
            <span>email@dev</span>
          </div>
        </div>

        <div className="rr-th-tech-body">
          <div className="rr-th-block">
            <div className="rr-th-tech-sec">TECHNICAL SKILLS</div>
            <div className="rr-th-tech-chips">
              <span>TS</span>
              <span>Go</span>
              <span>React</span>
              <span>SQL</span>
              {!compact && <span>AWS</span>}
              {!compact && <span>Docker</span>}
            </div>
          </div>

          <div className="rr-th-block">
            <div className="rr-th-tech-sec">PROJECTS</div>
            <div className="rr-th-tech-card">
              <div className="rr-th-row">
                <span className="rr-th-line strong w-50" />
                <span className="rr-th-tech-tag">Go / SQL</span>
              </div>
              <div className="rr-th-line w-90" />
            </div>
          </div>

          <div className="rr-th-block">
            <div className="rr-th-tech-sec">EXPERIENCE</div>
            <div className="rr-th-row">
              <span className="rr-th-line strong w-55" />
              <span className="rr-th-tech-date">2023–Now</span>
            </div>
            <div className="rr-th-bullet-line w-92" />
            {!compact && <div className="rr-th-bullet-line w-78" />}
          </div>
        </div>
      </div>
    );
  }

  // Graduate Starter ('student-fresher') — Split header + highlighted top Education card + Projects/Internships
  return (
    <div
      className={`rr-thumb rr-thumb-${size} rr-thumb-graduate`}
      aria-hidden="true"
      data-template-thumb="student-fresher"
    >
      <div className="rr-th-grad-head">
        <div>
          <div className="rr-th-grad-name">{compact ? 'Daniel O.' : 'Daniel Okafor'}</div>
          <div className="rr-th-grad-role">{compact ? 'CS Graduate' : 'B.S. Computer Science Candidate'}</div>
        </div>
        <div className="rr-th-grad-contact">
          <div>{compact ? 'Boston' : 'Boston, MA'}</div>
          <div>{compact ? 'github' : 'github.com/dokafor'}</div>
        </div>
      </div>

      <div className="rr-th-grad-body">
        <div className="rr-th-grad-edu-box">
          <div className="rr-th-grad-edu-label">EDUCATION</div>
          <div className="rr-th-row">
            <span className="rr-th-line strong w-62" />
            <span className="rr-th-line muted w-22" />
          </div>
          <div className="rr-th-line w-85" />
        </div>

        <div className="rr-th-block">
          <div className="rr-th-grad-sec">PROJECTS</div>
          <div className="rr-th-row">
            <span className="rr-th-line strong w-52" />
            <span className="rr-th-line muted w-25" />
          </div>
          <div className="rr-th-bullet-line w-92" />
        </div>

        <div className="rr-th-block">
          <div className="rr-th-grad-sec">INTERNSHIPS &amp; SKILLS</div>
          <div className="rr-th-row">
            <span className="rr-th-line strong w-55" />
            <span className="rr-th-line muted w-20" />
          </div>
          {!compact && <div className="rr-th-bullet-line w-84" />}
          <div className="rr-th-grad-chips">
            <span />
            <span />
            <span />
            {!compact && <span />}
          </div>
        </div>
      </div>
    </div>
  );
}
