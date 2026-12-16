/**
 * Realistic sample resumes, sample job descriptions, and transparent
 * demonstration analysis reports. Clearly tagged as Sample Data whenever
 * live backend parsing is not connected.
 */

export const SAMPLE_JOB_DESCRIPTIONS = [
  {
    id: 'jd-senior-frontend',
    label: 'Senior Frontend Engineer (SaaS)',
    company: 'Fintech & Productivity Platform',
    text: `Senior Frontend Engineer — Design Systems & Core Product

We are looking for a Senior Frontend Engineer to lead architecture and execution across our React and TypeScript web platform.

Responsibilities:
- Architect accessible, high-performance web interfaces using React, JavaScript/TypeScript, and modern CSS architecture.
- Build and maintain reusable component libraries and design tokens in close partnership with Product Design.
- Collaborate with backend engineers on REST and GraphQL APIs, authentication, and real-time analytics dashboards.
- Improve Core Web Vitals, bundle performance, and automated testing coverage using Vitest, Playwright, and CI/CD pipelines.
- Mentor engineers through code reviews, RFCs, and architectural standards.

Qualifications:
- 5+ years of frontend engineering experience shipping production SaaS products.
- Deep expertise in React, Vite, HTML5, CSS3, accessibility (WCAG 2.1 AA), and responsive layouts.
- Experience with state management, performance profiling, Git, and Agile product delivery.
- Track record of measurable business or performance outcomes.`,
  },
  {
    id: 'jd-product-analyst',
    label: 'Senior Product & Data Analyst',
    company: 'Enterprise Payments Platform',
    text: `Senior Product & Data Analyst

Join our Product Analytics group to turn customer behavior and funnel telemetry into executive recommendations.

Responsibilities:
- Design experimentation frameworks (A/B testing), funnel attribution models, and cohort retention dashboards.
- Write clean, optimized SQL queries across Snowflake/BigQuery and build interactive dashboards in Tableau or Looker.
- Partner with Product Managers and Engineering to define North Star KPIs, activation metrics, and churn diagnostics.
- Present clear, data-backed narratives to senior leadership and cross-functional stakeholders.

Qualifications:
- 4+ years in product analytics, business intelligence, or data science.
- Strong proficiency in SQL, Python (pandas, numpy), Excel, and modern BI tooling.
- Experience translating ambiguous business problems into structured metrics and measurable revenue impact.`,
  },
  {
    id: 'jd-product-manager',
    label: 'Lead Product Manager (B2B)',
    company: 'Workflow Automation Startup',
    text: `Lead Product Manager — Core Workflows

Own roadmap strategy, discovery, and cross-functional execution for our enterprise workflow suite.

Responsibilities:
- Define quarterly product strategy, PRDs, and prioritization frameworks aligned with ARR growth and net retention.
- Conduct continuous customer discovery interviews and synthesize qualitative feedback with product analytics.
- Partner closely with Engineering, Design, Sales, and Customer Success to launch high-adoption releases.
- Own pricing experiments, enterprise readiness requirements (SSO, RBAC, audit logs), and go-to-market enablement.

Qualifications:
- 5+ years in B2B SaaS Product Management.
- Demonstrated history launching 0-to-1 features and scaling adoption metrics.
- Clear executive communication, stakeholder alignment, and analytical rigor.`,
  },
];

export const INITIAL_RESUMES = [
  {
    id: 'res-elena-fe',
    title: 'Elena Vance — Senior Frontend Engineer',
    fileName: 'Elena_Vance_Senior_Frontend_2026.pdf',
    fileType: 'PDF',
    fileSizeBytes: 248320,
    targetRole: 'Senior Frontend Engineer',
    updatedAt: '2026-12-14T10:30:00Z',
    isPrimary: true,
    status: 'Reviewed',
    version: 'v3.2',
    tags: ['Frontend', 'React', 'Design Systems'],
    latestAnalysisId: 'ana-sample-01',
    isSample: true,
  },
  {
    id: 'res-elena-staff',
    title: 'Elena Vance — Design Engineer (Product Systems)',
    fileName: 'Elena_Vance_Design_Engineer.docx',
    fileType: 'DOCX',
    fileSizeBytes: 112640,
    targetRole: 'Staff Design Engineer',
    updatedAt: '2026-12-09T16:15:00Z',
    isPrimary: false,
    status: 'Needs Revision',
    version: 'v2.0',
    tags: ['Design Systems', 'Accessibility', 'CSS'],
    latestAnalysisId: 'ana-sample-02',
    isSample: true,
  },
  {
    id: 'res-elena-lead',
    title: 'Elena Vance — Engineering Manager Draft',
    fileName: 'Elena_Vance_EM_Draft.pdf',
    fileType: 'PDF',
    fileSizeBytes: 314880,
    targetRole: 'Frontend Engineering Manager',
    updatedAt: '2026-11-28T09:05:00Z',
    isPrimary: false,
    status: 'Draft',
    version: 'v1.1',
    tags: ['Leadership', 'Architecture'],
    latestAnalysisId: null,
    isSample: true,
  },
];

