"""
Transparent rule-based Resume Quality & Parsing Checks.

Covers three pillars:
  1. Parsing Compatibility (extractable text, contact details, reading order,
     document structure, unsupported content where detectable)
  2. Formatting (excessive columns, unusual symbols, inconsistent headings,
     excessive whitespace, unreadable/malformed text, font & layout issues)
  3. Content (weak action verbs, missing measurable achievements, repetitive
     phrases, vague statements, grammar & clarity suggestions)

Every finding returns: status, explanation, whyItMatters, suggestedImprovement,
and optional evidence snippets observed directly in the document.
"""

from __future__ import annotations

import re
from collections import Counter
from typing import Any

from .extractor import ExtractedDocument

WEAK_VERB_PATTERNS: tuple[tuple[str, str], ...] = (
    (r"\bresponsible for\b", "responsible for"),
    (r"\bworked on\b", "worked on"),
    (r"\bhelped with\b", "helped with"),
    (r"\bhelped to\b", "helped to"),
    (r"\bassisted with\b", "assisted with"),
    (r"\bassisted in\b", "assisted in"),
    (r"\bhandled\b", "handled"),
    (r"\btasked with\b", "tasked with"),
    (r"\bduties included\b", "duties included"),
    (r"\binvolved in\b", "involved in"),
    (r"\bparticipated in\b", "participated in"),
    (r"\bwas part of\b", "was part of"),
)

VAGUE_PHRASES: tuple[str, ...] = (
    "hardworking",
    "hard-working",
    "team player",
    "go-getter",
    "self-starter",
    "results-driven",
    "detail-oriented",
    "passionate about",
    "fast learner",
    "quick learner",
    "synergy",
    "thought leader",
    "best-of-breed",
    "various tasks",
    "multiple projects",
    "etc.",
)

METRIC_RE = re.compile(
    r"(\d+(?:\.\d+)?\s*%|\$\s*\d+(?:,\d{3})*(?:\.\d+)?[kKmMbB]?|\b\d+(?:\.\d+)?x\b|\b\d+\+|\b\d{1,3}(?:,\d{3})+\b|\b\d+\s*(?:ms|sec|seconds|minutes|hours|days|weeks|months|users|customers|clients|engineers|developers|teams|squads|projects|apps|services|requests|endpoints|pipelines|models)\b)",
    re.I,
)

FIRST_PERSON_RE = re.compile(r"\b(I|me|my|myself|we|our)\b")
PASSIVE_VOICE_RE = re.compile(r"\b(was|were|been|being)\s+[a-z]{4,}ed\b", re.I)
EMOJI_OR_DECOR_RE = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
UNUSUAL_SYMBOL_RE = re.compile(r"[★☆✦✧❖◆◇►▶➔➜➤✔✓✗✘☎☏✉✦]")


def _finding(
    finding_id: str,
    label: str,
    status: str,
    explanation: str,
    why_it_matters: str,
    suggested_improvement: str,
    evidence: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "id": finding_id,
        "label": label,
        "status": status,  # "pass" | "warn" | "risk"
        "explanation": explanation,
        "detail": explanation,  # backwards-compatible alias
        "whyItMatters": why_it_matters,
        "suggestedImprovement": suggested_improvement,
        "evidence": (evidence or [])[:4],
    }


def _extract_experience_bullets(sections_result: dict[str, Any], all_lines: list[str]) -> list[str]:
    """Collect bullet / accomplishment lines from Work Experience, Internships, and Projects."""
    target_ids = {"experience", "internships", "projects"}
    candidate_lines: list[str] = []
    for sec in sections_result.get("sections", []):
        if sec["id"] in target_ids and sec.get("detected"):
            candidate_lines.extend(sec.get("contentLines", []))

    if not candidate_lines:
        candidate_lines = all_lines

    bullets: list[str] = []
    for ln in candidate_lines:
        stripped = ln.strip()
        if not stripped:
            continue
        is_bullet = bool(re.match(r"^[•\-–—*▪◦]\s*", stripped))
        word_len = len(stripped.split())
        # Treat explicit bullets or substantial accomplishment sentences (>= 7 words)
        if is_bullet or (word_len >= 8 and not re.search(r"@[\w.-]+\.\w+", stripped)):
            clean = re.sub(r"^[•\-–—*▪◦]\s*", "", stripped).strip()
            if len(clean.split()) >= 5:
                bullets.append(clean)
    return bullets


