"""
Curated 6-Category Skills & Keyword Extractor.

Categorizes extracted skills into:
  1. Programming Languages
  2. Frameworks and Libraries
  3. Databases
  4. Developer Tools
  5. Cloud and Platforms
  6. Soft Skills

Uses word-boundary and context-aware matching so common English words
(e.g., 'go', 'r', 'c', 'rest', 'spark', 'swift') are not falsely flagged.
"""

from __future__ import annotations

import re
from typing import Any

SKILL_CATEGORIES: tuple[str, ...] = (
    "Programming Languages",
    "Frameworks and Libraries",
    "Databases",
    "Developer Tools",
    "Cloud and Platforms",
    "Soft Skills",
)

# Each entry: canonical_name -> (aliases_tuple, strict_case_or_context)
# strict_case_or_context:
#   "normal": standard case-insensitive boundary match
#   "case_sensitive_ctx": requires exact uppercase/capitalized token AND tech context (e.g., Go, R, C)
#   "upper_or_phrase": matches multi-word alias case-insensitively OR exact uppercase acronym (e.g., REST, AWS, GCP)
SKILL_TAXONOMY: dict[str, list[tuple[str, tuple[str, ...], str]]] = {
    "Programming Languages": [
        ("Python", ("python", "python3"), "normal"),
        ("JavaScript", ("javascript", "js", "es6", "es6+", "ecmascript"), "normal"),
        ("TypeScript", ("typescript", "ts"), "upper_or_phrase"),
        ("Java", ("java",), "normal"),
        ("C++", ("c++", "cpp"), "normal"),
        ("C#", ("c#", "csharp"), "normal"),
        ("C", ("c language", "ansi c", "c/c++"), "case_sensitive_ctx"),
        ("Go", ("golang",), "case_sensitive_ctx"),
        ("Rust", ("rust", "rustlang"), "normal"),
        ("Ruby", ("ruby",), "normal"),
        ("PHP", ("php",), "normal"),
        ("Swift", ("swiftui",), "case_sensitive_ctx"),
        ("Kotlin", ("kotlin",), "normal"),
        ("Scala", ("scala",), "normal"),
        ("R", ("r language", "rstudio", "r programming"), "case_sensitive_ctx"),
        ("SQL", ("sql", "t-sql", "pl/sql"), "normal"),
        ("HTML5", ("html5", "html"), "normal"),
        ("CSS3", ("css3", "css", "scss", "sass"), "normal"),
        ("Bash / Shell", ("bash", "shell scripting", "zsh", "powershell"), "normal"),
        ("Dart", ("dart sdk", "flutter/dart"), "case_sensitive_ctx"),
        ("MATLAB", ("matlab",), "normal"),
        ("Solidity", ("solidity",), "normal"),
    ],
    "Frameworks and Libraries": [
        ("React", ("react", "react.js", "reactjs"), "normal"),
        ("Next.js", ("next.js", "nextjs"), "normal"),
        ("Vue.js", ("vue", "vue.js", "vuejs"), "normal"),
        ("Angular", ("angular", "angularjs"), "normal"),
        ("Svelte", ("svelte", "sveltekit"), "normal"),
        ("Node.js", ("node.js", "nodejs"), "normal"),
        ("Express.js", ("express", "express.js", "expressjs"), "normal"),
        ("FastAPI", ("fastapi",), "normal"),
        ("Django", ("django",), "normal"),
        ("Flask", ("flask",), "normal"),
        ("Spring Boot", ("spring boot", "spring framework", "spring mvc"), "normal"),
        (".NET", (".net", "asp.net", "dotnet"), "normal"),
        ("Ruby on Rails", ("ruby on rails", "rails"), "normal"),
        ("Tailwind CSS", ("tailwind", "tailwind css", "tailwindcss"), "normal"),
        ("Bootstrap", ("bootstrap",), "normal"),
        ("Redux", ("redux", "redux toolkit"), "normal"),
        ("GraphQL", ("graphql", "apollo graphql"), "normal"),
        ("REST APIs", ("rest api", "rest apis", "restful", "restful apis"), "upper_or_phrase"),
        ("PyTorch", ("pytorch",), "normal"),
        ("TensorFlow", ("tensorflow", "keras"), "normal"),
        ("scikit-learn", ("scikit-learn", "sklearn"), "normal"),
        ("pandas", ("pandas",), "normal"),
        ("NumPy", ("numpy",), "normal"),
        ("LangChain", ("langchain",), "normal"),
        ("Flutter", ("flutter",), "normal"),
        ("React Native", ("react native",), "normal"),
        ("Three.js", ("three.js", "threejs"), "normal"),
        ("D3.js", ("d3.js", "d3js"), "normal"),
        ("Apache Spark", ("apache spark", "pyspark"), "normal"),
        ("dbt", ("dbt",), "normal"),
    ],
    "Databases": [
        ("PostgreSQL", ("postgresql", "postgres"), "normal"),
        ("MySQL", ("mysql",), "normal"),
        ("MongoDB", ("mongodb", "mongo"), "normal"),
        ("Redis", ("redis",), "normal"),
        ("SQLite", ("sqlite",), "normal"),
        ("Oracle DB", ("oracle db", "oracle database", "oracle sql"), "normal"),
        ("SQL Server", ("sql server", "mssql", "microsoft sql server"), "normal"),
        ("DynamoDB", ("dynamodb",), "normal"),
        ("Cassandra", ("cassandra",), "normal"),
        ("Elasticsearch", ("elasticsearch", "opensearch"), "normal"),
        ("Snowflake", ("snowflake",), "normal"),
        ("BigQuery", ("bigquery",), "normal"),
        ("Supabase", ("supabase",), "normal"),
        ("Firebase / Firestore", ("firebase", "firestore"), "normal"),
        ("Neo4j", ("neo4j",), "normal"),
        ("Prisma", ("prisma",), "normal"),
    ],
    "Developer Tools": [
        ("Git", ("git",), "normal"),
        ("GitHub", ("github",), "normal"),
        ("GitHub Actions", ("github actions",), "normal"),
        ("GitLab CI", ("gitlab", "gitlab ci"), "normal"),
        ("Docker", ("docker", "dockerfile", "docker compose"), "normal"),
        ("Kubernetes", ("kubernetes", "k8s", "helm"), "normal"),
        ("Terraform", ("terraform",), "normal"),
        ("CI/CD", ("ci/cd", "ci / cd", "continuous integration", "continuous delivery"), "normal"),
        ("Vite", ("vite",), "normal"),
        ("Webpack", ("webpack",), "normal"),
        ("Playwright", ("playwright",), "normal"),
        ("Cypress", ("cypress",), "normal"),
        ("Jest", ("jest",), "normal"),
        ("Vitest", ("vitest",), "normal"),
        ("Pytest", ("pytest",), "normal"),
        ("Postman", ("postman",), "normal"),
        ("Jira", ("jira",), "normal"),
        ("Figma", ("figma",), "normal"),
        ("Storybook", ("storybook",), "normal"),
        ("Jenkins", ("jenkins",), "normal"),
        ("Linux", ("linux", "ubuntu"), "normal"),
        ("Tableau", ("tableau",), "normal"),
        ("Looker", ("looker",), "normal"),
        ("Power BI", ("power bi", "powerbi"), "normal"),
        ("Excel", ("excel", "microsoft excel"), "normal"),
        ("Apache Kafka", ("kafka", "apache kafka"), "normal"),
        ("Apache Airflow", ("airflow", "apache airflow"), "normal"),
        ("WCAG / Accessibility", ("wcag", "wcag 2.1", "accessibility", "a11y", "aria"), "normal"),
        ("Core Web Vitals", ("core web vitals", "lighthouse", "web vitals"), "normal"),
        ("Design Systems", ("design systems", "design system", "design tokens", "component libraries", "component library"), "normal"),
    ],
    "Cloud and Platforms": [
        ("AWS", ("aws", "amazon web services", "ec2", "s3", "aws lambda", "ecs", "eks"), "upper_or_phrase"),
        ("Google Cloud (GCP)", ("gcp", "google cloud", "google cloud platform", "cloud run"), "upper_or_phrase"),
        ("Microsoft Azure", ("azure", "microsoft azure", "azure devops"), "normal"),
        ("Vercel", ("vercel",), "normal"),
        ("Netlify", ("netlify",), "normal"),
        ("Cloudflare", ("cloudflare", "cloudflare workers"), "normal"),
        ("Heroku", ("heroku",), "normal"),
        ("Render", ("render.com",), "normal"),
        ("Datadog", ("datadog",), "normal"),
        ("Grafana", ("grafana",), "normal"),
        ("Prometheus", ("prometheus",), "normal"),
        ("Sentry", ("sentry",), "normal"),
        ("Stripe", ("stripe",), "normal"),
        ("Auth0", ("auth0",), "normal"),
        ("Salesforce", ("salesforce",), "normal"),
        ("Shopify", ("shopify",), "normal"),
    ],
    "Soft Skills": [
        ("Technical Leadership", ("technical leadership", "tech lead", "led a team", "led engineering", "team leadership", "leadership"), "normal"),
        ("Mentorship", ("mentorship", "mentoring", "mentored", "coaching", "code reviews", "code review"), "normal"),
        ("Cross-Functional Collaboration", ("cross-functional", "cross functional", "stakeholder alignment", "stakeholder management", "partnered closely"), "normal"),
        ("Executive Communication", ("executive communication", "presentations", "written communication", "stakeholder communication", "rfcs", "rfc"), "normal"),
        ("Product Strategy", ("product strategy", "roadmap strategy", "prioritization", "product discovery", "prds"), "normal"),
        ("Agile / Scrum", ("agile", "scrum", "kanban", "sprint planning"), "normal"),
        ("Problem Solving", ("problem solving", "problem-solving", "root cause analysis", "troubleshooting"), "normal"),
        ("System Architecture", ("system architecture", "system design", "architectural standards", "architecture"), "normal"),
        ("Project Management", ("project management", "program management", "delivery management"), "normal"),
        ("Data-Driven Decision Making", ("a/b testing", "experimentation", "analytical rigor", "data-driven", "funnel analytics"), "normal"),
    ],
}

