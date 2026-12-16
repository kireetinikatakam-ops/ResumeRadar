import { DEFAULT_SECTION_ORDER, SECTION_TITLES } from '../../data/defaultResumeDraft';
import { getTemplateByKey, resolveTemplateKey } from '../../data/templates';

/**
 * Live Multi-Layout Resume Preview
 * Renders 4 genuinely distinct visual layouts:
 *   1. classic-professional      — Classic Professional (Centered serif corporate single-column)
 *   2. experienced-professional  — Modern Minimal (Asymmetric 2-column sidebar + optional ATS-safe single-column preview)
 *   3. technical-resume          — Tech Professional (Dark dev banner, prominent GitHub/portfolio strip, skill chips & project cards)
 *   4. student-fresher           — Graduate Starter (Split header, highlighted Education card upfront, Projects & Internships)
 */
export function ResumeLivePreview({
  draft,
  templateKey = 'classic-professional',
  atsSafePreview = false,
}) {
  const resolvedKey = resolveTemplateKey(templateKey);
  const templateMeta = getTemplateByKey(resolvedKey);
  const contact = draft?.contact || {};
  const fullName = contact.fullName?.trim() || 'Your Name';
  const headline = contact.headline?.trim() || '';

  const contactParts = [
    contact.location,
    contact.email,
    contact.phone,
    contact.linkedin,
    contact.github,
    contact.portfolio,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean);

  const initials =
    fullName
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'YN';

  const orderedSections = (
    draft?.sectionOrder?.length ? draft.sectionOrder : templateMeta.defaultOrder || DEFAULT_SECTION_ORDER
  ).filter((k) => SECTION_TITLES[k]);

  const summaryText = draft?.summary?.trim() || '';
  const experienceItems = (draft?.experience || []).filter(
    (e) => e.role?.trim() || e.company?.trim()
  );
  const educationItems = (draft?.education || []).filter(
    (e) => e.degree?.trim() || e.institution?.trim()
  );
  const skillItems = (draft?.skills || []).map((s) => s.trim()).filter(Boolean);
  const projectItems = (draft?.projects || []).filter(
    (p) => p.name?.trim() || p.description?.trim()
  );
  const certItems = (draft?.certifications || []).filter((c) => c.name?.trim());
  const achievementItems = (draft?.achievements || []).map((a) => a.trim()).filter(Boolean);

  const hasAnySectionContent = Boolean(
    summaryText ||
      experienceItems.length ||
      educationItems.length ||
      skillItems.length ||
      projectItems.length ||
      certItems.length ||
      achievementItems.length
  );

  const emptyHint = (
    <p className="rr-paper-empty-hint">
      Your resume is blank. Add your summary, experience, education, or skills on the left to build it live.
    </p>
  );

  const sectionLabelFor = (key) => {
    if (resolvedKey === 'student-fresher' && key === 'experience') {
      return 'Experience & Internships';
    }
    if (resolvedKey === 'experienced-professional' && key === 'summary') {
      return 'Profile';
    }
    return SECTION_TITLES[key];
  };

  // Shared section renderers customized per layout
  const renderSection = (key, variant = resolvedKey) => {
    if (key === 'summary') {
      if (!summaryText) return null;
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          <p className="rr-paper-text">{summaryText}</p>
        </section>
      );
    }

    if (key === 'experience') {
      if (!experienceItems.length) return null;
      const isTimeline = variant === 'modern-sidebar';
      const isTech = variant === 'technical-resume';
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          <div className={isTimeline ? 'rr-modern-timeline' : undefined}>
            {experienceItems.map((exp, idx) => (
              <div
                key={exp.id || idx}
                className={`rr-paper-entry ${isTimeline ? 'rr-modern-timeline-item' : ''}`}
              >
                <div className="rr-paper-row">
                  <strong>
                    {exp.role?.trim()}
                    {exp.role?.trim() && exp.company?.trim() ? ' — ' : ''}
                    {exp.company?.trim()}
                  </strong>
                  {exp.dates?.trim() && (
                    <span className={isTech ? 'rr-tech-date-badge' : 'rr-paper-dates'}>
                      {exp.dates}
                    </span>
                  )}
                </div>
                {exp.location?.trim() && (
                  <div className="rr-paper-sub">{exp.location}</div>
                )}
                {(exp.bullets || []).filter((b) => b?.trim()).length > 0 && (
                  <ul className="rr-paper-bullets">
                    {(exp.bullets || [])
                      .filter((b) => b?.trim())
                      .map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'education') {
      if (!educationItems.length) return null;
      const isGradHighlight = variant === 'student-fresher';
      return (
        <section
          key={key}
          className={`rr-paper-section ${isGradHighlight ? 'rr-grad-edu-highlight' : ''}`}
        >
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          {educationItems.map((edu, idx) => (
            <div key={edu.id || idx} className="rr-paper-entry">
              <div className="rr-paper-row">
                <strong>
                  {edu.degree?.trim()}
                  {edu.degree?.trim() && edu.institution?.trim() ? ' — ' : ''}
                  {edu.institution?.trim()}
                </strong>
                {edu.dates?.trim() && (
                  <span className="rr-paper-dates">{edu.dates}</span>
                )}
              </div>
              {edu.details?.trim() && (
                <div className="rr-paper-text rr-paper-edu-details">{edu.details}</div>
              )}
            </div>
          ))}
        </section>
      );
    }

    if (key === 'skills') {
      if (!skillItems.length) return null;
      if (variant === 'technical-resume') {
        return (
          <section key={key} className="rr-paper-section">
            <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
            <div className="rr-tech-skill-grid">
              {skillItems.map((skill) => (
                <span key={skill} className="rr-tech-skill-chip">
                  {skill}
                </span>
              ))}
            </div>
          </section>
        );
      }
      if (variant === 'student-fresher') {
        return (
          <section key={key} className="rr-paper-section">
            <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
            <div className="rr-grad-skill-grid">
              {skillItems.map((skill) => (
                <span key={skill} className="rr-grad-skill-chip">
                  {skill}
                </span>
              ))}
            </div>
          </section>
        );
      }
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          <p className="rr-paper-text">{skillItems.join('  •  ')}</p>
        </section>
      );
    }

    if (key === 'projects') {
      if (!projectItems.length) return null;
      const isTech = variant === 'technical-resume';
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          <div className={isTech ? 'rr-tech-projects-stack' : undefined}>
            {projectItems.map((proj, idx) => (
              <div
                key={proj.id || idx}
                className={isTech ? 'rr-tech-project-card' : 'rr-paper-entry'}
              >
                <div className="rr-paper-row">
                  <div className="rr-tech-proj-title-wrap">
                    <strong>{proj.name?.trim()}</strong>
                    {proj.tech?.trim() &&
                      (isTech ? (
                        <span className="rr-tech-stack-tag">{proj.tech.trim()}</span>
                      ) : (
                        <span className="rr-paper-sub-inline"> ({proj.tech.trim()})</span>
                      ))}
                  </div>
                  {proj.link?.trim() && (
                    <span className={isTech ? 'rr-tech-link-inline' : 'rr-paper-dates'}>
                      {proj.link}
                    </span>
                  )}
                </div>
                {proj.description?.trim() &&
                  (isTech ? (
                    <p className="rr-paper-text rr-tech-proj-desc">{proj.description}</p>
                  ) : (
                    <ul className="rr-paper-bullets">
                      <li>{proj.description}</li>
                    </ul>
                  ))}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'certifications') {
      if (!certItems.length) return null;
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          {certItems.map((cert, idx) => (
            <div key={cert.id || idx} className="rr-paper-row rr-paper-cert-row">
              <span>
                <strong>{cert.name}</strong>
                {cert.issuer?.trim() ? ` — ${cert.issuer.trim()}` : ''}
              </span>
              {cert.date?.trim() && (
                <span className="rr-paper-dates">{cert.date}</span>
              )}
            </div>
          ))}
        </section>
      );
    }

    if (key === 'achievements') {
      if (!achievementItems.length) return null;
      return (
        <section key={key} className="rr-paper-section">
          <h3 className="rr-paper-sec-title">{sectionLabelFor(key)}</h3>
          <ul className="rr-paper-bullets">
            {achievementItems.map((ach, idx) => (
              <li key={idx}>{ach}</li>
            ))}
          </ul>
        </section>
      );
    }

    return null;
  };

  // =========================================================================
  // LAYOUT 2: MODERN MINIMAL (True 2-Column Sidebar Layout)
  // =========================================================================
  if (resolvedKey === 'experienced-professional' && !atsSafePreview) {
    const sidebarKeys = new Set(['skills', 'education', 'certifications']);
    const mainSectionKeys = orderedSections.filter((k) => !sidebarKeys.has(k));
    const orderedSidebarKeys = orderedSections.filter((k) => sidebarKeys.has(k));

    const contactRows = [
      { label: 'Location', value: contact.location?.trim() },
      { label: 'Email', value: contact.email?.trim() },
      { label: 'Phone', value: contact.phone?.trim() },
      { label: 'LinkedIn', value: contact.linkedin?.trim() },
      { label: 'GitHub', value: contact.github?.trim() },
      { label: 'Portfolio', value: contact.portfolio?.trim() },
    ].filter((row) => row.value);

    return (
      <div
        className="rr-paper-preview rr-paper-tpl-modern-minimal"
        data-template-preview="experienced-professional"
        data-layout-mode="sidebar"
        aria-label="Live Modern Minimal sidebar resume preview"
      >
        <div className="rr-modern-grid">
          {/* Left Tinted Sidebar */}
          <aside className="rr-modern-sidebar">
            <div className="rr-modern-monogram" aria-hidden="true">
              {initials}
            </div>

            {contactRows.length > 0 && (
              <section className="rr-modern-side-sec">
                <h3 className="rr-modern-side-title">Contact</h3>
                <div className="rr-modern-contact-list">
                  {contactRows.map((row) => (
                    <div key={row.label} className="rr-modern-contact-item">
                      <span className="rr-modern-contact-label">{row.label}</span>
                      <span className="rr-modern-contact-val">{row.value}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {orderedSidebarKeys.map((sKey) => {
              if (sKey === 'skills' && skillItems.length > 0) {
                return (
                  <section key={sKey} className="rr-modern-side-sec">
                    <h3 className="rr-modern-side-title">Skills</h3>
                    <div className="rr-modern-skill-tags">
                      {skillItems.map((skill) => (
                        <span key={skill} className="rr-modern-skill-tag">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                );
              }
              if (sKey === 'education' && educationItems.length > 0) {
                return (
                  <section key={sKey} className="rr-modern-side-sec">
                    <h3 className="rr-modern-side-title">Education</h3>
                    <div className="rr-modern-side-stack">
                      {educationItems.map((edu, idx) => (
                        <div key={edu.id || idx} className="rr-modern-side-entry">
                          <strong>{edu.degree?.trim()}</strong>
                          {edu.institution?.trim() && (
                            <div className="rr-modern-side-muted">{edu.institution.trim()}</div>
                          )}
                          {edu.dates?.trim() && (
                            <div className="rr-modern-side-date">{edu.dates.trim()}</div>
                          )}
                          {edu.details?.trim() && (
                            <div className="rr-modern-side-detail">{edu.details.trim()}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              }
              if (sKey === 'certifications' && certItems.length > 0) {
                return (
                  <section key={sKey} className="rr-modern-side-sec">
                    <h3 className="rr-modern-side-title">Certifications</h3>
                    <div className="rr-modern-side-stack">
                      {certItems.map((cert, idx) => (
                        <div key={cert.id || idx} className="rr-modern-side-entry">
                          <strong>{cert.name}</strong>
                          {(cert.issuer?.trim() || cert.date?.trim()) && (
                            <div className="rr-modern-side-muted">
                              {[cert.issuer?.trim(), cert.date?.trim()].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              }
              return null;
            })}
          </aside>

          {/* Right Wide Main Narrative Column */}
          <div className="rr-modern-main">
            <header className="rr-modern-header">
              <div className="rr-paper-name">{fullName}</div>
              {headline && <div className="rr-paper-headline">{headline}</div>}
              <div className="rr-modern-accent-rule" />
            </header>

            <div className="rr-paper-body">
              {!hasAnySectionContent && emptyHint}
              {mainSectionKeys.map((key) => renderSection(key, 'modern-sidebar'))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYOUT 3: TECH PROFESSIONAL (Developer Banner + Skills & Projects Priority)
  // =========================================================================
  if (resolvedKey === 'technical-resume') {
    const devLinks = [
      { key: 'github', label: 'GitHub', value: contact.github?.trim(), primary: true },
      { key: 'portfolio', label: 'Portfolio', value: contact.portfolio?.trim(), primary: true },
      { key: 'linkedin', label: 'LinkedIn', value: contact.linkedin?.trim(), primary: false },
      { key: 'email', label: 'Email', value: contact.email?.trim(), primary: false },
      { key: 'phone', label: 'Phone', value: contact.phone?.trim(), primary: false },
      { key: 'location', label: 'Location', value: contact.location?.trim(), primary: false },
    ].filter((item) => item.value);

    return (
      <div
        className="rr-paper-preview rr-paper-tpl-technical-resume"
        data-template-preview="technical-resume"
        data-layout-mode="single-column"
        aria-label="Live Tech Professional resume preview"
      >
        <header className="rr-tech-banner">
          <div className="rr-tech-banner-top">
            <div className="rr-paper-name">{fullName}</div>
            {headline && <div className="rr-paper-headline">{headline}</div>}
          </div>
          {devLinks.length > 0 && (
            <div className="rr-tech-link-strip">
              {devLinks.map((item) => (
                <span
                  key={item.key}
                  className={`rr-tech-link-pill ${item.primary ? 'primary' : ''}`}
                >
                  <span className="rr-tech-link-key">{item.label}:</span> {item.value}
                </span>
              ))}
            </div>
          )}
        </header>

        <div className="rr-tech-body rr-paper-body">
          {!hasAnySectionContent && emptyHint}
          {orderedSections.map((key) => renderSection(key, 'technical-resume'))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYOUT 4: GRADUATE STARTER (Split Header + Top Education Highlight)
  // =========================================================================
  if (resolvedKey === 'student-fresher') {
    const rightContactLines = [
      [contact.location?.trim(), contact.phone?.trim()].filter(Boolean).join('  •  '),
      contact.email?.trim(),
      [contact.github?.trim(), contact.linkedin?.trim(), contact.portfolio?.trim()]
        .filter(Boolean)
        .join('  •  '),
    ].filter(Boolean);

    return (
      <div
        className="rr-paper-preview rr-paper-tpl-student-fresher"
        data-template-preview="student-fresher"
        data-layout-mode="single-column"
        aria-label="Live Graduate Starter resume preview"
      >
        <header className="rr-grad-header">
          <div className="rr-grad-header-left">
            <div className="rr-paper-name">{fullName}</div>
            {headline && <div className="rr-paper-headline">{headline}</div>}
          </div>
          {rightContactLines.length > 0 && (
            <div className="rr-grad-header-right">
              {rightContactLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </header>

        <div className="rr-paper-body">
          {!hasAnySectionContent && emptyHint}
          {orderedSections.map((key) => renderSection(key, 'student-fresher'))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYOUT 1: CLASSIC PROFESSIONAL (or Modern Minimal ATS-Safe Single-Column Mode)
  // =========================================================================
  const isModernAts = resolvedKey === 'experienced-professional' && atsSafePreview;

  return (
    <div
      className={`rr-paper-preview ${
        isModernAts ? 'rr-paper-tpl-modern-ats' : 'rr-paper-tpl-classic-professional'
      }`}
      data-template-preview={resolvedKey}
      data-layout-mode={isModernAts ? 'ats-single-column' : 'single-column'}
      aria-label={`Live ${templateMeta.name} resume preview`}
    >
      <header className="rr-paper-header">
        <div className="rr-paper-name">{fullName}</div>
        {headline && <div className="rr-paper-headline">{headline}</div>}
        {contactParts.length > 0 && (
          <div className="rr-paper-contact">{contactParts.join('  •  ')}</div>
        )}
      </header>

      <div className="rr-paper-body">
        {!hasAnySectionContent && emptyHint}
        {orderedSections.map((key) => renderSection(key, resolvedKey))}
      </div>
    </div>
  );
}