def run_quality_checks(
    doc: ExtractedDocument,
    sections_result: dict[str, Any],
) -> dict[str, Any]:
    """Run all transparent Parsing Compatibility, Formatting, and Content checks."""
    meta = doc.metadata
    contact = sections_result.get("contactDetails", {})
    lines = doc.lines
    raw_text = doc.raw_text

    # =========================================================================
    # 1. PARSING COMPATIBILITY CHECKS
    # =========================================================================
    parsing_checks: list[dict[str, Any]] = []

    # 1a. Extractable text
    if doc.needs_ocr:
        parsing_checks.append(
            _finding(
                "parse-text",
                "Extractable Text Layer",
                "risk",
                doc.ocr_reason or "Very little selectable text was extracted from this document.",
                "Automated parsers read text layers rather than pixels; image-only scans often parse as empty profiles.",
                "Export your resume directly as a selectable-text PDF or DOCX from Word, Google Docs, or LaTeX, or run OCR before submitting.",
            )
        )
    elif doc.word_count < 80:
        parsing_checks.append(
            _finding(
                "parse-text",
                "Extractable Text Layer",
                "warn",
                f"Extracted only {doc.word_count} words ({doc.char_count} characters) via {meta.get('extractor')}.",
                "Unusually low word counts can signal partially flattened graphics or incomplete text layers.",
                "Open the file and test Ctrl+A / Ctrl+C to confirm all sections highlight as selectable text.",
            )
        )
    else:
        parsing_checks.append(
            _finding(
                "parse-text",
                "Extractable Text Layer",
                "pass",
                f"Cleanly extracted {doc.word_count} words ({doc.char_count} characters) across {doc.page_count} page(s) using {meta.get('extractor')}.",
                "A clean selectable text layer ensures applicant tracking tools and recruiters can index and search your resume reliably.",
                "Keep exporting directly from text-based editors rather than printing to image or flattening text.",
            )
        )

    # 1b. Contact details extraction
    found_contact = [k for k in ("email", "phone", "linkedin", "github", "location") if contact.get(k)]
    missing_core_contact = [k for k in ("email", "phone") if not contact.get(k)]
    if meta.get("header_only_contact"):
        parsing_checks.append(
            _finding(
                "parse-contact",
                "Contact Details Placement",
                "warn",
                "Contact details were found inside the document's running Word header/footer rather than the main body.",
                "Some older recruiting parsers skip native document headers and footers, causing missing candidate contact fields.",
                "Move your name, email, phone, and links into the top block of the main document body on page 1.",
                evidence=[meta.get("header_footer_text", "")[:140]] if meta.get("header_footer_text") else [],
            )
        )
    elif missing_core_contact:
        parsing_checks.append(
            _finding(
                "parse-contact",
                "Contact Details Extraction",
                "warn",
                f"Detected {', '.join(found_contact) or 'no standard contact links'}, but could not find: {', '.join(missing_core_contact)}.",
                "Recruiters rely on parsed email and phone fields to reach candidates and deduplicate profiles.",
                f"Place a clearly formatted {' and '.join(missing_core_contact)} near the top of page 1 in plain text.",
            )
        )
    else:
        parsing_checks.append(
            _finding(
                "parse-contact",
                "Contact Details Extraction",
                "pass",
                f"Standard contact signals cleanly parsed in body text: {', '.join(found_contact)}.",
                "Body-level contact lines parse reliably across modern and legacy recruiting systems.",
                "Keep contact information in plain text (avoid icons replacing labels or embedding contact info inside images).",
                evidence=[v for v in (contact.get("email"), contact.get("phone"), contact.get("linkedin")) if v],
            )
        )

    # 1c. Reading order & column structure
    est_cols = int(meta.get("estimated_columns", 1))
    multi_col_tables = int(meta.get("multi_column_tables", 0))
    if est_cols >= 2 or multi_col_tables > 0:
        parsing_checks.append(
            _finding(
                "parse-reading-order",
                "Linear Reading Order",
                "warn",
                f"Detected an estimated {est_cols}-column layout"
                + (f" ({multi_col_tables} multi-column Word table(s))" if multi_col_tables else " based on side-by-side text block positions."),
                "Multi-column sidebars and layout tables can cause text extractors to interleave skills with unrelated experience bullets.",
                "Use a single-column top-to-bottom layout with clear horizontal section dividers and right-aligned date tabs.",
            )
        )
    else:
        parsing_checks.append(
            _finding(
                "parse-reading-order",
                "Linear Reading Order",
                "pass",
                "Single-column top-to-bottom text flow detected with natural chronological block order.",
                "Linear reading order preserves job titles, employers, dates, and bullets in sequence across text parsers.",
                "Maintain a single-column reading flow as you add new roles or projects.",
            )
        )

    # 1d. Document structure & core section presence
    core_found = sections_result.get("coreDetectedCount", 0)
    core_total = sections_result.get("coreTotalCount", 5)
    if core_found >= 4:
        parsing_checks.append(
            _finding(
                "parse-structure",
                "Document Section Structure",
                "pass",
                f"{core_found} of {core_total} core resume sections were cleanly structured and detected.",
                "Predictable section hierarchy helps parsers classify work history, education, and skills into structured candidate fields.",
                "Ensure every major section uses a standalone heading separated by clear spacing.",
            )
        )
    else:
        parsing_checks.append(
            _finding(
                "parse-structure",
                "Document Section Structure",
                "warn",
                f"Only {core_found} of {core_total} core resume sections were clearly detected.",
                "When core headings are absent or buried inline, parsers may merge work history into generic text blocks.",
                "Add clear standalone headings for Contact, Summary, Work Experience, Technical Skills, and Education.",
            )
        )

    # 1e. Unsupported / complex content (images, text boxes, tables)
    embedded_images = int(meta.get("embedded_images", 0))
    textbox_count = int(meta.get("textbox_count", 0))
    table_count = int(meta.get("table_count", 0))
    unsupported_notes: list[str] = []
    if textbox_count > 0:
        unsupported_notes.append(f"{textbox_count} Word text box(es)")
    if table_count > 0:
        unsupported_notes.append(f"{table_count} embedded table(s)")
    if embedded_images > 0:
        unsupported_notes.append(f"{embedded_images} embedded image(s)")

    if textbox_count > 0 or (embedded_images >= 2):
        parsing_checks.append(
            _finding(
                "parse-unsupported",
                "Complex / Non-Text Elements",
                "warn",
                f"Detected potentially parser-hostile elements: {', '.join(unsupported_notes)}.",
                "Floating text boxes, skill-bar graphics, and embedded images are frequently skipped or extracted out of order by text parsers.",
                "Replace floating text boxes and image badges with standard styled paragraphs and plain-text labels.",
            )
        )
    elif unsupported_notes:
        parsing_checks.append(
            _finding(
                "parse-unsupported",
                "Complex / Non-Text Elements",
                "warn" if table_count > 0 else "pass",
                f"Minor non-paragraph elements observed: {', '.join(unsupported_notes)}.",
                "While simple images (like a clean logo) are usually ignored harmlessly, layout tables or text inside graphics may not parse.",
                "Confirm no important text, dates, or skill names reside inside images or multi-column tables.",
            )
        )
    else:
        parsing_checks.append(
            _finding(
                "parse-unsupported",
                "Complex / Non-Text Elements",
                "pass",
                "No floating text boxes, layout tables, or heavy embedded graphics detected.",
                "Pure text-and-paragraph structure minimizes parsing errors across diverse recruiting systems.",
                "Continue avoiding graphic skill ratings, embedded charts, and floating text boxes.",
            )
        )

    # =========================================================================
    # 2. FORMATTING CHECKS
    # =========================================================================
    formatting_checks: list[dict[str, Any]] = []

    # 2a. Excessive columns
    if est_cols >= 3:
        formatting_checks.append(
            _finding(
                "fmt-columns",
                "Column Complexity",
                "risk",
                f"Estimated {est_cols} side-by-side text columns detected.",
                "Three or more columns compress line widths, create awkward wrapping, and frequently break parser reading order.",
                "Consolidate into a clean single-column layout (or at most simple inline metadata rows).",
            )
        )
    elif est_cols == 2:
        formatting_checks.append(
            _finding(
                "fmt-columns",
                "Column Complexity",
                "warn",
                "A two-column layout pattern was detected on at least one page.",
                "Two-column templates look compact visually but can misalign experience descriptions and sidebar skills in older text parsers.",
                "Consider a single-column editorial layout for maximum readability and parsing consistency.",
            )
        )
    else:
        formatting_checks.append(
            _finding(
                "fmt-columns",
                "Column Complexity",
                "pass",
                "Clean single-column layout detected with no multi-column splitting.",
                "Single-column resumes scan naturally from top to bottom for both automated tools and human reviewers.",
                "Keep sections stacked vertically with generous margins.",
            )
        )

    # 2b. Unusual symbols & emojis
    emoji_hits = EMOJI_OR_DECOR_RE.findall(raw_text)
    decor_hits = UNUSUAL_SYMBOL_RE.findall(raw_text)
    pua_count = int(meta.get("private_use_symbol_count", 0))
    total_unusual = len(emoji_hits) + len(decor_hits) + pua_count
    if total_unusual > 0:
        sample_syms = sorted(set(emoji_hits + decor_hits))[:6]
        formatting_checks.append(
            _finding(
                "fmt-symbols",
                "Unusual Symbols & Decorative Glyphs",
                "warn",
                f"Detected {total_unusual} decorative symbol(s), emoji(s), or icon-font character(s)"
                + (f" ({' '.join(sample_syms)})" if sample_syms else "")
                + ".",
                "Custom icon fonts (private-use Unicode glyphs) and emojis often render as empty boxes or garbled characters in plain-text recruiting views.",
                "Use standard bullets (• or -) and plain words ('Email:', 'LinkedIn:') instead of icon fonts or emojis.",
            )
        )
    else:
        formatting_checks.append(
            _finding(
                "fmt-symbols",
                "Unusual Symbols & Decorative Glyphs",
                "pass",
                "No emojis, decorative icon-font glyphs, or unusual symbols detected.",
                "Standard punctuation and bullets render reliably across every browser, PDF viewer, and parser.",
                "Continue using standard bullet markers and plain ASCII/Unicode punctuation.",
            )
        )

    # 2c. Heading consistency
    heading_styles = sections_result.get("headingStyles", [])
    heading_texts = sections_result.get("headingTexts", [])
    if len(heading_styles) >= 2:
        formatting_checks.append(
            _finding(
                "fmt-headings",
                "Section Heading Consistency",
                "warn",
                f"Mixed heading capitalization styles found across detected sections ({', '.join(heading_styles)}).",
                "Consistent heading styling makes it effortless for hiring managers to skim sections in seconds.",
                "Standardize all major section headings to one style — either ALL CAPS (e.g., WORK EXPERIENCE) or Title Case (e.g., Work Experience).",
                evidence=heading_texts[:5],
            )
        )
    elif heading_texts:
        formatting_checks.append(
            _finding(
                "fmt-headings",
                "Section Heading Consistency",
                "pass",
                f"Section headings follow a consistent {heading_styles[0]} style across {len(heading_texts)} detected headings.",
                "Uniform heading conventions establish clear visual hierarchy and predictable structure.",
                "Maintain the same casing and spacing whenever adding new sections.",
                evidence=heading_texts[:5],
            )
        )
    else:
        formatting_checks.append(
            _finding(
                "fmt-headings",
                "Section Heading Consistency",
                "warn",
                "No standalone standard section headings were clearly isolated.",
                "Without clear section dividers, readers and parsers struggle to distinguish experience from education or skills.",
                "Introduce clean standalone headings for Summary, Experience, Skills, and Education.",
            )
        )

    # 2d. Excessive whitespace
    blank_runs = int(meta.get("blank_line_runs", 0))
    multi_space_lines = [ln for ln in lines if "   " in ln]
    if blank_runs >= 4 or len(multi_space_lines) >= 6:
        formatting_checks.append(
            _finding(
                "fmt-whitespace",
                "Whitespace & Spacing Balance",
                "warn",
                f"Detected {blank_runs} large vertical gap(s) or repeated blank-line runs.",
                "Manual blank lines and space-bar alignment create uneven page breaks and fragmented text extraction.",
                "Use paragraph spacing (e.g., 4–8 pt after paragraphs) and tab stops rather than repeated empty Enter lines or spaces.",
            )
        )
    else:
        formatting_checks.append(
            _finding(
                "fmt-whitespace",
                "Whitespace & Spacing Balance",
                "pass",
                "No excessive blank-line runs or irregular spacing artifacts detected.",
                "Controlled spacing preserves clean density and predictable pagination.",
                "Keep margins around 0.5–0.8 inches with consistent spacing between roles.",
            )
        )

    # 2e. Unreadable / malformed text
    unreadable_chars = int(meta.get("unreadable_char_count", 0))
    garbled_tokens = re.findall(r"\b[bcdfghjklmnpqrstvwxz]{7,}\b", raw_text, re.I)
    if unreadable_chars > 0 or len(garbled_tokens) >= 4:
        formatting_checks.append(
            _finding(
                "fmt-malformed",
                "Text Encoding & Legibility",
                "risk" if unreadable_chars > 0 else "warn",
                f"Detected {unreadable_chars} replacement character(s) () and {len(garbled_tokens)} potentially malformed token(s).",
                "Broken font encodings or custom ligatures can turn critical skills and job titles into unreadable gibberish.",
                "Re-export with standard embedded fonts (Calibri, Inter, Georgia, Arial, or Helvetica) and avoid non-standard ligature subsets.",
                evidence=garbled_tokens[:4],
            )
        )
    else:
        formatting_checks.append(
            _finding(
                "fmt-malformed",
                "Text Encoding & Legibility",
                "pass",
                "Extracted text is clean UTF-8 with no encoding replacement glyphs () or garbled text artifacts.",
                "Clean character encoding ensures keywords and role titles remain accurately searchable.",
                "Verify text copy-paste whenever switching fonts or PDF exporters.",
            )
        )

    # 2f. Font & layout inspection (where supported)
    font_families = meta.get("font_families", [])
    font_count = int(meta.get("font_count", 0))
    min_font = meta.get("min_font_size")
    body_font = meta.get("body_font_size")
    if font_count > 0 or body_font is not None:
        font_issues: list[str] = []
        if font_count > 4:
            font_issues.append(f"{font_count} different font families detected ({', '.join(font_families[:5])})")
        if min_font is not None and min_font < 8.0:
            font_issues.append(f"very small text detected ({min_font}pt)")
        if body_font is not None and body_font > 13.5:
            font_issues.append(f"oversized body font ({body_font}pt)")

        if font_issues:
            formatting_checks.append(
                _finding(
                    "fmt-fonts",
                    "Typography & Font Hygiene",
                    "warn",
                    f"Font inspection flagged: {'; '.join(font_issues)}.",
                    "Too many fonts or sub-8pt text reduces visual polish and makes resumes tiring to review on screen.",
                    "Limit your resume to 1–2 complementary fonts with body text between 9.5pt and 11.5pt.",
                )
            )
        else:
            size_note = f" (body ~{body_font}pt, min {min_font}pt)" if body_font else ""
            fam_note = f": {', '.join(font_families[:4])}" if font_families else ""
            formatting_checks.append(
                _finding(
                    "fmt-fonts",
                    "Typography & Font Hygiene",
                    "pass",
                    f"Clean typography detected ({font_count} font family/families{fam_note}){size_note}.",
                    "Restrained, legible typography keeps focus on your accomplishments and exports reliably.",
                    "Maintain consistent body sizing (10–11pt) and clear heading contrast.",
                )
            )
    else:
        formatting_checks.append(
            _finding(
                "fmt-fonts",
                "Document Length & Density",
                "pass" if 220 <= doc.word_count <= 1300 else "warn",
                f"{doc.word_count} words across ~{doc.page_count} page(s) ({doc.file_size_bytes / 1024:.1f} KB).",
                "Most recruiters prefer concise 1-page (early career) or 2-page (experienced) resumes with balanced scannability.",
                "Aim for 350–950 words focused on recent, high-impact experience.",
            )
        )

    # =========================================================================
    # 3. CONTENT QUALITY CHECKS
    # =========================================================================
    content_checks: list[dict[str, Any]] = []
    bullets = _extract_experience_bullets(sections_result, lines)

    # 3a. Weak action verbs
    weak_matches: list[str] = []
    weak_evidence: list[str] = []
    for ln in bullets or lines:
        for pat, label_phrase in WEAK_VERB_PATTERNS:
            if re.search(pat, ln, re.I):
                weak_matches.append(label_phrase)
                if len(weak_evidence) < 3:
                    weak_evidence.append(f'"{label_phrase}" in: {ln[:120]}')
                break

    if weak_matches:
        unique_weak = sorted(set(weak_matches))
        content_checks.append(
            _finding(
                "cnt-weak-verbs",
                "Action Verb Strength",
                "warn",
                f"Found {len(weak_matches)} passive or weak opening phrase(s): {', '.join(unique_weak[:5])}.",
                "Phrases like 'responsible for' or 'worked on' describe job duties rather than ownership and concrete impact.",
                "Lead bullets with strong, specific verbs such as Architected, Built, Reduced, Automated, Led, Launched, or Optimized.",
                evidence=weak_evidence,
            )
        )
    else:
        content_checks.append(
            _finding(
                "cnt-weak-verbs",
                "Action Verb Strength",
                "pass",
                "No common weak filler openers ('responsible for', 'worked on', 'helped with') were detected.",
                "Direct action verbs immediately signal ownership and scope during a recruiter's first skim.",
                "Keep starting each accomplishment bullet with a varied, high-agency past- or present-tense verb.",
            )
        )

    # 3b. Measurable achievements
    metric_bullets = [b for b in bullets if METRIC_RE.search(b)]
    bullet_total = len(bullets)
    metric_ratio = (len(metric_bullets) / bullet_total) if bullet_total > 0 else 0.0

    if bullet_total == 0:
        content_checks.append(
            _finding(
                "cnt-metrics",
                "Measurable Achievements",
                "warn",
                "Could not isolate structured accomplishment bullets to measure quantification density.",
                "Hiring teams look for clear bulleted outcomes backed by metrics (percentages, revenue, latency, scale).",
                "Format experience entries as concise 1–2 line bullets that pair an action with a measurable result.",
            )
        )
    elif len(metric_bullets) == 0 or metric_ratio < 0.30:
        content_checks.append(
            _finding(
                "cnt-metrics",
                "Measurable Achievements",
                "warn",
                f"Only {len(metric_bullets)} of {bullet_total} experience/project bullets ({int(metric_ratio * 100)}%) include quantified metrics or scale.",
                "Numbers anchor your scope and impact, differentiating real outcomes from generic task lists.",
                "Add concrete indicators where accurate: % latency/cost reduction, users served, revenue influenced, team size, or delivery speed.",
                evidence=[b[:120] for b in bullets if not METRIC_RE.search(b)][:3],
            )
        )
    else:
        content_checks.append(
            _finding(
                "cnt-metrics",
                "Measurable Achievements",
                "pass",
                f"{len(metric_bullets)} of {bullet_total} experience/project bullets ({int(metric_ratio * 100)}%) include quantified metrics or scope indicators.",
                "Quantified achievements help hiring managers quickly verify seniority and business impact.",
                "Ensure every metric has clear context (baseline vs. after, timeframe, or system scale).",
                evidence=[b[:120] for b in metric_bullets[:3]],
            )
        )

    # 3c. Repetitive starting verbs / phrases
    starting_verbs: list[str] = []
    for b in bullets:
        first_word = re.sub(r"[^A-Za-z]", "", b.split()[0]).lower() if b.split() else ""
        if len(first_word) >= 4:
            starting_verbs.append(first_word)

    verb_counts = Counter(starting_verbs)
    repeated_verbs = [(v, c) for v, c in verb_counts.most_common() if c >= 3]
    if repeated_verbs:
        rep_str = ", ".join(f'"{v.title()}" ({c}x)' for v, c in repeated_verbs[:4])
        content_checks.append(
            _finding(
                "cnt-repetition",
                "Phrase & Verb Variety",
                "warn",
                f"Repetitive bullet starters detected: {rep_str}.",
                "Repeating the same opening verb makes distinct contributions blur together during fast scanning.",
                "Vary your opening verbs to reflect different facets of your work (e.g., Designed, Implemented, Mentored, Scaled, Audited).",
            )
        )
    else:
        content_checks.append(
            _finding(
                "cnt-repetition",
                "Phrase & Verb Variety",
                "pass",
                "No excessive repetition in bullet-point starting verbs was detected.",
                "Varied phrasing highlights breadth of responsibility without sounding formulaic.",
                "Continue pairing distinct verbs with specific technical or business outcomes.",
            )
        )

    # 3d. Vague statements / unsupported buzzwords
    vague_hits: list[str] = []
    vague_evidence: list[str] = []
    lower_raw = raw_text.lower()
    for phrase in VAGUE_PHRASES:
        if re.search(rf"\b{re.escape(phrase)}\b", lower_raw):
            vague_hits.append(phrase)
            for ln in lines:
                if phrase in ln.lower():
                    vague_evidence.append(f'"{phrase}" in: {ln[:120]}')
                    break

    if vague_hits:
        content_checks.append(
            _finding(
                "cnt-vague",
                "Specificity vs. Vague Buzzwords",
                "warn",
                f"Found {len(vague_hits)} vague or unsupported self-descriptor(s): {', '.join(vague_hits[:5])}.",
                "Generic traits ('hardworking', 'team player', 'results-driven') carry little weight compared to concrete project proof.",
                "Replace subjective buzzwords with brief evidence showing the collaboration, rigor, or results in action.",
                evidence=vague_evidence[:3],
            )
        )
    else:
        content_checks.append(
            _finding(
                "cnt-vague",
                "Specificity vs. Vague Buzzwords",
                "pass",
                "No common cliché buzzwords ('hardworking', 'team player', 'go-getter') were detected.",
                "Concrete, evidence-based language builds higher credibility with experienced hiring managers.",
                "Keep focusing on specific deliverables, tools, and measurable outcomes.",
            )
        )

    # 3e. Grammar & clarity (first-person pronouns, run-on bullets, passive voice)
    first_person_lines = [ln for ln in bullets if FIRST_PERSON_RE.search(ln)]
    long_bullets = [b for b in bullets if len(b.split()) > 34]
    passive_lines = [b for b in bullets if PASSIVE_VOICE_RE.search(b)]

    clarity_issues: list[str] = []
    clarity_evidence: list[str] = []
    if first_person_lines:
        clarity_issues.append(f"{len(first_person_lines)} line(s) using first-person pronouns (I/my/we)")
        clarity_evidence.append(first_person_lines[0][:120])
    if long_bullets:
        clarity_issues.append(f"{len(long_bullets)} overly long bullet(s) exceeding 34 words")
        clarity_evidence.append(long_bullets[0][:120] + "…")
    if len(passive_lines) >= 2:
        clarity_issues.append(f"{len(passive_lines)} passive-voice construction(s)")
        clarity_evidence.append(passive_lines[0][:120])

    if clarity_issues:
        content_checks.append(
            _finding(
                "cnt-clarity",
                "Grammar, Voice & Conciseness",
                "warn",
                f"Clarity opportunities found: {'; '.join(clarity_issues)}.",
                "Standard resume style omits first-person pronouns, prefers active voice, and keeps bullets to 1–2 scannable lines (12–28 words).",
                "Trim run-on bullets into crisp Action + Context + Result statements, and remove 'I' or 'my' from bullet points.",
                evidence=clarity_evidence[:3],
            )
        )
    else:
        content_checks.append(
            _finding(
                "cnt-clarity",
                "Grammar, Voice & Conciseness",
                "pass",
                "Resume bullets use concise phrasing without first-person pronouns or heavy passive voice.",
                "Crisp, active-voice bullets improve reading speed and clarity for busy technical and non-technical reviewers.",
                "Perform a final proofread for consistent past tense on previous roles and present tense on your current role.",
            )
        )

    return {
        "parsingChecks": parsing_checks,
        "formattingChecks": formatting_checks,
        "contentChecks": content_checks,
        "stats": {
            "bulletCount": bullet_total,
            "quantifiedBulletCount": len(metric_bullets),
            "quantifiedRatio": round(metric_ratio, 2),
            "weakVerbCount": len(weak_matches),
            "vaguePhraseCount": len(vague_hits),
        },
    }
