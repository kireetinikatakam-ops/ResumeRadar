"""
11-Section Resume Detector with comprehensive alternative heading aliases,
inline-heading support, content-pattern inference, and transparent confidence scores.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class SectionSpec:
    id: str
    name: str
    is_core: bool
    aliases: tuple[str, ...]


SECTION_SPECS: tuple[SectionSpec, ...] = (
    SectionSpec(
        id="contact",
        name="Contact Information",
        is_core=True,
        aliases=(
            "contact",
            "contact information",
            "contact details",
            "personal information",
            "personal details",
        ),
    ),
    SectionSpec(
        id="summary",
        name="Professional Summary",
        is_core=True,
        aliases=(
            "professional summary",
            "summary",
            "executive summary",
            "career summary",
            "profile",
            "professional profile",
            "career profile",
            "objective",
            "career objective",
            "about me",
            "about",
            "overview",
            "personal statement",
            "summary of qualifications",
            "qualifications summary",
        ),
    ),
    SectionSpec(
        id="education",
        name="Education",
        is_core=True,
        aliases=(
            "education",
            "academic background",
            "academic qualifications",
            "educational background",
            "educational qualifications",
            "academic credentials",
            "academic history",
            "degrees",
            "education & training",
            "education and training",
            "schooling",
        ),
    ),
    SectionSpec(
        id="experience",
        name="Work Experience",
        is_core=True,
        aliases=(
            "work experience",
            "experience",
            "professional experience",
            "employment history",
            "employment",
            "career history",
            "relevant experience",
            "work history",
            "professional background",
            "positions held",
            "industry experience",
            "career experience",
            "professional history",
        ),
    ),
    SectionSpec(
        id="internships",
        name="Internships",
        is_core=False,
        aliases=(
            "internships",
            "internship",
            "internship experience",
            "internships & training",
            "industrial training",
            "co-op experience",
            "co-op",
            "summer internships",
            "practical training",
            "apprenticeships",
        ),
    ),
    SectionSpec(
        id="skills",
        name="Technical Skills",
        is_core=True,
        aliases=(
            "technical skills",
            "skills",
            "core competencies",
            "skills & technologies",
            "skills and technologies",
            "technologies",
            "tech stack",
            "technical proficiencies",
            "proficiencies",
            "tools & technologies",
            "tools and technologies",
            "key skills",
            "areas of expertise",
            "competencies",
            "craft & toolkit",
            "skills & tools",
            "technical expertise",
            "skills summary",
        ),
    ),
    SectionSpec(
        id="projects",
        name="Projects",
        is_core=False,
        aliases=(
            "projects",
            "key projects",
            "personal projects",
            "academic projects",
            "selected projects",
            "engineering projects",
            "technical projects",
            "notable projects",
            "portfolio projects",
            "projects & open source",
            "open source projects",
            "capstone projects",
        ),
    ),
    SectionSpec(
        id="certifications",
        name="Certifications",
        is_core=False,
        aliases=(
            "certifications",
            "licenses & certifications",
            "licenses and certifications",
            "professional certifications",
            "certificates",
            "credentials",
            "courses & certifications",
            "training & certifications",
            "certifications & licenses",
            "licenses",
            "relevant coursework & certifications",
        ),
    ),
    SectionSpec(
        id="achievements",
        name="Achievements",
        is_core=False,
        aliases=(
            "achievements",
            "honors & awards",
            "honors and awards",
            "awards & honors",
            "awards",
            "honors",
            "accomplishments",
            "key achievements",
            "recognition",
            "distinctions",
            "scholarships & awards",
            "awards & achievements",
        ),
    ),
    SectionSpec(
        id="publications",
        name="Publications",
        is_core=False,
        aliases=(
            "publications",
            "research & publications",
            "research and publications",
            "papers",
            "patents & publications",
            "publications & patents",
            "research work",
            "published work",
            "articles & publications",
            "academic publications",
        ),
    ),
    SectionSpec(
        id="leadership",
        name="Leadership / Extracurricular Activities",
        is_core=False,
        aliases=(
            "leadership / extracurricular activities",
            "leadership & extracurricular activities",
            "leadership and extracurricular activities",
            "leadership",
            "leadership experience",
            "extracurricular activities",
            "extracurriculars",
            "leadership & activities",
            "leadership and activities",
            "volunteer experience",
            "volunteering",
            "community involvement",
            "activities",
            "activities & leadership",
            "organizations",
            "campus involvement",
            "positions of responsibility",
            "co-curricular activities",
            "student organizations",
            "clubs & activities",
        ),
    ),
)

# Build quick alias lookup (longest first to avoid partial collisions)
_ALIAS_LOOKUP: list[tuple[str, SectionSpec]] = []
for _spec in SECTION_SPECS:
    for _alias in _spec.aliases:
        _ALIAS_LOOKUP.append((_alias.lower(), _spec))
_ALIAS_LOOKUP.sort(key=lambda item: len(item[0]), reverse=True)

EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
PHONE_RE = re.compile(
    r"(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}(?!\d)"
)
LINKEDIN_RE = re.compile(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w-]+", re.I)
GITHUB_RE = re.compile(r"(?:https?://)?(?:www\.)?github\.com/[\w-]+", re.I)
PORTFOLIO_RE = re.compile(
    r"(?:https?://)?(?:www\.)?(?!linkedin\.com|github\.com)[a-z0-9-]+\.(?:dev|io|co|me|design|tech|app|org|com)(?:/[\w./-]*)?",
    re.I,
)
LOCATION_RE = re.compile(
    r"\b([A-Z][a-zA-Z .'-]{1,22},\s*(?:[A-Z]{2}|India|UK|Canada|Germany|Australia|Singapore|Remote))\b"
)


def _clean_heading_candidate(line: str) -> str:
    cleaned = re.sub(r"^[\s•\-–—*#|:·]+", "", line).strip()
    cleaned = re.sub(r"[:\-–—|\s]+$", "", cleaned).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned


def _match_heading_line(line: str) -> tuple[SectionSpec | None, str | None, str | None, int]:
    """
    Detect whether a line is a standalone section heading OR an inline heading
    (e.g. 'SKILLS: React, Python, SQL').
    Returns (spec, matched_heading_text, inline_remainder, confidence).
    """
    stripped = line.strip()
    if not stripped or len(stripped) > 220:
        return None, None, None, 0

    # 1. Check standalone heading (short line <= 58 chars, <= 6 words)
    cleaned_full = _clean_heading_candidate(stripped)
    lower_full = cleaned_full.lower()
    if len(cleaned_full) <= 58 and len(cleaned_full.split()) <= 6:
        for alias, spec in _ALIAS_LOOKUP:
            if lower_full == alias:
                conf = 96 if alias == spec.name.lower() else 92
                return spec, cleaned_full, None, conf

    # 2. Check inline colon heading (e.g. "PROFESSIONAL SUMMARY: 6 years...")
    if ":" in stripped:
        prefix, remainder = stripped.split(":", 1)
        cleaned_prefix = _clean_heading_candidate(prefix)
        lower_prefix = cleaned_prefix.lower()
        if 2 <= len(cleaned_prefix) <= 44 and len(cleaned_prefix.split()) <= 5:
            for alias, spec in _ALIAS_LOOKUP:
                if lower_prefix == alias:
                    return spec, cleaned_prefix, remainder.strip(), 88

    # 3. Check fuzzy standalone heading containing an alias (e.g. "Relevant Technical Skills")
    if len(cleaned_full) <= 46 and len(cleaned_full.split()) <= 5 and not cleaned_full.endswith("."):
        # Exclude lines that contain dates or email addresses
        if not re.search(r"\b(19|20)\d{2}\b", cleaned_full) and "@" not in cleaned_full:
            for alias, spec in _ALIAS_LOOKUP:
                if len(alias) >= 6 and re.search(rf"\b{re.escape(alias)}\b", lower_full):
                    return spec, cleaned_full, None, 84

    return None, None, None, 0


def _extract_contact_details(lines: list[str], raw_text: str) -> dict[str, Any]:
    top_text = "\n".join(lines[:12])
    email_m = EMAIL_RE.search(top_text) or EMAIL_RE.search(raw_text)
    phone_m = PHONE_RE.search(top_text) or PHONE_RE.search(raw_text)
    linkedin_m = LINKEDIN_RE.search(top_text) or LINKEDIN_RE.search(raw_text)
    github_m = GITHUB_RE.search(top_text) or GITHUB_RE.search(raw_text)
    location_m = LOCATION_RE.search(top_text)

    # Portfolio excludes email domains
    text_no_email = EMAIL_RE.sub("", top_text)
    portfolio_m = PORTFOLIO_RE.search(text_no_email)

    return {
        "email": email_m.group(0) if email_m else None,
        "phone": phone_m.group(0).strip() if phone_m else None,
        "linkedin": linkedin_m.group(0) if linkedin_m else None,
        "github": github_m.group(0) if github_m else None,
        "portfolio": portfolio_m.group(0) if portfolio_m else None,
        "location": location_m.group(1) if location_m else None,
    }


def _confidence_label(score: int) -> str:
    if score >= 85:
        return "High"
    if score >= 60:
        return "Medium"
    if score > 0:
        return "Low"
    return "Not Detected"


def detect_sections(lines: list[str], raw_text: str) -> dict[str, Any]:
    """
    Detect all 11 resume sections, extract each section's text content,
    identify heading style consistency, and extract structured contact info.
    """
    contact_details = _extract_contact_details(lines, raw_text)

    section_hits: dict[str, dict[str, Any]] = {}
    heading_styles: list[str] = []
    heading_texts: list[str] = []

    current_section_id: str | None = None
    preamble_lines: list[str] = []

    for idx, line in enumerate(lines):
        spec, heading_text, inline_rest, conf = _match_heading_line(line)
        if spec is not None and heading_text is not None:
            current_section_id = spec.id
            heading_texts.append(heading_text)
            if heading_text.isupper():
                heading_styles.append("UPPERCASE")
            elif heading_text.istitle():
                heading_styles.append("Title Case")
            else:
                heading_styles.append("Mixed")

            if spec.id not in section_hits:
                section_hits[spec.id] = {
                    "matched_heading": heading_text,
                    "confidence": conf,
                    "lines": [],
                    "inferred": False,
                    "start_index": idx,
                }
            if inline_rest:
                section_hits[spec.id]["lines"].append(inline_rest)
        else:
            if current_section_id is None:
                preamble_lines.append(line)
            else:
                section_hits[current_section_id]["lines"].append(line)

    # Populate Contact Information from preamble + extracted contact fields
    contact_fields_found = [k for k, v in contact_details.items() if v]
    if "contact" not in section_hits:
        contact_lines = [
            ln
            for ln in preamble_lines[:6]
            if any(
                pat.search(ln)
                for pat in (EMAIL_RE, PHONE_RE, LINKEDIN_RE, GITHUB_RE, LOCATION_RE)
            )
            or (len(ln.split()) <= 5 and idx_is_name_like(ln))
        ]
        if not contact_lines and preamble_lines:
            contact_lines = preamble_lines[:3]

        if contact_fields_found:
            conf = min(98, 65 + len(contact_fields_found) * 9)
            section_hits["contact"] = {
                "matched_heading": "Document Header Block",
                "confidence": conf,
                "lines": contact_lines,
                "inferred": True,
            }

    # Content-pattern fallbacks so differently-worded or untitled sections aren't falsely missed
    # 1. Untitled Summary in preamble (a multi-word narrative paragraph before the first heading)
    if "summary" not in section_hits:
        narrative_preamble = [
            ln
            for ln in preamble_lines[1:]
            if len(ln.split()) >= 12
            and not EMAIL_RE.search(ln)
            and not PHONE_RE.search(ln)
        ]
        if narrative_preamble:
            section_hits["summary"] = {
                "matched_heading": "Untitled Opening Paragraph",
                "confidence": 68,
                "lines": narrative_preamble[:3],
                "inferred": True,
            }

    # 2. Education content fallback (degree + institution cue)
    if "education" not in section_hits:
        edu_lines = [
            ln
            for ln in lines
            if re.search(
                r"\b(b\.?s\.?|b\.?a\.?|b\.?tech|b\.?e\.?|m\.?s\.?|m\.?tech|mba|ph\.?d|bachelor|master|university|institute of technology|college)\b",
                ln,
                re.I,
            )
        ]
        if edu_lines:
            section_hits["education"] = {
                "matched_heading": "Inferred from Degree/Institution Cues",
                "confidence": 72,
                "lines": edu_lines[:4],
                "inferred": True,
            }

    # 3. Internships fallback inside Work Experience
    if "internships" not in section_hits:
        intern_lines = [
            ln
            for ln in lines
            if re.search(r"\b(intern|internship|co-op|summer analyst|trainee)\b", ln, re.I)
        ]
        if intern_lines:
            section_hits["internships"] = {
                "matched_heading": "Detected Within Experience Entries",
                "confidence": 74,
                "lines": intern_lines[:4],
                "inferred": True,
            }

    # 4. Certifications fallback
    if "certifications" not in section_hits:
        cert_lines = [
            ln
            for ln in lines
            if re.search(
                r"\b(aws certified|azure certified|google cloud certified|pmp|scrum master|cissp|cfa|certified\s+[a-z]+)\b",
                ln,
                re.I,
            )
        ]
        if cert_lines:
            section_hits["certifications"] = {
                "matched_heading": "Inferred from Credential Mentions",
                "confidence": 66,
                "lines": cert_lines[:3],
                "inferred": True,
            }

    # Build final ordered list of all 11 sections
    sections_output: list[dict[str, Any]] = []
    detected_sections: list[dict[str, Any]] = []
    missing_sections: list[dict[str, Any]] = []

    for spec in SECTION_SPECS:
        hit = section_hits.get(spec.id)
        if hit and (hit["lines"] or spec.id == "contact"):
            content_lines = hit["lines"]
            content_text = "\n".join(content_lines).strip()
            conf = int(hit["confidence"])
            if spec.id == "contact":
                found_str = ", ".join(k.title() for k in contact_fields_found) or "header text"
                note = f"Detected via {hit['matched_heading']} ({found_str})."
            elif hit.get("inferred"):
                note = (
                    f"Detected via {hit['matched_heading']} ({len(content_lines)} line(s)). "
                    "Adding a clear standard heading can strengthen parser mapping."
                )
            else:
                note = (
                    f"Matched heading \"{hit['matched_heading']}\" "
                    f"({len(content_lines)} extracted line(s))."
                )

            item = {
                "id": spec.id,
                "name": spec.name,
                "isCore": spec.is_core,
                "detected": True,
                "status": "pass" if conf >= 75 else "warn",
                "matchedHeading": hit["matched_heading"],
                "confidence": conf,
                "confidenceLabel": _confidence_label(conf),
                "content": content_text,
                "contentLines": content_lines[:18],
                "lineCount": len(content_lines),
                "note": note,
            }
            sections_output.append(item)
            detected_sections.append(item)
        else:
            item = {
                "id": spec.id,
                "name": spec.name,
                "isCore": spec.is_core,
                "detected": False,
                "status": "warn" if spec.is_core else "neutral",
                "matchedHeading": None,
                "confidence": 0,
                "confidenceLabel": "Not Detected",
                "content": "",
                "contentLines": [],
                "lineCount": 0,
                "note": (
                    f"Core section not detected under standard or alternative headings. "
                    f"Consider adding a clear \"{spec.name}\" section."
                    if spec.is_core
                    else f"Optional section not present; include \"{spec.name}\" if relevant to your background."
                ),
            }
            sections_output.append(item)
            missing_sections.append(item)

    unique_heading_styles = sorted(set(heading_styles))

    return {
        "sections": sections_output,
        "detectedSections": detected_sections,
        "missingSections": missing_sections,
        "contactDetails": contact_details,
        "headingTexts": heading_texts,
        "headingStyles": unique_heading_styles,
        "coreDetectedCount": sum(1 for s in sections_output if s["isCore"] and s["detected"]),
        "coreTotalCount": sum(1 for s in sections_output if s["isCore"]),
    }


def idx_is_name_like(line: str) -> bool:
    words = [w for w in line.split() if w.isalpha()]
    return 2 <= len(words) <= 4 and all(w[0].isupper() for w in words)