# Build reverse lookup: normalized alias -> (canonical_name, category)
SKILL_ALIAS_MAP: dict[str, tuple[str, str]] = {}
for _cat, _entries in SKILL_TAXONOMY.items():
    for _canonical, _aliases, _mode in _entries:
        SKILL_ALIAS_MAP[_canonical.lower()] = (_canonical, _cat)
        for _al in _aliases:
            SKILL_ALIAS_MAP[_al.lower()] = (_canonical, _cat)


def _token_boundary_pattern(term: str) -> str:
    """Create a boundary-safe regex pattern that handles C++, C#, .NET, Node.js, CI/CD."""
    escaped = re.escape(term)
    prefix = r"(?<![A-Za-z0-9_+#.])"
    suffix = r"(?![A-Za-z0-9_+#])"
    return f"{prefix}{escaped}{suffix}"


def _match_skill_in_text(
    canonical: str,
    aliases: tuple[str, ...],
    mode: str,
    text: str,
    skills_section_text: str,
) -> list[re.Match[str]]:
    matches: list[re.Match[str]] = []

    if mode == "case_sensitive_ctx":
        # First check unambiguous aliases case-insensitively
        for al in aliases:
            pat = re.compile(_token_boundary_pattern(al), re.I)
            matches.extend(pat.finditer(text))

        # For single/two-letter names like Go, R, C, Swift, Dart: only match exact capitalized token in skills context
        if canonical in ("Go", "R", "C"):
            target_text = skills_section_text or ""
            if target_text:
                strict_pat = re.compile(
                    rf"(?:^|[,/|•·\s(]){re.escape(canonical)}(?=$|[,/|•·\s)])"
                )
                for m in strict_pat.finditer(target_text):
                    # Verify against full text for snippet extraction
                    matches.append(m)
        elif canonical in ("Swift", "Dart"):
            # Match exact capitalized token near technical separators or inside skills section
            ctx_pat = re.compile(
                rf"(?<![A-Za-z0-9]){re.escape(canonical)}(?![A-Za-z0-9])"
            )
            source = skills_section_text if skills_section_text else text
            for m in ctx_pat.finditer(source):
                matches.append(m)
        return matches

    if mode == "upper_or_phrase":
        for al in aliases:
            if len(al) <= 3 and al.isalpha():
                # Short acronyms like TS, AWS, GCP must be UPPERCASE
                pat = re.compile(_token_boundary_pattern(al.upper()))
            else:
                pat = re.compile(_token_boundary_pattern(al), re.I)
            matches.extend(pat.finditer(text))
        # Special case: exact uppercase REST
        if canonical == "REST APIs":
            rest_upper = re.compile(r"(?<![A-Za-z0-9])REST(?![A-Za-z0-9])")
            matches.extend(rest_upper.finditer(text))
        return matches

    # Standard case-insensitive word-boundary match
    for al in aliases:
        pat = re.compile(_token_boundary_pattern(al), re.I)
        matches.extend(pat.finditer(text))
    return matches


