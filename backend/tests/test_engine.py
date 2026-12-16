"""
Comprehensive verification suite for the ResumeRadar Python Analysis Engine.
Tests real PyMuPDF PDF extraction, python-docx extraction, edge cases
(empty, corrupted, password-protected, scanned OCR-needed PDFs),
11-section alternative heading detection, 6-category precision skill extraction,
quality checks, and evidence-backed JD matching.
"""

from __future__ import annotations

import io
import struct
import sys
import unittest
import zlib
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import pymupdf
from docx import Document

from engine.analyzer import analyze_resume_bytes
from engine.exporter import TEMPLATE_SPECS, export_resume_docx, export_resume_pdf
from engine.extractor import ExtractionError
from engine.matcher import match_job_description


def make_text_pdf(lines: list[str], encrypt_password: str | None = None) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page(width=612, height=792)
    y = 54
    for line in lines:
        page.insert_text((50, y), line, fontsize=10.5, fontname="helv")
        y += 15
        if y > 740:
            page = doc.new_page(width=612, height=792)
            y = 54
    buf = io.BytesIO()
    if encrypt_password:
        doc.save(
            buf,
            encryption=pymupdf.PDF_ENCRYPT_AES_256,
            user_pw=encrypt_password,
            owner_pw="ownerpass",
        )
    else:
        doc.save(buf)
    doc.close()
    return buf.getvalue()


def make_tiny_png() -> bytes:
    """Create a minimal valid 4x4 RGB PNG in pure Python."""
    width, height = 4, 4
    raw = b"".join(b"\x00" + b"\xd6\xb4\x7a" * width for _ in range(height))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


def make_scanned_image_pdf() -> bytes:
    doc = pymupdf.open()
    page = doc.new_page(width=612, height=792)
    page.insert_image(pymupdf.Rect(50, 50, 560, 720), stream=make_tiny_png())
    buf = io.BytesIO()
    doc.save(buf)
    doc.close()
    return buf.getvalue()


def make_sample_docx(with_table: bool = True, header_email: bool = False) -> bytes:
    doc = Document()
    if header_email:
        doc.sections[0].header.paragraphs[0].text = "alex.rivera@example.com | (415) 555-0188"
    else:
        doc.add_paragraph("Alex Rivera")
        doc.add_paragraph("San Francisco, CA | alex.rivera@example.com | (415) 555-0188 | github.com/alexrivera")

    doc.add_heading("Career Profile", level=2)
    doc.add_paragraph("Senior software engineer focused on scalable APIs, React applications, and PostgreSQL data systems.")

    doc.add_heading("Career History", level=2)
    doc.add_paragraph("Senior Software Engineer — Horizon Cloud (2022 – Present)")
    doc.add_paragraph("- Architected FastAPI microservices in Python and Docker, reducing p95 latency by 42% for 120,000 users.")
    doc.add_paragraph("- Worked on frontend components in React and TypeScript; was responsible for code reviews.")
    doc.add_paragraph("Software Engineering Intern — Pine Labs (Summer 2021)")
    doc.add_paragraph("- Built automated Pytest suites in GitHub Actions CI/CD pipelines.")

    doc.add_heading("Tech Stack", level=2)
    if with_table:
        tbl = doc.add_table(rows=1, cols=2)
        tbl.cell(0, 0).text = "Python, TypeScript, SQL, React, FastAPI"
        tbl.cell(0, 1).text = "PostgreSQL, Redis, Docker, AWS, Git"
    else:
        doc.add_paragraph("Python, TypeScript, SQL, React, FastAPI, PostgreSQL, Redis, Docker, AWS, Git")

    doc.add_heading("Academic Background", level=2)
    doc.add_paragraph("B.S. Computer Science — University of California, Berkeley (2022)")

    doc.add_heading("Key Projects", level=2)
    doc.add_paragraph("- Resume Parser Workbench: Built document extractor with PyMuPDF and React.")

    doc.add_heading("Honors & Awards", level=2)
    doc.add_paragraph("- Dean's Honor List 2021, Hackathon Winner")

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