export const INITIAL_ANALYSES = [
  {
    id: 'ana-sample-01',
    resumeId: 'res-elena-fe',
    fileName: 'Elena_Vance_Senior_Frontend_2026.pdf',
    fileType: 'PDF',
    fileSizeBytes: 248320,
    analyzedAt: '2026-12-14T10:35:00Z',
    analysisMode: 'sample_preview',
    engineLabel: 'Sample Preview Report (Illustrative Data)',
    jobSpecific: true,
    jobTitle: 'Senior Frontend Engineer (SaaS)',
    jobDescriptionExcerpt:
      'Lead architecture across React & TypeScript web platform, design systems, WCAG 2.1 AA accessibility, and Core Web Vitals optimization.',
    methodologyVersion: 'Rubric v1.0 (Weighted 5-Dimension Checklist)',
    rubricBreakdown: [
      {
        id: 'parsing',
        label: 'Parsing & File Structure',
        weight: 25,
        achieved: 23,
        status: 'pass',
        summary: 'Standard selectable text layer, single-column flow, and standard fonts detected.',
      },
      {
        id: 'sections',
        label: 'Core Section Detection',
        weight: 20,
        achieved: 18,
        status: 'pass',
        summary: '5 of 6 recommended sections identified with conventional headings.',
      },
      {
        id: 'formatting',
        label: 'Formatting & Readability Hygiene',
        weight: 20,
        achieved: 17,
        status: 'pass',
        summary: 'Clean bullet hierarchy and consistent date formatting; minor density warning on page 1.',
      },
      {
        id: 'skills',
        label: 'Skills & Evidence Clarity',
        weight: 15,
        achieved: 13,
        status: 'pass',
        summary: 'Technical competencies linked to outcomes; 2 bullets could add quantified impact.',
      },
      {
        id: 'keywords',
        label: 'Job Keyword Relevance',
        weight: 20,
        achieved: 15,
        status: 'warn',
        summary: '11 of 15 target role terms reflected; notable gaps around Playwright and RFCs.',
      },
    ],
    overallIndex: 86,
    parsingCompatibility: {
      status: 'High Compatibility',
      level: 'pass',
      fileFormatCheck: 'Valid text-based PDF (242 KB, 2 pages)',
      extractionConfidence: 'Readable text streams detected (no image-only scan issues)',
      checks: [
        {
          label: 'Selectable Text Layer',
          status: 'pass',
          detail: 'Text can be extracted cleanly without OCR fallback.',
        },
        {
          label: 'Single-Column Reading Order',
          status: 'pass',
          detail: 'Chronological reading order stays intact across parsers.',
        },
        {
          label: 'No Embedded Tables or Text Boxes',
          status: 'pass',
          detail: 'Avoids multi-cell layout tables that scramble experience dates.',
        },
        {
          label: 'Header / Footer Contact Placement',
          status: 'warn',
          detail: 'Email and LinkedIn appear near the top margin; ensure they sit in the document body rather than a PDF header object.',
        },
      ],
    },
    sectionDetection: [
      { name: 'Contact Header', detected: true, status: 'pass', note: 'Name, email, location, and LinkedIn URL detected.' },
      { name: 'Professional Summary', detected: true, status: 'pass', note: 'Concise 3-line summary aligned with Senior Frontend scope.' },
      { name: 'Work Experience', detected: true, status: 'pass', note: '3 roles listed in reverse-chronological order with month/year dates.' },
      { name: 'Skills & Technologies', detected: true, status: 'pass', note: 'Grouped cleanly by Languages, Frameworks, and Tooling.' },
      { name: 'Education', detected: true, status: 'pass', note: 'Degree, institution, and graduation year clearly formatted.' },
      { name: 'Certifications / Projects', detected: false, status: 'warn', note: 'Optional section not present; consider adding key OSS or accessibility credentials if relevant.' },
    ],
    formattingChecks: [
      {
        label: 'Consistent Date Format',
        status: 'pass',
        detail: 'Uses "MMM YYYY – MMM YYYY" uniformly across all entries.',
      },
      {
        label: 'Length & Page Balance',
        status: 'pass',
        detail: '2 pages with balanced whitespace suitable for 6+ years of experience.',
      },
      {
        label: 'Bullet Point Density',
        status: 'warn',
        detail: 'Two experience bullets exceed 3 lines; tightening to 1–2 lines improves recruiter scannability.',
      },
      {
        label: 'Quantified Outcomes',
        status: 'pass',
        detail: '7 of 11 experience bullets include concrete metrics (latency, conversion, or adoption).',
      },
    ],
    skillsIdentified: {
      technical: ['React', 'JavaScript (ES6+)', 'TypeScript', 'Vite', 'HTML5', 'CSS Architecture', 'REST APIs', 'GraphQL', 'Git', 'Accessibility (WCAG)'],
      domain: ['Design Systems', 'Core Web Vitals', 'Component Libraries', 'Responsive Design', 'Performance Profiling'],
      leadership: ['Code Reviews', 'Frontend Mentorship', 'Cross-functional Collaboration'],
    },
    keywordRelevance: {
      enabled: true,
      matched: [
        'React',
        'JavaScript',
        'TypeScript',
        'Design Systems',
        'Component Libraries',
        'REST APIs',
        'GraphQL',
        'Core Web Vitals',
        'WCAG 2.1 AA',
        'Vite',
        'Responsive Layouts',
      ],
      missing: ['Playwright', 'Vitest', 'CI/CD Pipelines', 'RFCs'],
      partial: ['State Management', 'Agile Product Delivery'],
      coveragePercent: 73,
    },
    missingInformation: [
      {
        item: 'Portfolio or GitHub URL',
        severity: 'warn',
        reason: 'Frontend & Design Systems roles frequently review live component libraries or code samples.',
      },
      {
        item: 'Automated E2E Testing Stack',
        severity: 'warn',
        reason: 'The target job description mentions Playwright and Vitest, which are not explicitly named in your tooling list.',
      },
      {
        item: 'Architectural RFC Leadership',
        severity: 'neutral',
        reason: 'Adding one bullet referencing technical RFCs or engineering standards reinforces senior-level scope.',
      },
    ],
    recommendations: [
      {
        id: 'rec-1',
        priority: 'High',
        category: 'Keyword Relevance',
        title: 'Surface your automated testing & CI/CD workflow explicitly',
        rationale:
          'The target role specifies Vitest, Playwright, and CI/CD pipelines. If you have hands-on experience with these or equivalent frameworks, include them naturally within your experience bullets and skills group.',
        exampleBefore: 'Maintained high test quality across core frontend checkout flows.',
        exampleAfter: 'Expanded automated UI coverage using Vitest and Playwright within GitHub Actions CI/CD pipelines, reducing release regressions by 38%.',
      },
      {
        id: 'rec-2',
        priority: 'High',
        category: 'Parsing Hygiene',
        title: 'Keep contact links inside the main document flow',
        rationale:
          'Some legacy applicant tracking parsers ignore native PDF header/footer regions. Placing your email, city, and portfolio link at the top of the body guarantees reliable extraction.',
        exampleBefore: 'Contact info placed in Word/PDF running page header.',
        exampleAfter: 'Place Name, Email, Phone, LinkedIn, and Portfolio directly in the top block of page 1.',
      },
      {
        id: 'rec-3',
        priority: 'Medium',
        category: 'Readability',
        title: 'Tighten 3+ line bullets to punchy action-impact pairs',
        rationale:
          'Recruiters typically scan resumes in short bursts. Keeping bullets to 1–2 lines with a clear action verb and measurable outcome makes impact immediate.',
        exampleBefore: 'Worked with designers and backend engineers over three quarters to rebuild the shared navigation, form inputs, modals, and theme system across multiple apps.',
        exampleAfter: 'Led a 4-engineer design system refresh across 3 web apps, unifying 42 accessible components and cutting UI build time by 30%.',
      },
      {
        id: 'rec-4',
        priority: 'Low',
        category: 'Completeness',
        title: 'Add a direct portfolio or architecture case-study link',
        rationale:
          'Including a clickable HTTPS URL to your portfolio or GitHub profile helps hiring managers verify craft quickly.',
        exampleBefore: 'LinkedIn profile listed without code or live UI showcase.',
        exampleAfter: 'linkedin.com/in/elenavance  |  github.com/elenavance  |  elenavance.dev',
      },
    ],
  },
  {
    id: 'ana-sample-02',
    resumeId: 'res-elena-staff',
    fileName: 'Elena_Vance_Design_Engineer.docx',
    fileType: 'DOCX',
    fileSizeBytes: 112640,
    analyzedAt: '2026-12-09T16:20:00Z',
    analysisMode: 'sample_preview',
    engineLabel: 'Sample Preview Report (Illustrative Data)',
    jobSpecific: false,
    jobTitle: 'General Structural Readiness Check',
    jobDescriptionExcerpt: '',
    methodologyVersion: 'Rubric v1.0 (4-Dimension General Check — No JD Provided)',
    rubricBreakdown: [
      {
        id: 'parsing',
        label: 'Parsing & File Structure',
        weight: 30,
        achieved: 21,
        status: 'warn',
        summary: 'DOCX container valid, but multi-column sidebar layout may reorder skills during parsing.',
      },
      {
        id: 'sections',
        label: 'Core Section Detection',
        weight: 25,
        achieved: 20,
        status: 'pass',
        summary: 'Standard sections present; creative section title "Craft & Toolkit" may reduce parser accuracy.',
      },
      {
        id: 'formatting',
        label: 'Formatting & Readability Hygiene',
        weight: 25,
        achieved: 18,
        status: 'warn',
        summary: 'Visual skill rating bars detected; text labels parse more reliably than graphic bars.',
      },
      {
        id: 'skills',
        label: 'Skills & Evidence Clarity',
        weight: 20,
        achieved: 15,
        status: 'pass',
        summary: 'Strong product craft language; add measurable adoption metrics to senior projects.',
      },
    ],
    overallIndex: 74,
    parsingCompatibility: {
      status: 'Moderate Compatibility',
      level: 'warn',
      fileFormatCheck: 'Valid DOCX document (110 KB, 1 page)',
      extractionConfidence: 'Readable XML body; layout table detected in left column',
      checks: [
        {
          label: 'DOCX OpenXML Integrity',
          status: 'pass',
          detail: 'Standard .docx archive readable across ATS parsers.',
        },
        {
          label: 'Two-Column Table Layout Warning',
          status: 'risk',
          detail: 'Left sidebar table can interleave skill items with experience paragraphs in older parsers.',
        },
        {
          label: 'Graphic Skill Bars',
          status: 'warn',
          detail: 'Visual progress bars cannot be interpreted as proficiency levels by text parsers.',
        },
      ],
    },
    sectionDetection: [
      { name: 'Contact Header', detected: true, status: 'pass', note: 'Email and portfolio link detected.' },
      { name: 'Professional Summary', detected: true, status: 'pass', note: 'Clear positioning statement.' },
      { name: 'Work Experience', detected: true, status: 'pass', note: 'Reverse chronological work history found.' },
      { name: 'Skills & Technologies', detected: true, status: 'warn', note: 'Titled "Craft & Toolkit" — renaming to "Skills" improves standard parser recognition.' },
      { name: 'Education', detected: true, status: 'pass', note: 'University and degree detected.' },
    ],
    formattingChecks: [
      { label: 'Single-Column Structure', status: 'risk', detail: 'Convert two-column sidebar into a clean top-to-bottom layout.' },
      { label: 'Standard Section Headings', status: 'warn', detail: 'Replace stylized headings with standard labels like Experience, Skills, Education.' },
      { label: 'Readable Typography', status: 'pass', detail: 'Clean sans-serif font hierarchy with clear visual separation.' },
    ],
    skillsIdentified: {
      technical: ['React', 'CSS Custom Properties', 'Design Tokens', 'Figma', 'SVG Animation', 'Storybook'],
      domain: ['Design Engineering', 'Micro-interactions', 'Prototyping', 'Accessibility'],
      leadership: ['Design-Engineering Bridge', 'Component Governance'],
    },
    keywordRelevance: {
      enabled: false,
      matched: [],
      missing: [],
      partial: [],
      coveragePercent: null,
    },
    missingInformation: [
      {
        item: 'Target Job Description Not Provided',
        severity: 'neutral',
        reason: 'Re-run with a specific job posting to inspect keyword overlap and role-tailored gaps.',
      },
      {
        item: 'Phone Number or Location',
        severity: 'warn',
        reason: 'City/region or remote preference helps recruiters match role location constraints.',
      },
    ],
    recommendations: [
      {
        id: 'rec-2-1',
        priority: 'High',
        category: 'Layout Structure',
        title: 'Switch from a two-column sidebar to a single-column editorial grid',
        rationale:
          'Single-column resumes preserve exact reading sequence in both modern and legacy applicant tracking parsers while still looking refined.',
        exampleBefore: '2-column DOCX table with skills on left and experience on right.',
        exampleAfter: 'Top summary + grouped horizontal skills list + crisp chronological experience sections.',
      },
      {
        id: 'rec-2-2',
        priority: 'Medium',
        category: 'Section Labeling',
        title: 'Use conventional heading names ("Skills" instead of "Craft & Toolkit")',
        rationale:
          'Standard section titles ensure automated parsers map your capabilities into the correct candidate profile fields.',
        exampleBefore: 'Craft & Toolkit',
        exampleAfter: 'Technical Skills',
      },
    ],
  },
];
