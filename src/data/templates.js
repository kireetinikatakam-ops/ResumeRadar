/**
 * ResumeRadar Unified 4-Template System
 *
 * Single source of truth for:
 *   1. Classic Professional  (key: 'classic-professional')
 *   2. Modern Minimal        (key: 'experienced-professional' — sidebar layout + ATS-safe single-column export)
 *   3. Tech Professional     (key: 'technical-resume')
 *   4. Graduate Starter      (key: 'student-fresher')
 *
 * Note: Persistence keys align directly with PostgreSQL `chk_resumes_template_key`
 * so Supabase RLS persistence and existing user resumes stay 100% compatible.
 * Sample preview drafts below are used ONLY as illustrative layout previews inside
 * the Template Gallery when a user has no resume yet — selecting or switching a
 * template NEVER inserts sample/fictional content into any user resume.
 */

export const RESUME_TEMPLATES = [
  {
    id: 'tpl-classic-professional',
    key: 'classic-professional',
    name: 'Classic Professional',
    category: 'Corporate & Traditional',
    layout: 'Single-Column Corporate Serif',
    density: 'Formal & Balanced',
    tagline: 'Centered serif masthead, double divider rule, and traditional executive hierarchy.',
    recommendedFor: ['Corporate & Finance', 'Operations & Consulting', 'Management & Legal'],
    atsFriendly: true,
    atsBadge: 'ATS-Safe Single-Column',
    atsWarning: null,
    supportsAtsSafeToggle: false,
    accentHex: '#9A7B4F',
    defaultOrder: [
      'summary',
      'experience',
      'education',
      'skills',
      'projects',
      'certifications',
      'achievements',
    ],
    atsNotes: [
      'Pure single-column top-to-bottom linear reading flow',
      'Traditional serif typography with high-contrast corporate hierarchy',
      'Standard semantic section headings with right-aligned tab dates',
    ],
    preview: {
      name: 'CLAIRE HENDERSON',
      role: 'Senior Strategy & Operations Director',
      contact: 'Chicago, IL  •  claire.henderson@example.com  •  linkedin.com/in/clairehenderson',
      summary:
        'Operations and strategy leader with 9+ years scaling enterprise B2B programs, optimizing P&L performance, and guiding cross-functional teams.',
      experience: [
        {
          role: 'Director of Business Operations',
          company: 'Alderbrook Advisory Group',
          dates: 'Mar 2022 – Present',
          bullets: [
            'Directed regional operations across 4 offices, lifting annual operating margin by 6.4%.',
            'Standardized quarterly executive reporting and budget forecasting for 14 business units.',
          ],
        },
      ],
      skills: ['Strategic Planning', 'Financial Modeling', 'Executive Reporting', 'SQL', 'Change Management'],
      education: 'MBA — Booth School of Business, University of Chicago',
    },
    sampleDraft: {
      contact: {
        fullName: 'Claire Henderson',
        headline: 'Director of Corporate Strategy & Operations',
        email: 'claire.henderson@example.com',
        phone: '(312) 555-0148',
        location: 'Chicago, IL',
        linkedin: 'linkedin.com/in/clairehenderson',
        github: '',
        portfolio: '',
      },
      summary:
        'Disciplined corporate strategy and operations leader with 9+ years guiding revenue expansion, enterprise transformation, and executive financial planning across regulated industries.',
      experience: [
        {
          id: 'prev-cls-exp-1',
          role: 'Director of Business Operations',
          company: 'Alderbrook Advisory Group',
          location: 'Chicago, IL',
          dates: 'Mar 2022 – Present',
          bullets: [
            'Directed commercial operations across 4 regional hubs, expanding operating margin from 18.2% to 24.6%.',
            'Led annual budgeting and KPI governance for $68M portfolio across 14 client-facing units.',
          ],
        },
        {
          id: 'prev-cls-exp-2',
          role: 'Senior Strategy Manager',
          company: 'Vanguard Meridian Partners',
          location: 'New York, NY',
          dates: 'Jun 2018 – Feb 2022',
          bullets: [
            'Delivered post-merger integration playbooks that captured $9.4M in annualized operational synergies.',
          ],
        },
      ],
      education: [
        {
          id: 'prev-cls-edu-1',
          degree: 'Master of Business Administration (MBA)',
          institution: 'University of Chicago Booth School of Business',
          dates: '2016 – 2018',
          details: 'Concentration in Finance & Strategic Management',
        },
      ],
      skills: [
        'Corporate Strategy',
        'P&L Management',
        'Financial Modeling',
        'M&A Integration',
        'Executive Reporting',
        'SQL & Tableau',
      ],
      projects: [],
      certifications: [
        {
          id: 'prev-cls-cert-1',
          name: 'Chartered Financial Analyst (CFA) Level II Candidate',
          issuer: 'CFA Institute',
          date: '2024',
        },
      ],
      achievements: [
        'Recognized with 2024 Operational Excellence Award for zero-disruption ERP rollout.',
      ],
      sectionOrder: [
        'summary',
        'experience',
        'education',
        'skills',
        'projects',
        'certifications',
        'achievements',
      ],
    },
  },
  {
    id: 'tpl-modern-minimal',
    key: 'experienced-professional',
    name: 'Modern Minimal',
    category: 'Contemporary & Design',
    layout: 'Two-Column Sidebar + ATS Single-Column Export',
    density: 'Airy & Editorial',
    tagline: 'Distinctive tinted sidebar with contemporary typography, generous whitespace, and built-in ATS-safe export.',
    recommendedFor: ['Product Managers', 'UX & Product Designers', 'Brand & Marketing Leads'],
    atsFriendly: false,
    atsBadge: 'Visual Sidebar • ATS Export Included',
    atsWarning:
      'Sidebar layouts are visually distinctive for direct recruiter review, but some legacy ATS parsers prefer single-column files. Use the built-in ATS-Safe Single-Column Export when submitting to strict portals.',
    supportsAtsSafeToggle: true,
    accentHex: '#3B556E',
    defaultOrder: [
      'summary',
      'experience',
      'projects',
      'achievements',
      'skills',
      'education',
      'certifications',
    ],
    atsNotes: [
      'Structured two-column editorial layout with a dedicated left sidebar for contact, skills, and education',
      'Clearly flagged as a visual sidebar layout with one-click ATS-Safe Single-Column PDF & DOCX export',
      'Balanced negative space, hairline dividers, and vertical timeline indicators',
    ],
    preview: {
      name: 'SOFIA ALVAREZ',
      role: 'Lead Product Designer — Core Workflows',
      contact: 'Austin, TX  •  sofia.alvarez@example.com  •  alvarezstudio.example',
      summary:
        'Systems-minded product designer turning complex SaaS workflows into calm, high-adoption interfaces backed by user research and measurable outcomes.',
      experience: [
        {
          role: 'Lead Product Designer',
          company: 'Cadence Workspace',
          dates: 'May 2022 – Present',
          bullets: [
            'Redesigned end-to-end document review experience, lifting weekly completion by 29%.',
            'Authored shared light/dark design token library adopted across 5 web and mobile products.',
          ],
        },
      ],
      skills: ['Product Strategy', 'Design Systems', 'Figma', 'User Research', 'Prototyping'],
      education: 'B.F.A. Communication Design — Rhode Island School of Design',
    },
    sampleDraft: {
      contact: {
        fullName: 'Sofia Alvarez',
        headline: 'Lead Product Designer — Enterprise Workflows',
        email: 'sofia.alvarez@example.com',
        phone: '(512) 555-0194',
        location: 'Austin, TX',
        linkedin: 'linkedin.com/in/sofiaalvarez',
        github: '',
        portfolio: 'alvarezstudio.example',
      },
      summary:
        'Product designer and systems thinker with 7+ years crafting calm, data-rich B2B SaaS workspaces. Combines qualitative research, structured design tokens, and rapid prototyping to improve customer retention.',
      experience: [
        {
          id: 'prev-mod-exp-1',
          role: 'Lead Product Designer',
          company: 'Cadence Workspace',
          location: 'Austin, TX',
          dates: 'May 2022 – Present',
          bullets: [
            'Redesigned document review and approval flows across 18,000 teams, lifting weekly task completion by 29%.',
            'Co-authored multi-theme design system tokens with frontend engineering, cutting UI QA defects by 44%.',
          ],
        },
        {
          id: 'prev-mod-exp-2',
          role: 'Senior UX Designer',
          company: 'Harborline Analytics',
          location: 'Remote',
          dates: 'Aug 2019 – Apr 2022',
          bullets: [
            'Led onboarding overhaul that reduced customer time-to-first-dashboard from 9 days to 2 days.',
          ],
        },
      ],
      education: [
        {
          id: 'prev-mod-edu-1',
          degree: 'B.F.A. Communication Design',
          institution: 'Rhode Island School of Design',
          dates: '2015 – 2019',
          details: 'Honors Studio in Interaction Design',
        },
      ],
      skills: [
        'Design Systems',
        'Interaction Design',
        'Figma',
        'User Research',
        'Information Architecture',
        'WCAG Accessibility',
        'HTML / CSS',
      ],
      projects: [
        {
          id: 'prev-mod-proj-1',
          name: 'Multi-Theme Token Kit',
          tech: 'Figma Variables, CSS Tokens',
          link: 'alvarezstudio.example/tokens',
          description:
            'Open design-token framework mapping accessible contrast pairs across light and dark editorial interfaces.',
        },
      ],
      certifications: [
        {
          id: 'prev-mod-cert-1',
          name: 'NN/g UX Management Specialty',
          issuer: 'Nielsen Norman Group',
          date: '2023',
        },
      ],
      achievements: [
        'Featured speaker at Design Systems Collective 2025 on accessible enterprise tables.',
      ],
      sectionOrder: [
        'summary',
        'experience',
        'projects',
        'achievements',
        'skills',
        'education',
        'certifications',
      ],
    },
  },
  {
    id: 'tpl-tech-professional',
    key: 'technical-resume',
    name: 'Tech Professional',
    category: 'Software & Engineering',
    layout: 'Developer-First Header + Skills & Projects Priority',
    density: 'Information-Rich',
    tagline: 'Dark slate developer header with monospace GitHub/portfolio bar, prominent skills stack, and project cards.',
    recommendedFor: ['Full-Stack & Backend Engineers', 'Frontend & Systems', 'DevOps & Cloud Engineers'],
    atsFriendly: true,
    atsBadge: 'ATS-Safe Single-Column',
    atsWarning: null,
    supportsAtsSafeToggle: false,
    accentHex: '#0F766E',
    defaultOrder: [
      'skills',
      'projects',
      'experience',
      'summary',
      'education',
      'certifications',
      'achievements',
    ],
    atsNotes: [
      'Single-column selectable text flow with zero layout tables',
      'Elevates Technical Skills, Projects, and GitHub/Portfolio links directly beneath the header',
      'Monospace accents for repositories, tech stacks, and timeline dates improve technical scannability',
    ],
    preview: {
      name: 'MARCUS CHEN',
      role: 'Senior Full-Stack & Distributed Systems Engineer',
      contact: 'github.com/marcuschen  •  marcuschen.dev  •  marcus.chen@example.com',
      summary:
        'Full-stack systems engineer specializing in TypeScript, Go, PostgreSQL, and resilient cloud APIs handling high-throughput workloads.',
      experience: [
        {
          role: 'Senior Software Engineer',
          company: 'Vellum Cloud Systems',
          dates: 'Jan 2023 – Present',
          bullets: [
            'Built event-driven ingestion pipeline in Go and Kafka processing 45k events/sec at p99 < 85ms.',
            'Cut frontend bundle weight by 38% and established Playwright CI release gates.',
          ],
        },
      ],
      skills: ['TypeScript', 'Go', 'Python', 'React', 'PostgreSQL', 'Docker', 'AWS'],
      education: 'B.S. Computer Science — University of Washington',
    },
    sampleDraft: {
      contact: {
        fullName: 'Marcus Chen',
        headline: 'Senior Full-Stack & Distributed Systems Engineer',
        email: 'marcus.chen@example.com',
        phone: '(206) 555-0176',
        location: 'Seattle, WA',
        linkedin: 'linkedin.com/in/marcuschen',
        github: 'github.com/marcuschen',
        portfolio: 'marcuschen.dev',
      },
      summary:
        'Software engineer with 6+ years building low-latency backend services, accessible React web platforms, and observable cloud infrastructure.',
      experience: [
        {
          id: 'prev-tech-exp-1',
          role: 'Senior Software Engineer',
          company: 'Vellum Cloud Systems',
          location: 'Seattle, WA',
          dates: 'Jan 2023 – Present',
          bullets: [
            'Architected Go and PostgreSQL telemetry pipeline ingesting 45,000 events/sec with 99.98% uptime.',
            'Reduced React dashboard LCP from 2.8s to 1.2s and automated CI/CD checks with Playwright and Docker.',
          ],
        },
        {
          id: 'prev-tech-exp-2',
          role: 'Software Engineer',
          company: 'Kinetic Financial',
          location: 'Seattle, WA',
          dates: 'Jul 2020 – Dec 2022',
          bullets: [
            'Built GraphQL and FastAPI ledger services serving 120,000 active accounts with strict RLS isolation.',
          ],
        },
      ],
      education: [
        {
          id: 'prev-tech-edu-1',
          degree: 'B.S. Computer Science',
          institution: 'University of Washington',
          dates: '2016 – 2020',
          details: 'Distributed Systems & Database Internals',
        },
      ],
      skills: [
        'TypeScript',
        'Go',
        'Python',
        'React',
        'FastAPI',
        'PostgreSQL',
        'Redis',
        'Docker',
        'Kubernetes',
        'AWS',
        'GitHub Actions',
      ],
      projects: [
        {
          id: 'prev-tech-proj-1',
          name: 'TraceLens Query Profiler',
          tech: 'Go, PostgreSQL, React',
          link: 'github.com/marcuschen/tracelens',
          description:
            'Open-source SQL execution plan visualizer identifying slow index scans in CI with 1,800+ GitHub stars.',
        },
        {
          id: 'prev-tech-proj-2',
          name: 'EdgeCache KV Proxy',
          tech: 'Rust, Redis, Docker',
          link: 'github.com/marcuschen/edgecache',
          description:
            'Lightweight read-through cache proxy lowering origin database reads by 62% under burst traffic.',
        },
      ],
      certifications: [
        {
          id: 'prev-tech-cert-1',
          name: 'AWS Certified Solutions Architect – Associate',
          issuer: 'Amazon Web Services',
          date: '2024',
        },
      ],
      achievements: [
        'Authored internal RFC establishing zero-downtime PostgreSQL migration standards across 8 squads.',
      ],
      sectionOrder: [
        'skills',
        'projects',
        'experience',
        'summary',
        'education',
        'certifications',
        'achievements',
      ],
    },
  },
  {
    id: 'tpl-graduate-starter',
    key: 'student-fresher',
    name: 'Graduate Starter',
    category: 'Students & Early Career',
    layout: 'Education-First Academic Highlight',
    density: 'Focused 1-Page',
    tagline: 'Split header with a highlighted Education banner at the top, followed by Projects, Internships, Skills, and Achievements.',
    recommendedFor: ['New Graduates', 'University Students', 'Internships & Entry-Level'],
    atsFriendly: true,
    atsBadge: 'ATS-Safe Single-Column',
    atsWarning: null,
    supportsAtsSafeToggle: false,
    accentHex: '#B45309',
    defaultOrder: [
      'education',
      'projects',
      'experience',
      'skills',
      'achievements',
      'certifications',
      'summary',
    ],
    atsNotes: [
      'Single-column parser-safe layout prioritizing Education, GPA, and Coursework immediately at the top',
      'Highlights academic projects, internships, technical skills, and campus achievements in logical order',
      'Compact 1-page cadence engineered for campus recruiting and early-career applications',
    ],
    preview: {
      name: 'DANIEL OKAFOR',
      role: 'B.S. Computer Science Graduate • Associate Software Engineer',
      contact: 'Boston, MA  •  daniel.okafor@example.com  •  github.com/dokafor',
      summary:
        'Computer Science graduate with full-stack internship experience in React, Python APIs, and relational databases.',
      experience: [
        {
          role: 'Software Engineering Intern',
          company: 'Veridian Health Systems',
          dates: 'May 2025 – Aug 2025',
          bullets: [
            'Built patient intake validation in React, reducing form submission errors by 22%.',
            'Wrote FastAPI unit tests and PostgreSQL migration scripts for 120K anonymized test records.',
          ],
        },
      ],
      skills: ['Python', 'JavaScript', 'React', 'SQL', 'FastAPI', 'Git', 'Docker'],
      education: 'B.S. Computer Science (GPA 3.88/4.0) — Northeastern University, May 2026',
    },
    sampleDraft: {
      contact: {
        fullName: 'Daniel Okafor',
        headline: 'B.S. Computer Science Candidate • Aspiring Software Engineer',
        email: 'daniel.okafor@example.com',
        phone: '(617) 555-0139',
        location: 'Boston, MA',
        linkedin: 'linkedin.com/in/danielokafor',
        github: 'github.com/dokafor',
        portfolio: '',
      },
      summary:
        'Final-year Computer Science student focused on reliable backend APIs, full-stack React applications, and collaborative software engineering.',
      experience: [
        {
          id: 'prev-grad-exp-1',
          role: 'Software Engineering Intern',
          company: 'Veridian Health Systems',
          location: 'Boston, MA',
          dates: 'May 2025 – Aug 2025',
          bullets: [
            'Built accessible patient intake forms in React and TypeScript, reducing validation errors by 22% during pilot testing.',
            'Implemented Pytest integration suites and PostgreSQL migrations covering 120,000 anonymized records.',
          ],
        },
      ],
      education: [
        {
          id: 'prev-grad-edu-1',
          degree: 'B.S. in Computer Science (GPA: 3.88 / 4.0)',
          institution: 'Northeastern University',
          dates: 'Sep 2022 – May 2026',
          details: 'Dean’s List (6 semesters) • Coursework: Algorithms, Database Systems, Operating Systems, Web Development',
        },
      ],
      skills: [
        'Python',
        'Java',
        'JavaScript',
        'React',
        'FastAPI',
        'PostgreSQL',
        'Git',
        'Docker',
        'Linux',
      ],
      projects: [
        {
          id: 'prev-grad-proj-1',
          name: 'CampusBus Live Tracker',
          tech: 'React, FastAPI, PostgreSQL',
          link: 'github.com/dokafor/campusbus',
          description:
            'Built real-time shuttle arrival web app used by 650+ students weekly with GTFS telemetry ingestion.',
        },
        {
          id: 'prev-grad-proj-2',
          name: 'StudyGraph Notes Indexer',
          tech: 'Python, SQLite, Full-Text Search',
          link: 'github.com/dokafor/studygraph',
          description:
            'Developed CLI and web search tool indexing 4,000+ lecture slides with sub-40ms query lookup.',
        },
      ],
      certifications: [
        {
          id: 'prev-grad-cert-1',
          name: 'GitHub Foundations Certification',
          issuer: 'GitHub',
          date: '2025',
        },
      ],
      achievements: [
        '1st Place — HackBeanpot 2025 Best Civic Tech Award (team of 4).',
        'Undergraduate Teaching Assistant for CS 3200 Database Design (90+ students).',
      ],
      sectionOrder: [
        'education',
        'projects',
        'experience',
        'skills',
        'achievements',
        'certifications',
        'summary',
      ],
    },
  },
];

export const EDITOR_TEMPLATES = RESUME_TEMPLATES;

export const TEMPLATE_MAP = Object.fromEntries(
  RESUME_TEMPLATES.map((tpl) => [tpl.key, tpl])
);

const TEMPLATE_KEY_ALIASES = {
  'classic-professional': 'classic-professional',
  'tpl-classic-professional': 'classic-professional',
  'experienced-professional': 'experienced-professional',
  'modern-minimal': 'experienced-professional',
  'tpl-modern-minimal': 'experienced-professional',
  'technical-resume': 'technical-resume',
  'tech-professional': 'technical-resume',
  'tpl-tech-professional': 'technical-resume',
  'student-fresher': 'student-fresher',
  'graduate-starter': 'student-fresher',
  'tpl-graduate-starter': 'student-fresher',
};

export function resolveTemplateKey(keyOrId) {
  return TEMPLATE_KEY_ALIASES[keyOrId] || 'classic-professional';
}

export function getTemplateByKey(keyOrId) {
  return TEMPLATE_MAP[resolveTemplateKey(keyOrId)] || RESUME_TEMPLATES[0];
}