def _find_line_snippet(term_patterns: list[str], lines: list[str], case_sensitive: bool = False) -> str | None:
    flags = 0 if case_sensitive else re.I
    for line in lines:
        for tp in term_patterns:
            if re.search(_token_boundary_pattern(tp), line, flags):
                return line[:160] + ("…" if len(line) > 160 else "")
    return None


def extract_skills(
    raw_text: str,
    lines: list[str],
    sections_result: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Extract skills into the 6 required categories with per-skill evidence
    (which sections the skill appeared in + sample line snippet).
    """
    sections_list = (sections_result or {}).get("sections", [])
    section_text_map: dict[str, str] = {
        s["id"]: s.get("content", "") for s in sections_list if s.get("detected")
    }
    skills_section_text = section_text_map.get("skills", "")

    by_category: dict[str, list[str]] = {cat: [] for cat in SKILL_CATEGORIES}
    evidence: dict[str, dict[str, Any]] = {}

    for category, entries in SKILL_TAXONOMY.items():
        for canonical, aliases, mode in entries:
            hits = _match_skill_in_text(canonical, aliases, mode, raw_text, skills_section_text)
            if not hits:
                continue

            by_category[category].append(canonical)

            # Determine which sections reference this skill
            sections_found: list[str] = []
            for sec in sections_list:
                if not sec.get("detected"):
                    continue
                sec_content = sec.get("content", "")
                if not sec_content:
                    continue
                sec_hits = _match_skill_in_text(
                    canonical,
                    aliases,
                    mode,
                    sec_content,
                    sec_content if sec["id"] == "skills" else "",
                )
                if sec_hits:
                    sections_found.append(sec["name"])

            snippet_terms = list(aliases) + [canonical]
            snippet = _find_line_snippet(
                snippet_terms,
                lines,
                case_sensitive=(mode == "case_sensitive_ctx" and canonical in ("Go", "R", "C")),
            )

            evidence[canonical] = {
                "skill": canonical,
                "category": category,
                "mentions": len(hits),
                "sectionsFound": sections_found or ["Document Body"],
                "sampleSnippet": snippet or "",
            }

    all_skills = [skill for cat in SKILL_CATEGORIES for skill in by_category[cat]]

    return {
        "categories": by_category,
        "allSkills": all_skills,
        "totalCount": len(all_skills),
        "evidence": evidence,
        # Backwards-compatible fields for older UI pieces
        "technical": (
            by_category["Programming Languages"]
            + by_category["Frameworks and Libraries"]
            + by_category["Databases"]
            + by_category["Developer Tools"]
            + by_category["Cloud and Platforms"]
        ),
        "domain": by_category["Cloud and Platforms"] + by_category["Databases"],
        "leadership": by_category["Soft Skills"],
    }


def extract_skills_from_text_simple(text: str) -> dict[str, list[str]]:
    """Extract categorized skills from a Job Description or plain text snippet."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    res = extract_skills(text, lines, sections_result=None)
    return res["categories"]
