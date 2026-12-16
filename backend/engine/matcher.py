"""
Evidence-Backed Job Description Matching Engine.

When a user supplies a Job Description:
  - Extracts structured job requirements (categorized skills + key phrases + experience cues)
  - Evaluates each requirement against the resume (including user-corrected skills!)
  - Classifies each requirement as:
      * strong   — matched in resume AND evidenced in Experience / Internships / Projects
      * weak     — mentioned only in Skills list or partially evidenced
      * missing  — required in JD, not found in resume
  - Returns exact evidence snippets from BOTH the Job Description AND the Resume.
"""

from __future__ import annotations

import re
from typing import Any

from .skills import (
    SKILL_ALIAS_MAP,
    SKILL_CATEGORIES,
    SKILL_TAXONOMY,
    _token_boundary_pattern,
    extract_skills,
)

# High-signal domain/methodology competencies outside pure tool names
DOMAIN_REQUIREMENT_PATTERNS: list[tuple[str, tuple[str, ...]]] = [
    ("REST & API Design", ("rest api", "restful", "api design", "backend apis", "graphql")),
    ("Automated Testing", ("unit testing", "automated testing", "e2e testing", "end-to-end testing", "test coverage", "tdd")),
    ("CI/CD & DevOps", ("ci/cd", "continuous integration", "deployment pipelines", "devops", "release automation")),
    ("Performance Optimization", ("core web vitals", "performance optimization", "performance profiling", "bundle performance", "low-latency", "latency")),
    ("Accessibility (WCAG)", ("wcag", "accessibility", "a11y", "aria")),
    ("Design Systems", ("design system", "design systems", "component library", "component libraries", "design tokens")),
    ("State Management", ("state management", "redux", "zustand", "context api")),
    ("Responsive Web Design", ("responsive layouts", "responsive design", "mobile-first", "cross-browser")),
    ("Experimentation & A/B Testing", ("a/b testing", "experimentation", "hypothesis testing", "cohort retention", "funnel attribution")),
    ("Data Modeling & Warehousing", ("data modeling", "data warehouse", "etl", "elt", "snowflake", "bigquery", "dbt")),
    ("Enterprise Security (SSO/RBAC)", ("sso", "rbac", "audit logs", "oauth", "authentication", "security")),
    ("Code Reviews & RFCs", ("code review", "code reviews", "rfc", "rfcs", "architectural standards", "technical specs")),
    ("Product Strategy & PRDs", ("product strategy", "prd", "prds", "roadmap", "customer discovery", "go-to-market")),
    ("Microservices & Distributed Systems", ("microservices", "distributed systems", "event-driven", "message queue", "scalability")),
    ("Machine Learning / NLP", ("machine learning", "nlp", "natural language processing", "deep learning", "llm", "model training")),
]

EXPERIENCE_YEARS_RE = re.compile(r"\b(\d+)\+?\s*(?:years?|yrs?)\b[^.\n]{0,80}", re.I)


def _find_snippet_in_lines(terms: list[str], lines: list[str]) -> str | None:
    for line in lines:
        for t in terms:
            if not t:
                continue
            flags = 0 if (len(t) <= 3 and t.isalpha()) else re.I
            pat = _token_boundary_pattern(t.upper() if flags == 0 else t)
            if re.search(pat, line, flags):
                return line.strip()[:190] + ("…" if len(line.strip()) > 190 else "")
    return None


def _get_aliases_for_canonical(canonical: str) -> list[str]:
    lower = canonical.lower()
    for _cat, entries in SKILL_TAXONOMY.items():
        for name, aliases, _mode in entries:
            if name.lower() == lower:
                return [name, *aliases]
    return [canonical]


