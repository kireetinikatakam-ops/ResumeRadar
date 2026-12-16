/**
 * Builds an editable structured Resume Document draft from:
 *   1. Previously saved `resume.contentJson` (persisted per resume in Supabase or Demo Mode), or
 *   2. Linked Python analysis report's extracted sections/contact/skills (strictly matching this resume), or
 *   3. A clean, empty blank resume structure (ONLY carrying the user's own profile name/email/location if present — NEVER fabricated experience, education, skills, or sample personas).
 */

export const DEFAULT_SECTION_ORDER = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'achievements',
];

export const SECTION_TITLES = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Technical Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
};

const NON_ROLE_LABELS = new Set([
  'general structural readiness check',
  'general application',
  'general resume',
  'custom target role',
  'ocr required before matching',
]);

const SECTION_HEADING_EXCLUSIONS = new Set([
  'career profile',
  'professional summary',
  'executive summary',
  'career summary',
  'work experience',
  'professional experience',
  'career history',
  'employment history',
  'technical skills',
  'core competencies',
  'tech stack',
  'academic background',
  'academic qualifications',
  'key projects',
  'selected projects',
  'contact information',
  'personal details',
  'honors awards',
  'summer internships',
  'licenses certifications',
]);

function extractCandidateName(analysisReport, fallbackName) {
  const raw = analysisReport?.extraction?.rawText || '';
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 6);

  for (const line of lines) {
    if (
      line.includes('@') ||
      /linkedin\.com|github\.com|http/i.test(line) ||
      /\d{3}/.test(line) ||
      line.length > 48
    ) {
      continue;
    }
    const words = line.split(/\s+/).filter((w) => /^[A-Za-z.'-]+$/.test(w));
    const normalized = words.join(' ').toLowerCase();
    if (words.length >= 2 && words.length <= 4 && !SECTION_HEADING_EXCLUSIONS.has(normalized)) {
      return words.join(' ');
    }
  }
  return fallbackName || '';
}

function cleanHeadline(candidate) {
  const trimmed = (candidate || '').trim();
  if (!trimmed || NON_ROLE_LABELS.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

/**
 * Creates a genuinely blank resume draft.
 * Only optionally fills contact name/email/location/headline from the user's own
 * saved profile — never fabricates experience, education, skills, projects,
 * certifications, achievements, or sample contact handles.
 */
export function createEmptyResumeDraft(profile = null) {
  return {
    contact: {
      fullName: (profile?.fullName || '').trim(),
      headline: cleanHeadline(profile?.headline),
      email: (profile?.email || '').trim(),
      phone: '',
      location: (profile?.location || '').trim(),
      linkedin: '',
      github: '',
      portfolio: '',
    },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    achievements: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  };
}

export function createInitialResumeDraft({ resume, analysisReport, profile }) {
  // 1. Persisted resume editor JSON (highest priority — survives refresh & re-login)
  if (resume?.contentJson && typeof resume.contentJson === 'object') {
    return {
      contact: {
        fullName: '',
        headline: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        github: '',
        portfolio: '',
        ...(resume.contentJson.contact || {}),
      },
      summary: resume.contentJson.summary || '',
      experience: Array.isArray(resume.contentJson.experience)
        ? resume.contentJson.experience
        : [],
      education: Array.isArray(resume.contentJson.education)
        ? resume.contentJson.education
        : [],
      skills: Array.isArray(resume.contentJson.skills) ? resume.contentJson.skills : [],
      projects: Array.isArray(resume.contentJson.projects)
        ? resume.contentJson.projects
        : [],
      certifications: Array.isArray(resume.contentJson.certifications)
        ? resume.contentJson.certifications
        : [],
      achievements: Array.isArray(resume.contentJson.achievements)
        ? resume.contentJson.achievements
        : [],
      sectionOrder:
        Array.isArray(resume.contentJson.sectionOrder) &&
        resume.contentJson.sectionOrder.length > 0
          ? resume.contentJson.sectionOrder
          : [...DEFAULT_SECTION_ORDER],
    };
  }

  // 2. Real Python analysis report strictly linked to THIS resume
  if (
    resume &&
    analysisReport &&
    analysisReport.analysisMode === 'python_engine' &&
    !analysisReport.needsOcr &&
    analysisReport.resumeId === resume.id
  ) {
    const contact = analysisReport.contactDetails || {};
    const sections = analysisReport.sectionDetection || [];
    const getSec = (id) => sections.find((s) => s.id === id && s.detected);

    const summarySec = getSec('summary');
    const expSec = getSec('experience');
    const eduSec = getSec('education');
    const projSec = getSec('projects');
    const certSec = getSec('certifications');
    const achSec = getSec('achievements');

    const extractedSkills =
      analysisReport.skillsIdentified?.allSkills ||
      analysisReport.skillsIdentified?.technical ||
      [];

    const expLines = (expSec?.contentLines || [])
      .map((ln) => ln.replace(/^[•\-–—*]\s*/, '').trim())
      .filter(Boolean);

    let parsedRole = cleanHeadline(resume?.targetRole) || 'Experience Entry';
    let parsedCompany = '';
    let parsedDates = '';
    let expBullets = expLines;

    if (expLines.length > 0) {
      const firstLine = expLines[0];
      const headerMatch = firstLine.match(/^(.+?)\s*[—–-]\s*(.+?)(?:\s*\(([^)]+)\))?$/);
      if (headerMatch && firstLine.length < 110) {
        parsedRole = headerMatch[1].trim();
        parsedCompany = headerMatch[2].trim();
        parsedDates = (headerMatch[3] || '').trim();
        expBullets = expLines.slice(1);
      }
    }

    const experience =
      expLines.length > 0
        ? [
            {
              id: 'exp-extracted-1',
              role: parsedRole,
              company: parsedCompany,
              location: contact.location || '',
              dates: parsedDates,
              bullets: expBullets.slice(0, 8),
            },
          ]
        : [];

    const eduLines = eduSec?.contentLines || [];
    const education =
      eduLines.length > 0
        ? [
            {
              id: 'edu-extracted-1',
              degree: eduLines[0],
              institution: eduLines[1] || '',
              dates: '',
              details: eduLines.slice(2).join(' '),
            },
          ]
        : [];

    const projLines = (projSec?.contentLines || [])
      .map((ln) => ln.replace(/^[•\-–—*]\s*/, '').trim())
      .filter(Boolean);
    const projects = projLines.slice(0, 4).map((line, i) => ({
      id: `proj-ext-${i + 1}`,
      name: line.split(':')[0]?.slice(0, 60) || `Project ${i + 1}`,
      tech: '',
      link: '',
      description: line.includes(':') ? line.split(':').slice(1).join(':').trim() : line,
    }));

    const certLines = (certSec?.contentLines || [])
      .map((ln) => ln.replace(/^[•\-–—*]\s*/, '').trim())
      .filter(Boolean);
    const certifications = certLines.slice(0, 5).map((line, i) => ({
      id: `cert-ext-${i + 1}`,
      name: line,
      issuer: '',
      date: '',
    }));

    const achLines = (achSec?.contentLines || [])
      .map((ln) => ln.replace(/^[•\-–—*]\s*/, '').trim())
      .filter(Boolean);

    const candidateName = extractCandidateName(analysisReport, profile?.fullName);
    const inferredHeadline =
      cleanHeadline(resume?.targetRole) ||
      cleanHeadline(parsedRole !== 'Experience Entry' ? parsedRole : '') ||
      '';

    return {
      contact: {
        fullName: candidateName,
        headline: inferredHeadline,
        email: contact.email || '',
        phone: contact.phone || '',
        location: contact.location || '',
        linkedin: contact.linkedin || '',
        github: contact.github || '',
        portfolio: contact.portfolio || '',
      },
      summary: summarySec?.content || '',
      experience,
      education,
      skills: extractedSkills,
      projects,
      certifications,
      achievements: achLines.slice(0, 6),
      sectionOrder: [...DEFAULT_SECTION_ORDER],
    };
  }

  // 3. Clean blank draft — never auto-generate a completed personal resume
  return createEmptyResumeDraft(profile);
}