class TestResumeRadarEngine(unittest.TestCase):
    def test_valid_pdf_alternative_headings_and_all_6_skill_categories(self):
        lines = [
            "Maya Lin",
            "Seattle, WA | maya.lin@example.com | (206) 555-0142 | linkedin.com/in/mayalin | github.com/mayalin",
            "CAREER PROFILE",
            "Hardworking full-stack engineer with 6 years building accessible web platforms and cloud APIs.",
            "PROFESSIONAL HISTORY",
            "Senior Software Engineer — Meridian Systems (2022 - Present)",
            "- Architected React and TypeScript design system used across 6 squads, improving LCP by 38%.",
            "- Built Python FastAPI services backed by PostgreSQL and Redis on AWS, serving 250,000 monthly users.",
            "- Responsible for mentoring 4 engineers through code reviews and Agile sprint planning.",
            "SUMMER INTERNSHIPS",
            "Software Engineering Intern — Northstar Data (Summer 2019)",
            "- Implemented ETL jobs in SQL and Docker.",
            "TECH STACK",
            "Languages: Python, TypeScript, JavaScript, SQL, Go",
            "Frameworks: React, Next.js, FastAPI, Tailwind CSS",
            "Databases: PostgreSQL, Redis, MongoDB",
            "Tools: Git, Docker, Kubernetes, Playwright, CI/CD",
            "Cloud: AWS, Vercel",
            "ACADEMIC QUALIFICATIONS",
            "B.S. Computer Science, University of Washington (2020)",
            "SELECTED PROJECTS",
            "- Telemetry Explorer: Real-time dashboard with React and GraphQL.",
            "LICENSES & CERTIFICATIONS",
            "- AWS Certified Solutions Architect",
            "HONORS & AWARDS",
            "- Engineering Excellence Award 2024",
            "RESEARCH & PUBLICATIONS",
            "- Co-authored paper on Accessible UI Architecture (2023)",
            "POSITIONS OF RESPONSIBILITY",
            "- Organizer, Seattle Women in Engineering Mentorship Circle",
        ]
        pdf_bytes = make_text_pdf(lines)
        jd = (
            "Senior Full-Stack Engineer\n"
            "Requirements:\n"
            "- 5+ years of experience with React, TypeScript, Python, and FastAPI.\n"
            "- Strong database modeling in PostgreSQL and caching with Redis.\n"
            "- Experience deploying on AWS with Docker, Kubernetes, and Terraform.\n"
            "- Automated E2E testing with Playwright and CI/CD pipelines.\n"
        )
        report = analyze_resume_bytes("Maya_Lin_Resume.pdf", pdf_bytes, jd, "Senior Full-Stack Engineer")

        self.assertFalse(report["needsOcr"])
        self.assertEqual(report["fileType"], "PDF")
        self.assertEqual(report["sectionSummary"]["totalTracked"], 11)
        # All 11 sections should be detected despite alternative headings!
        self.assertEqual(report["sectionSummary"]["detectedCount"], 11)

        cats = report["skillsIdentified"]["categories"]
        self.assertIn("Python", cats["Programming Languages"])
        self.assertIn("Go", cats["Programming Languages"])
        self.assertIn("React", cats["Frameworks and Libraries"])
        self.assertIn("PostgreSQL", cats["Databases"])
        self.assertIn("Docker", cats["Developer Tools"])
        self.assertIn("AWS", cats["Cloud and Platforms"])
        self.assertTrue(len(cats["Soft Skills"]) >= 1)

        # Every check finding must contain required transparent keys
        for group in (report["parsingCompatibility"]["checks"], report["formattingChecks"], report["contentChecks"]):
            for f in group:
                self.assertIn("status", f)
                self.assertIn("explanation", f)
                self.assertIn("whyItMatters", f)
                self.assertIn("suggestedImprovement", f)

        # Weak verb ('responsible for') and vague buzzword ('hardworking') should be caught
        weak_chk = next(c for c in report["contentChecks"] if c["id"] == "cnt-weak-verbs")
        vague_chk = next(c for c in report["contentChecks"] if c["id"] == "cnt-vague")
        self.assertEqual(weak_chk["status"], "warn")
        self.assertEqual(vague_chk["status"], "warn")

        # JD Matching with dual evidence
        kw = report["keywordRelevance"]
        self.assertTrue(kw["enabled"])
        self.assertIn("React", kw["matched"])
        self.assertIn("Terraform", kw["missing"])
        # Kubernetes was listed only in Tech Stack, not in Work Experience -> weak!
        self.assertIn("Kubernetes", kw["weak"])
        for req in kw["requirements"]:
            self.assertTrue(bool(req["jdEvidence"]))
            if req["status"] in ("strong", "weak"):
                self.assertTrue(bool(req["resumeEvidence"]))

    def test_docx_extraction_table_and_header_contact_detection(self):
        docx_bytes = make_sample_docx(with_table=True, header_email=True)
        report = analyze_resume_bytes("Alex_Rivera.docx", docx_bytes)
        self.assertEqual(report["fileType"], "DOCX")
        self.assertFalse(report["needsOcr"])
        self.assertEqual(report["contactDetails"]["email"], "alex.rivera@example.com")
        contact_chk = next(c for c in report["parsingCompatibility"]["checks"] if c["id"] == "parse-contact")
        self.assertEqual(contact_chk["status"], "warn")
        order_chk = next(c for c in report["parsingCompatibility"]["checks"] if c["id"] == "parse-reading-order")
        self.assertEqual(order_chk["status"], "warn")

    def test_password_protected_pdf_raises_structured_error(self):
        pdf_bytes = make_text_pdf(["Protected Resume Content"], encrypt_password="secret")
        with self.assertRaises(ExtractionError) as ctx:
            analyze_resume_bytes("locked.pdf", pdf_bytes)
        self.assertEqual(ctx.exception.code, "PASSWORD_PROTECTED")

    def test_corrupted_pdf_and_docx_raise_structured_error(self):
        with self.assertRaises(ExtractionError) as ctx1:
            analyze_resume_bytes("broken.pdf", b"%PDF-1.4 corrupted garbage bytes")
        self.assertEqual(ctx1.exception.code, "CORRUPTED_FILE")

        with self.assertRaises(ExtractionError) as ctx2:
            analyze_resume_bytes("broken.docx", b"PK\x03\x04not_a_real_zip")
        self.assertEqual(ctx2.exception.code, "CORRUPTED_FILE")

    def test_empty_file_raises_structured_error(self):
        with self.assertRaises(ExtractionError) as ctx:
            analyze_resume_bytes("empty.pdf", b"")
        self.assertEqual(ctx.exception.code, "EMPTY_FILE")

    def test_scanned_image_pdf_detects_ocr_needed_and_never_fakes_score(self):
        scanned = make_scanned_image_pdf()
        report = analyze_resume_bytes("scanned_resume.pdf", scanned)
        self.assertTrue(report["needsOcr"])
        self.assertIsNone(report["overallIndex"])
        self.assertIsNotNone(report["ocrLimitation"])
        self.assertEqual(report["skillsIdentified"]["totalCount"], 0)

    def test_common_english_words_not_falsely_extracted_as_skills(self):
        prose = [
            "Jordan Taylor",
            "jordan@example.com | (555) 222-3333",
            "SUMMARY",
            "I like to go fast and take a swift rest while the rest of the team goes to a spark event.",
            "WORK EXPERIENCE",
            "Operations Coordinator (2023 - Present)",
            "- Coordinated daily schedules for 25 team members and reduced turnaround time by 15%.",
        ]
        report = analyze_resume_bytes("Jordan_Taylor.pdf", make_text_pdf(prose))
        all_skills = report["skillsIdentified"]["allSkills"]
        for false_pos in ("Go", "R", "C", "REST APIs", "Swift", "Apache Spark"):
            self.assertNotIn(false_pos, all_skills)

    def test_user_skill_correction_updates_jd_match(self):
        # User manually adds Terraform to Cloud/Tools and re-matches
        updated = match_job_description(
            resume_text="Built AWS services in Python.",
            resume_lines=["Built AWS services in Python."],
            sections_list=[{"id": "experience", "name": "Work Experience", "detected": True, "contentLines": ["Built AWS services in Python."]}],
            resume_skills_by_cat={
                "Programming Languages": ["Python"],
                "Frameworks and Libraries": [],
                "Databases": [],
                "Developer Tools": ["Terraform"],
                "Cloud and Platforms": ["AWS"],
                "Soft Skills": [],
            },
            job_description="Looking for Python, AWS, and Terraform expertise.",
            job_title="Cloud Engineer",
        )
        self.assertIn("Terraform", updated["weak"])
        self.assertNotIn("Terraform", updated["missing"])

    def test_real_pdf_and_docx_export_all_4_templates_roundtrip(self):
        sample_resume = {
            "contact": {
                "fullName": "Elena Vance",
                "headline": "Senior Frontend Engineer",
                "email": "elena.vance@example.com",
                "phone": "(415) 555-0192",
                "location": "San Francisco, CA",
                "linkedin": "linkedin.com/in/elenavance",
                "github": "github.com/elenavance",
                "portfolio": "elenavance.dev",
            },
            "summary": "Senior engineer with 6+ years building accessible React and TypeScript SaaS applications.",
            "experience": [
                {
                    "id": "exp-1",
                    "role": "Senior Frontend Engineer",
                    "company": "Meridian Systems",
                    "location": "San Francisco, CA",
                    "dates": "2022 - Present",
                    "bullets": [
                        "Architected a 42-component React design system adopted by 6 squads, improving LCP by 41%.",
                        "Built automated Playwright E2E test gates inside GitHub Actions CI/CD pipelines.",
                    ],
                }
            ],
            "education": [
                {
                    "id": "edu-1",
                    "degree": "B.S. Computer Science",
                    "institution": "University of Washington",
                    "dates": "2015 - 2019",
                    "details": "Magna Cum Laude",
                }
            ],
            "skills": ["React", "TypeScript", "JavaScript", "Vite", "PostgreSQL", "Docker", "AWS"],
            "projects": [
                {
                    "id": "p-1",
                    "name": "TokenCraft",
                    "tech": "React, Vite",
                    "link": "github.com/elenavance/tokencraft",
                    "description": "Open-source WCAG contrast verifier used by 1,200 teams.",
                }
            ],
            "certifications": [
                {"id": "c-1", "name": "CPACC Accessibility", "issuer": "IAAP", "date": "2024"}
            ],
            "achievements": ["Speaker at Frontend Architecture Summit 2025."],
            "sectionOrder": [
                "summary",
                "experience",
                "skills",
                "education",
                "projects",
                "certifications",
                "achievements",
            ],
        }

        self.assertEqual(len(TEMPLATE_SPECS), 4)
        for tpl_key in TEMPLATE_SPECS:
            # Real selectable-text PDF round-trip
            pdf_bytes = export_resume_pdf(sample_resume, template_key=tpl_key)
            self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
            pdf_report = analyze_resume_bytes(f"export_{tpl_key}.pdf", pdf_bytes)
            self.assertFalse(pdf_report["needsOcr"])
            self.assertIn("Elena Vance", pdf_report["extraction"]["rawText"])
            self.assertIn("Meridian Systems", pdf_report["extraction"]["rawText"])
            self.assertIn("React", pdf_report["skillsIdentified"]["allSkills"])

            # Real single-column ATS-safe DOCX round-trip
            docx_bytes = export_resume_docx(sample_resume, template_key=tpl_key)
            self.assertTrue(docx_bytes.startswith(b"PK"))
            docx_report = analyze_resume_bytes(f"export_{tpl_key}.docx", docx_bytes)
            self.assertFalse(docx_report["needsOcr"])
            self.assertEqual(docx_report["extraction"]["metadata"]["table_count"], 0)
            self.assertFalse(docx_report["extraction"]["metadata"]["header_only_contact"])
            self.assertIn("Elena Vance", docx_report["extraction"]["rawText"])
            self.assertIn("TokenCraft", docx_report["extraction"]["rawText"])

    def test_exported_pdf_normalizes_unicode_dashes_quotes_and_long_urls(self):
        resume = {
            "contact": {
                "fullName": "Alex Rivera",
                "headline": "Staff Engineer",
                "email": "alex@example.com",
                "portfolio": "https://extremely-long-portfolio-domain-name.example.com/projects/resumeradar/case-study-2026-edition",
            },
            "summary": "Built \u201caccessible\u201d UI systems \u2014 cutting latency by 41% across 2022\u20132026.",
            "experience": [
                {
                    "id": "e1",
                    "role": "Staff Engineer",
                    "company": "Horizon Cloud",
                    "dates": "2022 \u2013 Present",
                    "bullets": ["Led React & TypeScript architecture \u2014 reduced load time by 42%."],
                }
            ],
            "education": [],
            "skills": ["React", "TypeScript"],
            "projects": [],
            "certifications": [],
            "achievements": [],
            "sectionOrder": ["summary", "experience", "skills"],
        }
        for tpl_key in TEMPLATE_SPECS:
            pdf_bytes = export_resume_pdf(resume, template_key=tpl_key)
            report = analyze_resume_bytes(f"unicode_{tpl_key}.pdf", pdf_bytes)
            raw = report["extraction"]["rawText"]
            self.assertNotIn("\u00b7", raw)
            self.assertNotIn("\ufffd", raw)
            self.assertIn('"accessible"', raw)
            self.assertIn("2022 - 2026", raw)

    def test_four_templates_have_distinct_layouts_and_modern_minimal_ats_safe_mode(self):
        resume = {
            "contact": {
                "fullName": "Priya Nair",
                "headline": "Full-Stack Engineer",
                "email": "priya@example.com",
                "phone": "(415) 555-0101",
                "location": "Seattle, WA",
                "github": "github.com/priyanair",
                "portfolio": "priyanair.dev",
            },
            "summary": "Engineer building reliable APIs and clean web applications.",
            "experience": [
                {
                    "id": "e1",
                    "role": "Software Engineer",
                    "company": "Vellum Cloud",
                    "location": "Seattle, WA",
                    "dates": "2023 - Present",
                    "bullets": ["Built Go microservices and React UIs handling 30k req/min."],
                }
            ],
            "education": [
                {
                    "id": "ed1",
                    "degree": "B.S. Computer Science",
                    "institution": "University of Washington",
                    "dates": "2019 - 2023",
                    "details": "GPA 3.9/4.0",
                }
            ],
            "skills": ["Go", "React", "PostgreSQL", "Docker"],
            "projects": [
                {
                    "id": "p1",
                    "name": "QueryPulse",
                    "tech": "Go, PostgreSQL",
                    "link": "github.com/priyanair/querypulse",
                    "description": "Real-time SQL query analyzer.",
                }
            ],
            "certifications": [{"id": "c1", "name": "AWS SAA", "issuer": "AWS", "date": "2024"}],
            "achievements": ["1st Place Hackathon 2023"],
            "sectionOrder": [
                "summary",
                "experience",
                "education",
                "skills",
                "projects",
                "certifications",
                "achievements",
            ],
        }

        pdf_outputs = {}
        docx_outputs = {}
        for key in TEMPLATE_SPECS:
            pdf_outputs[key] = export_resume_pdf(resume, template_key=key, ats_safe=False)
            docx_outputs[key] = export_resume_docx(resume, template_key=key, ats_safe=False)

        # All 4 PDFs and all 4 DOCXs must be uniquely generated
        self.assertEqual(len(set(pdf_outputs.values())), 4)
        self.assertEqual(len(set(docx_outputs.values())), 4)

        # Modern Minimal sidebar PDF vs ATS-safe single-column PDF must differ structurally
        sidebar_pdf = pdf_outputs["experienced-professional"]
        ats_pdf = export_resume_pdf(resume, template_key="experienced-professional", ats_safe=True)
        self.assertNotEqual(sidebar_pdf, ats_pdf)

        # Verify Modern Minimal sidebar places main name in right column (x > 200) while ATS-safe places it at left margin (x < 70)
        with pymupdf.open(stream=sidebar_pdf, filetype="pdf") as sdoc:
            name_rects = sdoc[0].search_for("Priya Nair")
            self.assertTrue(name_rects and name_rects[0].x0 > 200)

        with pymupdf.open(stream=ats_pdf, filetype="pdf") as adoc:
            name_rects = adoc[0].search_for("Priya Nair")
            self.assertTrue(name_rects and name_rects[0].x0 < 70)

        # Verify Graduate Starter renders "EXPERIENCE & INTERNSHIPS"
        grad_report = analyze_resume_bytes("grad.pdf", pdf_outputs["student-fresher"])
        self.assertIn("EXPERIENCE & INTERNSHIPS", grad_report["extraction"]["rawText"])

        # Verify Tech Professional includes GitHub/Portfolio labels and project tech bracket
        tech_report = analyze_resume_bytes("tech.pdf", pdf_outputs["technical-resume"])
        self.assertIn("GitHub: github.com/priyanair", tech_report["extraction"]["rawText"])
        self.assertIn("[Go, PostgreSQL]", tech_report["extraction"]["rawText"])

        # Verify semantic aliases resolve cleanly to the exact same template output
        for alias_key, canonical_key, ats_flag in (
            ("modern-minimal", "experienced-professional", True),
            ("tech-professional", "technical-resume", False),
            ("graduate-starter", "student-fresher", False),
        ):
            alias_pdf = export_resume_pdf(resume, template_key=alias_key, ats_safe=ats_flag)
            canon_pdf = export_resume_pdf(resume, template_key=canonical_key, ats_safe=ats_flag)
            self.assertEqual(
                analyze_resume_bytes("a.pdf", alias_pdf)["extraction"]["rawText"],
                analyze_resume_bytes("c.pdf", canon_pdf)["extraction"]["rawText"],
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