def match_job_description(
    resume_text: str,
    resume_lines: list[str],
    sections_list: list[dict[str, Any]],
    resume_skills_by_cat: dict[str, list[str]],
    job_description: str,
    job_title: str = "",
) -> dict[str, Any]:
    """Match extracted JD requirements against the resume with dual-source evidence."""
    jd_clean = (job_description or "").strip()
    if len(jd_clean) < 25:
        return {
            "enabled": False,
            "jobTitle": job_title.strip() or "General Structural Readiness Check",
            "requirementsCount": 0,
            "matched": [],
            "weak": [],
            "missing": [],
            "partial": [],
            "coveragePercent": None,
            "strongCoveragePercent": None,
            "requirements": [],
            "experienceRequirement": None,
            "summary": "No job description was provided. Add a job posting to inspect requirement-by-requirement alignment and evidence.",
        }

    jd_lines = [ln.strip() for ln in jd_clean.splitlines() if ln.strip()]
    jd_extracted = extract_skills(jd_clean, jd_lines, sections_result=None)

    # Flatten user's current resume skills (respecting any user corrections!)
    resume_skill_set_lower: set[str] = set()
    for cat in SKILL_CATEGORIES:
        for sk in resume_skills_by_cat.get(cat, []):
            resume_skill_set_lower.add(sk.lower())

    # Identify proof-bearing sections (Experience, Internships, Projects, Publications)
    proof_section_ids = {"experience", "internships", "projects", "publications", "achievements"}
    proof_lines: list[tuple[str, str]] = []  # (section_name, line)
    skills_only_lines: list[tuple[str, str]] = []

    for sec in sections_list:
        if not sec.get("detected"):
            continue
        sec_lines = sec.get("contentLines", [])
        if sec.get("id") in proof_section_ids:
            for ln in sec_lines:
                proof_lines.append((sec["name"], ln))
        else:
            for ln in sec_lines:
                skills_only_lines.append((sec["name"], ln))

    requirements: list[dict[str, Any]] = []
    seen_req_keys: set[str] = set()

    # 1. Categorized skills required by the JD
    for cat in SKILL_CATEGORIES:
        for jd_skill in jd_extracted["categories"].get(cat, []):
            key = jd_skill.lower()
            if key in seen_req_keys:
                continue
            seen_req_keys.add(key)

            aliases = _get_aliases_for_canonical(jd_skill)
            jd_snippet = (
                jd_extracted["evidence"].get(jd_skill, {}).get("sampleSnippet")
                or _find_snippet_in_lines(aliases, jd_lines)
                or f"Mentioned in job description: {jd_skill}"
            )

            # Check if present in user's (possibly corrected) skills OR raw resume text
            in_user_skills = key in resume_skill_set_lower

            # Search proof-bearing sections first
            proof_match_section: str | None = None
            proof_match_line: str | None = None
            for sec_name, ln in proof_lines:
                for term in aliases:
                    flags = 0 if (len(term) <= 3 and term.isalpha()) else re.I
                    pat = _token_boundary_pattern(term.upper() if flags == 0 else term)
                    if re.search(pat, ln, flags):
                        proof_match_section = sec_name
                        proof_match_line = ln[:190] + ("…" if len(ln) > 190 else "")
                        break
                if proof_match_line:
                    break

            # Fallback search across skills / summary / full resume text
            other_match_section: str | None = None
            other_match_line: str | None = None
            if not proof_match_line:
                for sec_name, ln in skills_only_lines:
                    for term in aliases:
                        flags = 0 if (len(term) <= 3 and term.isalpha()) else re.I
                        pat = _token_boundary_pattern(term.upper() if flags == 0 else term)
                        if re.search(pat, ln, flags):
                            other_match_section = sec_name
                            other_match_line = ln[:190] + ("…" if len(ln) > 190 else "")
                            break
                    if other_match_line:
                        break
                if not other_match_line:
                    fallback_ln = _find_snippet_in_lines(aliases, resume_lines)
                    if fallback_ln:
                        other_match_section = "Resume Text"
                        other_match_line = fallback_ln

            if proof_match_line and (in_user_skills or True):
                # If user explicitly removed this skill from their list, respect their correction!
                if not in_user_skills:
                    # User manually removed it — mark as missing/removed
                    match_status = "missing"
                    resume_ev = None
                    resume_sec = None
                    note = "Removed from your verified skills list."
                else:
                    match_status = "strong"
                    resume_ev = proof_match_line
                    resume_sec = proof_match_section
                    note = f"Evidenced directly inside {proof_match_section}."
            elif other_match_line and in_user_skills:
                match_status = "weak"
                resume_ev = other_match_line
                resume_sec = other_match_section
                note = (
                    f"Listed in {other_match_section}, but not yet backed by a concrete "
                    "Work Experience or Project bullet."
                )
            elif in_user_skills:
                match_status = "weak"
                resume_ev = f"Added by you under {cat}."
                resume_sec = "User-Verified Skills"
                note = "Confirmed in your skill list; consider reinforcing it inside a project or work bullet."
            else:
                match_status = "missing"
                resume_ev = None
                resume_sec = None
                note = "Not detected in your resume text or verified skill list."

            requirements.append(
                {
                    "id": f"req-skill-{len(requirements) + 1}",
                    "requirement": jd_skill,
                    "category": cat,
                    "type": "skill",
                    "status": match_status,  # "strong" | "weak" | "missing"
                    "jdEvidence": jd_snippet,
                    "resumeEvidence": resume_ev,
                    "resumeSection": resume_sec,
                    "note": note,
                }
            )

    # 2. High-signal competency / responsibility phrases from the JD
    jd_lower = jd_clean.lower()
    for comp_name, comp_aliases in DOMAIN_REQUIREMENT_PATTERNS:
        if comp_name.lower() in seen_req_keys:
            continue
        # Avoid duplicating if already captured as a skill
        if any(a.lower() in seen_req_keys for a in comp_aliases):
            continue
        if not any(re.search(_token_boundary_pattern(a), jd_lower, re.I) for a in comp_aliases):
            continue

        seen_req_keys.add(comp_name.lower())
        jd_snippet = _find_snippet_in_lines(list(comp_aliases), jd_lines) or comp_name

        proof_sec = None
        proof_ln = None
        for sec_name, ln in proof_lines:
            if any(re.search(_token_boundary_pattern(a), ln, re.I) for a in comp_aliases):
                proof_sec = sec_name
                proof_ln = ln[:190] + ("…" if len(ln) > 190 else "")
                break

        other_sec = None
        other_ln = None
        if not proof_ln:
            for sec_name, ln in skills_only_lines:
                if any(re.search(_token_boundary_pattern(a), ln, re.I) for a in comp_aliases):
                    other_sec = sec_name
                    other_ln = ln[:190] + ("…" if len(ln) > 190 else "")
                    break
            if not other_ln:
                fb = _find_snippet_in_lines(list(comp_aliases), resume_lines)
                if fb:
                    other_sec = "Resume Text"
                    other_ln = fb

        if proof_ln:
            status = "strong"
            res_ev = proof_ln
            res_sec = proof_sec
            note = f"Backed by experience evidence in {proof_sec}."
        elif other_ln:
            status = "weak"
            res_ev = other_ln
            res_sec = other_sec
            note = f"Mentioned in {other_sec}; strengthening with an applied outcome improves relevance."
        else:
            status = "missing"
            res_ev = None
            res_sec = None
            note = "Requirement surfaced in the job description without clear evidence in your resume."

        requirements.append(
            {
                "id": f"req-comp-{len(requirements) + 1}",
                "requirement": comp_name,
                "category": "Role Competency",
                "type": "competency",
                "status": status,
                "jdEvidence": jd_snippet,
                "resumeEvidence": res_ev,
                "resumeSection": res_sec,
                "note": note,
            }
        )

    # Extract years-of-experience cue from JD if present
    exp_match = EXPERIENCE_YEARS_RE.search(jd_clean)
    experience_requirement = exp_match.group(0).strip() if exp_match else None

    strong_items = [r for r in requirements if r["status"] == "strong"]
    weak_items = [r for r in requirements if r["status"] == "weak"]
    missing_items = [r for r in requirements if r["status"] == "missing"]

    total = len(requirements)
    # Weighted coverage: strong = 1.0, weak = 0.6, missing = 0.0
    if total > 0:
        weighted = (len(strong_items) + 0.6 * len(weak_items)) / total
        coverage_pct = round(weighted * 100)
        strong_pct = round((len(strong_items) / total) * 100)
    else:
        coverage_pct = None
        strong_pct = None

    return {
        "enabled": True,
        "jobTitle": job_title.strip() or "Target Job Description",
        "requirementsCount": total,
        "matched": [r["requirement"] for r in strong_items],
        "weak": [r["requirement"] for r in weak_items],
        "partial": [r["requirement"] for r in weak_items],
        "missing": [r["requirement"] for r in missing_items],
        "coveragePercent": coverage_pct,
        "strongCoveragePercent": strong_pct,
        "requirements": requirements,
        "experienceRequirement": experience_requirement,
        "summary": (
            f"{len(strong_items)} strong match(es), {len(weak_items)} weakly represented, "
            f"and {len(missing_items)} missing out of {total} extracted job requirements."
            if total > 0
            else "No specific technical skills or structured competency phrases were extracted from the pasted text."
        ),
    }
