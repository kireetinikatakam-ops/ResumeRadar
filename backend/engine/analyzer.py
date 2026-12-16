"""
Master ResumeRadar Analysis Orchestrator.

Coordinates:
  1. Real PDF/DOCX text & layout extraction (PyMuPDF / python-docx)
  2. 11-section detection with confidence and extracted content
  3. 6-category precision skill extraction
  4. Transparent rule-based Parsing, Formatting & Content quality checks
  5. Evidence-backed Job Description matching
  6. Transparent weighted readiness rubric & prioritized actionable recommendations
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from .checks import run_quality_checks
from .extractor import ExtractedDocument, extract_resume
from .matcher import match_job_description
from .sections import detect_sections
from .skills import extract_skills


def _ratio_score(checks: list[dict[str, Any]]) -> float:
    if not checks:
        return 0.5
    pts = 0.0
    for c in checks:
        if c["status"] == "pass":
            pts += 1.0
        elif c["status"] == "warn":
            pts += 0.55
        else:
            pts += 0.15
    return pts / len(checks)


def _build_recommendations(
    doc: ExtractedDocument,
    sections_result: dict[str, Any],
    checks_result: dict[str, Any],
    jd_result: dict[str, Any],
) -> list[dict[str, Any]]:
    recs: list[dict[str, Any]] = []

    if doc.needs_ocr:
        recs.append(
            {
                "id": f"rec-ocr-{uuid4().hex[:6]}",
                "priority": "High",
                "category": "Text Extraction (OCR Required)",
                "title": "Export a text-selectable PDF or DOCX instead of a scanned image",
                "rationale": doc.ocr_reason
                or "This PDF appears to be an image-only scan without selectable text.",
                "exampleBefore": "Scanned or flattened image PDF where text cannot be highlighted or copied.",
                "exampleAfter": "Re-export directly from Word, Google Docs, or LaTeX using File -> Save as PDF (Text Selectable).",
            }
        )
        return recs

    # Convert non-passing checks into grounded, prioritized recommendations
    all_checks = (
        [("Parsing Compatibility", c) for c in checks_result["parsingChecks"]]
        + [("Formatting", c) for c in checks_result["formattingChecks"]]
        + [("Content Quality", c) for c in checks_result["contentChecks"]]
    )

    for category, chk in all_checks:
        if chk["status"] == "pass":
            continue
        priority = "High" if chk["status"] == "risk" or chk["id"] in (
            "parse-contact",
            "parse-reading-order",
            "cnt-metrics",
            "cnt-weak-verbs",
        ) else "Medium"

        evidence_before = (
            chk["evidence"][0]
            if chk.get("evidence")
            else chk["explanation"]
        )
        recs.append(
            {
                "id": f"rec-{chk['id']}-{uuid4().hex[:5]}",
                "priority": priority,
                "category": category,
                "title": f"Improve {chk['label']}",
                "rationale": f"{chk['explanation']} {chk['whyItMatters']}",
                "exampleBefore": evidence_before,
                "exampleAfter": chk["suggestedImprovement"],
            }
        )

    # Add JD-grounded recommendations for missing / weakly represented requirements
    if jd_result.get("enabled"):
        missing = jd_result.get("missing", [])
        weak = jd_result.get("weak", [])
        if missing:
            top_missing = ", ".join(missing[:5])
            recs.insert(
                0,
                {
                    "id": f"rec-jd-missing-{uuid4().hex[:5]}",
                    "priority": "High",
                    "category": "Job Description Alignment",
                    "title": f"Evaluate authentic alignment for unmatched JD requirements ({top_missing})",
                    "rationale": (
                        f"These requirements were extracted directly from the target job description "
                        f"but were not detected in your resume. Only include skills you genuinely possess, "
                        f"anchored inside real project or work outcomes."
                    ),
                    "exampleBefore": f"Missing in resume: {top_missing}",
                    "exampleAfter": (
                        f"Where truthful to your background, weave {missing[0]}"
                        + (f" and {missing[1]}" if len(missing) > 1 else "")
                        + " into your Technical Skills and a concrete Work Experience bullet."
                    ),
                },
            )
        if weak:
            top_weak = ", ".join(weak[:4])
            recs.append(
                {
                    "id": f"rec-jd-weak-{uuid4().hex[:5]}",
                    "priority": "Medium",
                    "category": "Job Description Evidence",
                    "title": f"Back up skill-only mentions ({top_weak}) with experience bullets",
                    "rationale": (
                        "These terms appear in your resume (typically in a Skills list), but lack concrete "
                        "evidence inside your Work Experience or Projects sections."
                    ),
                    "exampleBefore": f"Listed passively without applied outcome: {top_weak}",
                    "exampleAfter": (
                        f"Add a bullet demonstrating how you applied {weak[0]} in production, "
                        "including scale, latency, quality, or business impact."
                    ),
                }
            )

    # Missing core sections
    missing_core = [
        s["name"]
        for s in sections_result.get("missingSections", [])
        if s.get("isCore")
    ]
    if missing_core:
        recs.append(
            {
                "id": f"rec-core-sec-{uuid4().hex[:5]}",
                "priority": "High",
                "category": "Section Structure",
                "title": f"Add clearly labeled core section(s): {', '.join(missing_core)}",
                "rationale": (
                    "Core sections help both recruiters and parsers quickly verify your background "
                    "without guessing where key details live."
                ),
                "exampleBefore": f"Not detected: {', '.join(missing_core)}",
                "exampleAfter": f"Create standalone headings for {', '.join(missing_core)} with clear chronological entries.",
            }
        )

    if not recs:
        recs.append(
            {
                "id": f"rec-polish-{uuid4().hex[:5]}",
                "priority": "Low",
                "category": "Continuous Polish",
                "title": "Tailor your opening summary for each specific opportunity",
                "rationale": "All core structural, formatting, and content checks passed cleanly.",
                "exampleBefore": "Using one static summary across different role families.",
                "exampleAfter": "Mirror the target role's top 2 priorities in your first two summary sentences.",
            }
        )

    # Sort High -> Medium -> Low
    order = {"High": 0, "Medium": 1, "Low": 2}
    recs.sort(key=lambda r: order.get(r["priority"], 3))
    return recs


def _build_missing_information(
    doc: ExtractedDocument,
    sections_result: dict[str, Any],
    jd_result: dict[str, Any],
) -> list[dict[str, Any]]:
    missing: list[dict[str, Any]] = []
    contact = sections_result.get("contactDetails", {})

    if doc.needs_ocr:
        missing.append(
            {
                "item": "Selectable Text Layer (OCR Needed)",
                "severity": "risk",
                "reason": doc.ocr_reason or "Document appears to be a scanned image PDF.",
            }
        )
        return missing

    if not contact.get("email"):
        missing.append(
            {
                "item": "Email Address",
                "severity": "risk",
                "reason": "No email address was detected in the extracted document text.",
            }
        )
    if not contact.get("phone"):
        missing.append(
            {
                "item": "Phone Number",
                "severity": "warn",
                "reason": "No standard phone number was found in the contact header.",
            }
        )
    if not contact.get("linkedin") and not contact.get("github") and not contact.get("portfolio"):
        missing.append(
            {
                "item": "Professional Profile Link (LinkedIn / GitHub / Portfolio)",
                "severity": "warn",
                "reason": "Adding a clickable LinkedIn, GitHub, or portfolio URL makes it faster for hiring managers to review your work.",
            }
        )

    for sec in sections_result.get("missingSections", []):
        if sec.get("isCore"):
            missing.append(
                {
                    "item": f"{sec['name']} Section",
                    "severity": "warn",
                    "reason": sec["note"],
                }
            )

    if not jd_result.get("enabled"):
        missing.append(
            {
                "item": "Target Job Description (Optional)",
                "severity": "neutral",
                "reason": "Paste a target job posting to evaluate requirement-level matching and evidence.",
            }
        )

    return missing


def analyze_resume_bytes(
    file_name: str,
    file_bytes: bytes,
    job_description: str = "",
    job_title: str = "",
) -> dict[str, Any]:
    """Full end-to-end resume extraction and analysis pipeline."""
    doc = extract_resume(file_name, file_bytes)

    # Scanned PDF needing OCR: return an honest, transparent diagnostic without faking metrics
    if doc.needs_ocr:
        checks_result = run_quality_checks(doc, {"sections": [], "contactDetails": {}, "coreDetectedCount": 0, "coreTotalCount": 5})
        return {
            "id": f"ana-py-{uuid4().hex[:10]}",
            "resumeId": None,
            "fileName": doc.file_name,
            "fileType": doc.file_type,
            "fileSizeBytes": doc.file_size_bytes,
            "analyzedAt": datetime.now(timezone.utc).isoformat(),
            "analysisMode": "python_engine",
            "engineLabel": f"Python Analysis Engine ({doc.metadata.get('extractor')})",
            "needsOcr": True,
            "ocrLimitation": {
                "title": "Scanned or Image-Only PDF Detected (OCR Required)",
                "explanation": doc.ocr_reason,
                "whyItMatters": (
                    "ResumeRadar does not fabricate analysis results when a PDF lacks selectable text. "
                    "Similarly, many automated applicant tracking tools struggle to read image-only scans without OCR."
                ),
                "nextSteps": [
                    "Re-export your resume directly as a selectable-text PDF from Microsoft Word, Google Docs, or LaTeX.",
                    "Or upload the original .DOCX version of your resume.",
                    "If you only have a scanned copy, run OCR software first and verify you can highlight and copy the text.",
                ],
            },
            "extraction": {
                "extractor": doc.metadata.get("extractor"),
                "pageCount": doc.page_count,
                "wordCount": doc.word_count,
                "charCount": doc.char_count,
                "rawText": doc.raw_text,
                "metadata": doc.metadata,
            },
            "jobSpecific": bool(job_description and len(job_description.strip()) >= 25),
            "jobTitle": job_title.strip() or "OCR Required Before Matching",
            "jobDescription": job_description.strip(),
            "jobDescriptionExcerpt": job_description.strip()[:220],
            "methodologyVersion": "Rubric v2.0 (Paused — Scanned PDF Requires OCR)",
            "rubricBreakdown": [
                {
                    "id": "parsing",
                    "label": "Parsing & File Structure",
                    "weight": 100,
                    "achieved": 0,
                    "status": "risk",
                    "summary": "Selectable text layer missing; OCR required before evaluating sections, skills, or keywords.",
                }
            ],
            "overallIndex": None,
            "parsingCompatibility": {
                "status": "OCR Required (Image-Only PDF)",
                "level": "risk",
                "fileFormatCheck": f"PDF ({doc.file_size_bytes / 1024:.1f} KB, {doc.page_count} page(s), {doc.metadata.get('embedded_images', 0)} image(s))",
                "extractionConfidence": f"Only {doc.char_count} characters extracted — scanned image PDF detected",
                "checks": checks_result["parsingChecks"],
            },
            "sectionDetection": [],
            "sectionSummary": {"detectedCount": 0, "missingCount": 11, "totalTracked": 11},
            "contactDetails": {},
            "formattingChecks": checks_result["formattingChecks"],
            "contentChecks": [],
            "skillsIdentified": {
                "categories": {
                    "Programming Languages": [],
                    "Frameworks and Libraries": [],
                    "Databases": [],
                    "Developer Tools": [],
                    "Cloud and Platforms": [],
                    "Soft Skills": [],
                },
                "allSkills": [],
                "totalCount": 0,
                "evidence": {},
                "technical": [],
                "domain": [],
                "leadership": [],
            },
            "keywordRelevance": {
                "enabled": False,
                "matched": [],
                "weak": [],
                "partial": [],
                "missing": [],
                "coveragePercent": None,
                "requirements": [],
                "summary": "Cannot evaluate job description alignment until selectable text is extracted.",
            },
            "missingInformation": _build_missing_information(doc, {"missingSections": [], "contactDetails": {}}, {"enabled": False}),
            "recommendations": _build_recommendations(doc, {"missingSections": []}, checks_result, {"enabled": False}),
        }

    # Normal text-extracted path
    sections_result = detect_sections(doc.lines, doc.raw_text)
    skills_result = extract_skills(doc.raw_text, doc.lines, sections_result)
    checks_result = run_quality_checks(doc, sections_result)
    jd_result = match_job_description(
        resume_text=doc.raw_text,
        resume_lines=doc.lines,
        sections_list=sections_result["sections"],
        resume_skills_by_cat=skills_result["categories"],
        job_description=job_description,
        job_title=job_title,
    )

    # Transparent Weighted Rubric v2.0
    has_jd = jd_result["enabled"] and jd_result["requirementsCount"] > 0
    w_parse = 22 if has_jd else 26
    w_sections = 18 if has_jd else 22
    w_format = 18 if has_jd else 24
    w_content = 20 if has_jd else 28
    w_jd = 22 if has_jd else 0

    parse_ratio = _ratio_score(checks_result["parsingChecks"])
    section_ratio = sections_result["coreDetectedCount"] / max(1, sections_result["coreTotalCount"])
    format_ratio = _ratio_score(checks_result["formattingChecks"])
    content_ratio = _ratio_score(checks_result["contentChecks"])
    jd_ratio = (jd_result["coveragePercent"] / 100.0) if (has_jd and jd_result["coveragePercent"] is not None) else None

    s_parse = round(parse_ratio * w_parse)
    s_sections = round(section_ratio * w_sections)
    s_format = round(format_ratio * w_format)
    s_content = round(content_ratio * w_content)
    s_jd = round(jd_ratio * w_jd) if jd_ratio is not None else None

    rubric_breakdown = [
        {
            "id": "parsing",
            "label": "Parsing Compatibility",
            "weight": w_parse,
            "achieved": s_parse,
            "status": "pass" if parse_ratio >= 0.8 else "warn" if parse_ratio >= 0.55 else "risk",
            "summary": f"{sum(1 for c in checks_result['parsingChecks'] if c['status'] == 'pass')} of {len(checks_result['parsingChecks'])} parsing checks passed cleanly.",
        },
        {
            "id": "sections",
            "label": "Section Detection (11-Section Taxonomy)",
            "weight": w_sections,
            "achieved": s_sections,
            "status": "pass" if sections_result["coreDetectedCount"] >= 4 else "warn",
            "summary": f"{sections_result['coreDetectedCount']} of {sections_result['coreTotalCount']} core sections detected ({len(sections_result['detectedSections'])} total sections found).",
        },
        {
            "id": "formatting",
            "label": "Formatting & Layout Hygiene",
            "weight": w_format,
            "achieved": s_format,
            "status": "pass" if format_ratio >= 0.8 else "warn" if format_ratio >= 0.55 else "risk",
            "summary": f"{sum(1 for c in checks_result['formattingChecks'] if c['status'] == 'pass')} of {len(checks_result['formattingChecks'])} formatting checks clean.",
        },
        {
            "id": "content",
            "label": "Content Clarity & Impact Evidence",
            "weight": w_content,
            "achieved": s_content,
            "status": "pass" if content_ratio >= 0.78 else "warn",
            "summary": f"{checks_result['stats']['quantifiedBulletCount']} of {checks_result['stats']['bulletCount']} experience/project bullets quantified; {skills_result['totalCount']} categorized skills extracted.",
        },
    ]

    if has_jd and s_jd is not None:
        rubric_breakdown.append(
            {
                "id": "keywords",
                "label": "Job Description Alignment",
                "weight": w_jd,
                "achieved": s_jd,
                "status": (
                    "pass"
                    if jd_result["coveragePercent"] >= 68
                    else "warn"
                    if jd_result["coveragePercent"] >= 42
                    else "risk"
                ),
                "summary": jd_result["summary"],
            }
        )

    overall_index = sum(item["achieved"] for item in rubric_breakdown if item["achieved"] is not None)

    has_parse_risk = any(c["status"] == "risk" for c in checks_result["parsingChecks"])
    has_parse_warn = any(c["status"] == "warn" for c in checks_result["parsingChecks"])
    parse_level = "risk" if has_parse_risk else "warn" if has_parse_warn else "pass"
    parse_status = (
        "Parsing Risks Detected"
        if has_parse_risk
        else "Good Compatibility (Minor Warnings)"
        if has_parse_warn
        else "High Parsing Compatibility"
    )

    return {
        "id": f"ana-py-{uuid4().hex[:10]}",
        "resumeId": None,
        "fileName": doc.file_name,
        "fileType": doc.file_type,
        "fileSizeBytes": doc.file_size_bytes,
        "analyzedAt": datetime.now(timezone.utc).isoformat(),
        "analysisMode": "python_engine",
        "engineLabel": f"Python Analysis Engine ({doc.metadata.get('extractor')})",
        "needsOcr": False,
        "ocrLimitation": None,
        "extraction": {
            "extractor": doc.metadata.get("extractor"),
            "pageCount": doc.page_count,
            "wordCount": doc.word_count,
            "charCount": doc.char_count,
            "rawText": doc.raw_text,
            "metadata": doc.metadata,
        },
        "jobSpecific": jd_result["enabled"],
        "jobTitle": jd_result["jobTitle"],
        "jobDescription": job_description.strip(),
        "jobDescriptionExcerpt": (
            job_description.strip()[:220] + ("…" if len(job_description.strip()) > 220 else "")
            if jd_result["enabled"]
            else ""
        ),
        "methodologyVersion": (
            "Rubric v2.0 (5-Dimension Rule-Based Analysis + JD Matching)"
            if has_jd
            else "Rubric v2.0 (4-Dimension Rule-Based Structural & Content Analysis)"
        ),
        "rubricBreakdown": rubric_breakdown,
        "overallIndex": overall_index,
        "parsingCompatibility": {
            "status": parse_status,
            "level": parse_level,
            "fileFormatCheck": (
                f"Valid {doc.file_type} ({doc.file_size_bytes / 1024:.1f} KB, "
                f"{doc.page_count} page{'s' if doc.page_count != 1 else ''}, {doc.word_count} words)"
            ),
            "extractionConfidence": (
                f"Extracted {doc.word_count} words across {len(doc.lines)} structured lines "
                f"via {doc.metadata.get('extractor')}"
            ),
            "checks": checks_result["parsingChecks"],
        },
        "sectionDetection": sections_result["sections"],
        "sectionSummary": {
            "detectedCount": len(sections_result["detectedSections"]),
            "missingCount": len(sections_result["missingSections"]),
            "coreDetectedCount": sections_result["coreDetectedCount"],
            "coreTotalCount": sections_result["coreTotalCount"],
            "totalTracked": len(sections_result["sections"]),
        },
        "contactDetails": sections_result["contactDetails"],
        "formattingChecks": checks_result["formattingChecks"],
        "contentChecks": checks_result["contentChecks"],
        "skillsIdentified": skills_result,
        "keywordRelevance": jd_result,
        "missingInformation": _build_missing_information(doc, sections_result, jd_result),
        "recommendations": _build_recommendations(doc, sections_result, checks_result, jd_result),
    }
