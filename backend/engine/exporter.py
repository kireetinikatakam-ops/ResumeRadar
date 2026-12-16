"""
Real Multi-Template PDF (PyMuPDF) & DOCX (python-docx) Resume Exporter.

Generates 4 genuinely distinct, selectable-text resume layouts matching the live preview:
  1. classic-professional      — Classic Professional (Centered serif corporate + double rule)
  2. experienced-professional  — Modern Minimal (Asymmetric 2-column tinted sidebar PDF + optional ATS-safe single-column PDF/DOCX)
  3. technical-resume          — Tech Professional (Dark developer header banner, monospace links, skill badges & project cards)
  4. student-fresher           — Graduate Starter (Split header, highlighted Education card upfront, Projects & Internships)
"""

from __future__ import annotations

import io
import re
from typing import Any

import pymupdf
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

TEMPLATE_SPECS: dict[str, dict[str, Any]] = {
    "classic-professional": {
        "name": "Classic Professional",
        "layout": "classic",
        "ats_friendly": True,
        "pdf_font": "tiro",
        "pdf_bold": "tibo",
        "pdf_italic": "tiit",
        "docx_font": "Georgia",
        "accent_rgb": (28, 22, 18),
        "sub_rgb": (94, 80, 66),
        "rule_rgb": (154, 123, 79),
        "header_align": "center",
        "section_upper": True,
    },
    "experienced-professional": {
        "name": "Modern Minimal",
        "layout": "modern-sidebar",
        "ats_friendly": False,
        "pdf_font": "helv",
        "pdf_bold": "hebo",
        "pdf_italic": "heit",
        "docx_font": "Calibri",
        "accent_rgb": (20, 29, 40),
        "brand_rgb": (59, 85, 110),
        "sub_rgb": (75, 93, 112),
        "rule_rgb": (203, 215, 230),
        "sidebar_bg_rgb": (242, 245, 249),
        "sidebar_border_rgb": (220, 228, 238),
        "header_align": "left",
        "section_upper": True,
    },
    "technical-resume": {
        "name": "Tech Professional",
        "layout": "tech",
        "ats_friendly": True,
        "pdf_font": "helv",
        "pdf_bold": "hebo",
        "pdf_italic": "heit",
        "pdf_mono": "cour",
        "pdf_mono_bold": "cobo",
        "docx_font": "Calibri",
        "docx_mono": "Consolas",
        "accent_rgb": (15, 23, 42),
        "brand_rgb": (15, 118, 110),
        "banner_rgb": (20, 27, 38),
        "banner_accent_rgb": (94, 234, 212),
        "sub_rgb": (71, 85, 105),
        "rule_rgb": (226, 232, 240),
        "header_align": "left",
        "section_upper": True,
    },
    "student-fresher": {
        "name": "Graduate Starter",
        "layout": "graduate",
        "ats_friendly": True,
        "pdf_font": "helv",
        "pdf_bold": "hebo",
        "pdf_italic": "heit",
        "docx_font": "Calibri",
        "accent_rgb": (17, 24, 39),
        "brand_rgb": (180, 83, 9),
        "heading_rgb": (146, 64, 14),
        "sub_rgb": (75, 85, 99),
        "rule_rgb": (235, 217, 190),
        "highlight_bg_rgb": (251, 246, 238),
        "highlight_border_rgb": (234, 216, 189),
        "header_align": "split",
        "section_upper": True,
    },
}

TEMPLATE_ALIASES: dict[str, str] = {
    "classic-professional": "classic-professional",
    "experienced-professional": "experienced-professional",
    "modern-minimal": "experienced-professional",
    "technical-resume": "technical-resume",
    "tech-professional": "technical-resume",
    "student-fresher": "student-fresher",
    "graduate-starter": "student-fresher",
}

DEFAULT_SECTION_ORDER = [
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
    "achievements",
]

SECTION_LABELS = {
    "summary": "Professional Summary",
    "experience": "Work Experience",
    "education": "Education",
    "skills": "Technical Skills",
    "projects": "Projects",
    "certifications": "Certifications",
    "achievements": "Achievements",
}


def resolve_template_key(template_key: str) -> str:
    return TEMPLATE_ALIASES.get(template_key or "", "classic-professional")


def sanitize_filename(name: str, ext: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9._-]+", "_", (name or "Resume").strip())
    clean = clean.strip("._-") or "Resume"
    return f"{clean[:80]}.{ext}"


def _clean_text(val: Any) -> str:
    if val is None:
        return ""
    return re.sub(r"\s+", " ", str(val)).strip()


_PDF_UNICODE_MAP = str.maketrans(
    {
        "\u2014": " - ",
        "\u2013": " - ",
        "\u2212": "-",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2026": "...",
        "\u2022": "-",
        "\u00a0": " ",
    }
)


def _pdf_safe_text(val: Any) -> str:
    """Normalize punctuation to WinAnsi-safe ASCII/Latin-1 for Base-14 PDF fonts."""
    cleaned = _clean_text(val).translate(_PDF_UNICODE_MAP)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned.encode("latin-1", "ignore").decode("latin-1")


def _rgb01(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    return (rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0)


def _rgb_hex(rgb: tuple[int, int, int]) -> str:
    return "{:02X}{:02X}{:02X}".format(*rgb)


def _get_ordered_sections(data: dict[str, Any]) -> list[str]:
    raw_order = data.get("sectionOrder") or DEFAULT_SECTION_ORDER
    seen: list[str] = []
    for key in raw_order:
        if key in SECTION_LABELS and key not in seen:
            seen.append(key)
    for key in DEFAULT_SECTION_ORDER:
        if key not in seen:
            seen.append(key)
    return seen


def _section_label(sec_key: str, resolved_key: str) -> str:
    if resolved_key == "student-fresher" and sec_key == "experience":
        return "Experience & Internships"
    if resolved_key == "experienced-professional" and sec_key == "summary":
        return "Profile"
    return SECTION_LABELS[sec_key]


def _build_contact_line(contact: dict[str, Any], sep: str = "  |  ") -> str:
    parts = [
        _clean_text(contact.get("location")),
        _clean_text(contact.get("email")),
        _clean_text(contact.get("phone")),
        _clean_text(contact.get("linkedin")),
        _clean_text(contact.get("github")),
        _clean_text(contact.get("portfolio")),
    ]
    return sep.join(p for p in parts if p)


def _wrap_pdf_lines(text: str, fontname: str, fontsize: float, max_width: float) -> list[str]:
    safe = _pdf_safe_text(text)
    words = safe.split()
    if not words:
        return []

    def break_long_token(token: str) -> list[str]:
        if pymupdf.get_text_length(token, fontname=fontname, fontsize=fontsize) <= max_width:
            return [token]
        parts: list[str] = []
        chunk = ""
        for ch in token:
            cand = chunk + ch
            if chunk and pymupdf.get_text_length(cand, fontname=fontname, fontsize=fontsize) > max_width:
                parts.append(chunk)
                chunk = ch
            else:
                chunk = cand
        if chunk:
            parts.append(chunk)
        return parts

    expanded: list[str] = []
    for w in words:
        expanded.extend(break_long_token(w))

    lines: list[str] = []
    current = expanded[0]
    for w in expanded[1:]:
        candidate = f"{current} {w}"
        if pymupdf.get_text_length(candidate, fontname=fontname, fontsize=fontsize) <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = w
    lines.append(current)
    return lines


# =============================================================================
# MODERN MINIMAL 2-COLUMN SIDEBAR PDF RENDERER
# =============================================================================
def _export_modern_minimal_sidebar_pdf(resume_data: dict[str, Any], spec: dict[str, Any]) -> bytes:
    page_w, page_h = 612.0, 792.0
    sidebar_w = 192.0
    side_pad = 22.0
    side_content_w = sidebar_w - 2 * side_pad
    main_x = sidebar_w + 26.0
    main_right = page_w - 34.0
    main_w = main_right - main_x
    margin_top = 36.0
    margin_bottom = 36.0

    font_reg = spec["pdf_font"]
    font_bold = spec["pdf_bold"]
    font_ital = spec["pdf_italic"]

    ink = _rgb01(spec["accent_rgb"])
    brand = _rgb01(spec["brand_rgb"])
    sub_ink = _rgb01(spec["sub_rgb"])
    body_ink = (0.18, 0.21, 0.26)
    side_bg = _rgb01(spec["sidebar_bg_rgb"])
    side_bdr = _rgb01(spec["sidebar_border_rgb"])
    rule_col = _rgb01(spec["rule_rgb"])
    white = (1.0, 1.0, 1.0)

    doc = pymupdf.open()

    def create_styled_page() -> pymupdf.Page:
        p = doc.new_page(width=page_w, height=page_h)
        p.draw_rect(pymupdf.Rect(0, 0, sidebar_w, page_h), color=None, fill=side_bg)
        p.draw_line(
            pymupdf.Point(sidebar_w, 0),
            pymupdf.Point(sidebar_w, page_h),
            color=side_bdr,
            width=0.9,
        )
        return p

    create_styled_page()

    def get_page(idx: int) -> pymupdf.Page:
        while idx >= len(doc):
            create_styled_page()
        return doc[idx]

    contact = resume_data.get("contact") or {}
    full_name = _pdf_safe_text(contact.get("fullName")) or "Your Name"
    headline = _pdf_safe_text(contact.get("headline"))
    initials = "".join(part[0].upper() for part in full_name.split() if part)[:2] or "YN"

    # ---- LEFT SIDEBAR STREAM ----
    s_idx = 0
    sy = margin_top

    def side_space(h: float) -> None:
        nonlocal s_idx, sy
        if sy + h > page_h - margin_bottom:
            s_idx += 1
            sy = margin_top

    def side_heading(title: str) -> None:
        nonlocal sy
        side_space(24.0)
        sy += 8.0
        p = get_page(s_idx)
        p.insert_text((side_pad, sy + 8.5), _pdf_safe_text(title.upper()), fontname=font_bold, fontsize=8.5, color=brand)
        sy += 12.0
        p.draw_line(
            pymupdf.Point(side_pad, sy),
            pymupdf.Point(sidebar_w - side_pad, sy),
            color=rule_col,
            width=0.75,
        )
        sy += 7.0

    def side_wrap(text: str, fnt: str, sz: float, col: tuple[float, float, float], gap: float = 2.6) -> None:
        nonlocal sy
        for ln in _wrap_pdf_lines(text, fnt, sz, side_content_w):
            side_space(sz + gap)
            get_page(s_idx).insert_text((side_pad, sy + sz), ln, fontname=fnt, fontsize=sz, color=col)
            sy += sz + gap

    # Monogram badge
    p0 = get_page(0)
    badge_rect = pymupdf.Rect(side_pad, sy, side_pad + 34, sy + 34)
    p0.draw_rect(badge_rect, color=None, fill=brand)
    iw = pymupdf.get_text_length(initials, fontname=font_bold, fontsize=12.5)
    p0.insert_text((side_pad + (34 - iw) / 2.0, sy + 22.0), initials, fontname=font_bold, fontsize=12.5, color=white)
    sy += 44.0

    # Contact stack
    contact_fields = [
        ("LOCATION", contact.get("location")),
        ("EMAIL", contact.get("email")),
        ("PHONE", contact.get("phone")),
        ("LINKEDIN", contact.get("linkedin")),
        ("GITHUB", contact.get("github")),
        ("PORTFOLIO", contact.get("portfolio")),
    ]
    present_contacts = [(lbl, _clean_text(val)) for lbl, val in contact_fields if _clean_text(val)]
    if present_contacts:
        side_heading("Contact")
        for lbl, val in present_contacts:
            side_space(18.0)
            get_page(s_idx).insert_text((side_pad, sy + 6.8), lbl, fontname=font_bold, fontsize=6.8, color=sub_ink)
            sy += 8.8
            side_wrap(val, font_reg, 8.2, ink, gap=2.2)
            sy += 3.0

    ordered_sections = _get_ordered_sections(resume_data)
    sidebar_keys = {"skills", "education", "certifications"}

    for sec_key in [k for k in ordered_sections if k in sidebar_keys]:
        if sec_key == "skills":
            skills = [_clean_text(s) for s in (resume_data.get("skills") or []) if _clean_text(s)]
            if not skills:
                continue
            side_heading("Skills")
            cur_x = side_pad
            row_h = 15.0
            for skill in skills:
                safe_s = _pdf_safe_text(skill)
                tw = pymupdf.get_text_length(safe_s, fontname=font_reg, fontsize=7.8)
                pill_w = min(side_content_w, tw + 10.0)
                if cur_x > side_pad and cur_x + pill_w > sidebar_w - side_pad:
                    cur_x = side_pad
                    sy += row_h + 4.0
                side_space(row_h + 4.0)
                p = get_page(s_idx)
                rect = pymupdf.Rect(cur_x, sy, cur_x + pill_w, sy + row_h)
                p.draw_rect(rect, color=rule_col, fill=white, width=0.6)
                p.insert_text((cur_x + 5.0, sy + 10.5), safe_s, fontname=font_reg, fontsize=7.8, color=ink)
                cur_x += pill_w + 4.5
            sy += row_h + 6.0

        elif sec_key == "education":
            entries = [e for e in (resume_data.get("education") or []) if _clean_text(e.get("degree")) or _clean_text(e.get("institution"))]
            if not entries:
                continue
            side_heading("Education")
            for edu in entries:
                deg = _clean_text(edu.get("degree"))
                inst = _clean_text(edu.get("institution"))
                dates = _clean_text(edu.get("dates"))
                details = _clean_text(edu.get("details"))
                if deg:
                    side_wrap(deg, font_bold, 8.6, ink, gap=2.0)
                if inst:
                    side_wrap(inst, font_reg, 8.1, sub_ink, gap=1.8)
                if dates:
                    side_wrap(dates, font_ital, 7.6, sub_ink, gap=1.8)
                if details:
                    side_wrap(details, font_reg, 7.6, body_ink, gap=1.8)
                sy += 5.0

        elif sec_key == "certifications":
            entries = [c for c in (resume_data.get("certifications") or []) if _clean_text(c.get("name"))]
            if not entries:
                continue
            side_heading("Certifications")
            for cert in entries:
                cname = _clean_text(cert.get("name"))
                meta = " - ".join(x for x in (_clean_text(cert.get("issuer")), _clean_text(cert.get("date"))) if x)
                side_wrap(cname, font_bold, 8.3, ink, gap=1.8)
                if meta:
                    side_wrap(meta, font_reg, 7.6, sub_ink, gap=1.8)
                sy += 4.0

    # ---- RIGHT MAIN COLUMN STREAM ----
    m_idx = 0
    my = margin_top

    def main_space(h: float) -> None:
        nonlocal m_idx, my
        if my + h > page_h - margin_bottom:
            m_idx += 1
            my = margin_top

    def main_wrap(text: str, x: float, width: float, fnt: str, sz: float, col: tuple[float, float, float], gap: float = 3.2) -> None:
        nonlocal my
        for ln in _wrap_pdf_lines(text, fnt, sz, width):
            main_space(sz + gap)
            get_page(m_idx).insert_text((x, my + sz), ln, fontname=fnt, fontsize=sz, color=col)
            my += sz + gap

    def main_heading(title: str) -> None:
        nonlocal my
        main_space(28.0)
        my += 10.0
        p = get_page(m_idx)
        p.insert_text((main_x, my + 9.2), _pdf_safe_text(title.upper()), fontname=font_bold, fontsize=9.2, color=brand)
        my += 13.0
        p.draw_line(pymupdf.Point(main_x, my), pymupdf.Point(main_right, my), color=rule_col, width=0.8)
        my += 8.0

    def main_lr_row(left_text: str, right_text: str, x: float, width: float, sz: float = 9.9) -> None:
        nonlocal my
        safe_r = _pdf_safe_text(right_text)
        rw = pymupdf.get_text_length(safe_r, fontname=font_reg, fontsize=sz - 1.0) if safe_r else 0.0
        max_lw = max(100.0, width - rw - 10.0)
        lines = _wrap_pdf_lines(left_text, font_bold, sz, max_lw)
        if not lines:
            return
        line_h = sz + 3.2
        main_space(line_h)
        p = get_page(m_idx)
        p.insert_text((x, my + sz), lines[0], fontname=font_bold, fontsize=sz, color=ink)
        if safe_r:
            p.insert_text((x + width - rw, my + sz), safe_r, fontname=font_reg, fontsize=sz - 1.0, color=sub_ink)
        my += line_h
        for extra in lines[1:]:
            main_space(line_h)
            get_page(m_idx).insert_text((x, my + sz), extra, fontname=font_bold, fontsize=sz, color=ink)
            my += line_h

    def main_bullet(text: str, x: float, width: float, sz: float = 9.3) -> None:
        nonlocal my
        wrapped = _wrap_pdf_lines(text, font_reg, sz, width - 14.0)
        line_h = sz + 3.0
        for idx, ln in enumerate(wrapped):
            main_space(line_h)
            p = get_page(m_idx)
            if idx == 0:
                p.insert_text((x + 3.0, my + sz), "-", fontname=font_bold, fontsize=sz, color=brand)
            p.insert_text((x + 13.0, my + sz), ln, fontname=font_reg, fontsize=sz, color=body_ink)
            my += line_h
        my += 1.5

    # Main Header Block
    main_wrap(full_name, main_x, main_w, font_bold, 20.0, ink, gap=4.0)
    if headline:
        main_wrap(headline, main_x, main_w, font_reg, 10.4, brand, gap=4.0)
    my += 3.0
    get_page(m_idx).draw_rect(pymupdf.Rect(main_x, my, main_x + 42.0, my + 2.6), color=None, fill=brand)
    my += 10.0

    for sec_key in [k for k in ordered_sections if k not in sidebar_keys]:
        if sec_key == "summary":
            summary = _clean_text(resume_data.get("summary"))
            if not summary:
                continue
            main_heading(_section_label("summary", "experienced-professional"))
            main_wrap(summary, main_x, main_w, font_reg, 9.5, body_ink, gap=3.5)
            my += 2.0

        elif sec_key == "experience":
            entries = [e for e in (resume_data.get("experience") or []) if _clean_text(e.get("role")) or _clean_text(e.get("company"))]
            if not entries:
                continue
            main_heading("Work Experience")
            tl_x = main_x + 12.0
            tl_w = main_w - 12.0
            for exp in entries:
                role = _clean_text(exp.get("role"))
                company = _clean_text(exp.get("company"))
                loc = _clean_text(exp.get("location"))
                dates = _clean_text(exp.get("dates"))
                title_line = f"{role} - {company}" if role and company else (role or company)

                main_space(24.0)
                start_page = m_idx
                start_y = my
                # Draw timeline node dot
                get_page(m_idx).draw_circle(pymupdf.Point(main_x + 3.0, my + 6.0), 2.3, color=brand, fill=brand)
                main_lr_row(title_line, dates, tl_x, tl_w, sz=9.9)
                if loc:
                    main_wrap(loc, tl_x, tl_w, font_ital, 8.6, sub_ink, gap=2.4)
                for b in exp.get("bullets") or []:
                    cb = _clean_text(b)
                    if cb:
                        main_bullet(cb, tl_x, tl_w)
                if m_idx == start_page and my > start_y + 10.0:
                    get_page(m_idx).draw_line(
                        pymupdf.Point(main_x + 3.0, start_y + 9.0),
                        pymupdf.Point(main_x + 3.0, my - 2.0),
                        color=rule_col,
                        width=1.1,
                    )
                my += 5.0

        elif sec_key == "projects":
            entries = [p for p in (resume_data.get("projects") or []) if _clean_text(p.get("name")) or _clean_text(p.get("description"))]
            if not entries:
                continue
            main_heading("Projects")
            for proj in entries:
                name = _clean_text(proj.get("name"))
                tech = _clean_text(proj.get("tech"))
                link = _clean_text(proj.get("link"))
                desc = _clean_text(proj.get("description"))
                left = f"{name} ({tech})" if name and tech else (name or tech)
                main_lr_row(left, link, main_x, main_w, sz=9.7)
                if desc:
                    main_bullet(desc, main_x, main_w)
                my += 3.0

        elif sec_key == "achievements":
            items = [_clean_text(a) for a in (resume_data.get("achievements") or []) if _clean_text(a)]
            if not items:
                continue
            main_heading("Achievements")
            for ach in items:
                main_bullet(ach, main_x, main_w)

    buf = io.BytesIO()
    doc.save(buf, deflate=True)
    doc.close()
    return buf.getvalue()


# =============================================================================
# MAIN PDF EXPORTER (Dispatches All 4 Distinct Layouts + ATS-Safe Single-Column)
# =============================================================================
def export_resume_pdf(
    resume_data: dict[str, Any],
    template_key: str = "classic-professional",
    ats_safe: bool = False,
) -> bytes:
    """
    Generate a crisp, 100% selectable-text PDF via PyMuPDF matching the selected template.
    When template_key is Modern Minimal ('experienced-professional') and ats_safe=False,
    renders the asymmetric 2-column sidebar layout; when ats_safe=True, renders a clean
    single-column ATS-safe version using Modern Minimal's typography and palette.
    """
    resolved_key = resolve_template_key(template_key)
    spec = TEMPLATE_SPECS[resolved_key]

    if resolved_key == "experienced-professional" and not ats_safe:
        return _export_modern_minimal_sidebar_pdf(resume_data, spec)

    is_classic = resolved_key == "classic-professional"
    is_tech = resolved_key == "technical-resume"
    is_grad = resolved_key == "student-fresher"
    is_modern_ats = resolved_key == "experienced-professional" and ats_safe

    font_reg = spec["pdf_font"]
    font_bold = spec["pdf_bold"]
    font_ital = spec["pdf_italic"]
    font_mono = spec.get("pdf_mono", "cour")
    font_mono_bold = spec.get("pdf_mono_bold", "cobo")

    ink = _rgb01(spec["accent_rgb"])
    brand = _rgb01(spec.get("brand_rgb", spec["accent_rgb"]))
    heading_ink = _rgb01(spec.get("heading_rgb", spec.get("brand_rgb", spec["accent_rgb"])))
    sub_ink = _rgb01(spec["sub_rgb"])
    rule_col = _rgb01(spec["rule_rgb"])
    body_ink = (0.16, 0.14, 0.12) if is_classic else (0.15, 0.19, 0.24)

    page_w, page_h = 612.0, 792.0
    margin_x = 46.0 if is_classic else 42.0
    margin_top = 42.0
    margin_bottom = 42.0
    content_w = page_w - 2 * margin_x

    doc = pymupdf.open()
    page = doc.new_page(width=page_w, height=page_h)
    y = margin_top

    def ensure_space(needed_h: float) -> None:
        nonlocal page, y
        if y + needed_h > page_h - margin_bottom:
            page = doc.new_page(width=page_w, height=page_h)
            y = margin_top

    def draw_wrapped(
        text: str,
        x: float,
        width: float,
        fontname: str,
        fontsize: float,
        color: tuple[float, float, float],
        line_gap: float = 3.2,
    ) -> None:
        nonlocal y
        wrapped = _wrap_pdf_lines(text, fontname, fontsize, width)
        line_h = fontsize + line_gap
        for ln in wrapped:
            ensure_space(line_h)
            page.insert_text((x, y + fontsize), ln, fontname=fontname, fontsize=fontsize, color=color)
            y += line_h

    def draw_section_header(title: str) -> None:
        nonlocal y
        ensure_space(28.0)
        y += 9.0
        label = _pdf_safe_text(title.upper())

        if is_tech:
            # Left vertical teal accent bar + crisp hairline bottom border
            page.draw_rect(pymupdf.Rect(margin_x, y, margin_x + 3.2, y + 13.0), color=None, fill=brand)
            page.insert_text((margin_x + 9.0, y + 10.2), label, fontname=font_bold, fontsize=10.2, color=ink)
            y += 14.5
            page.draw_line(
                pymupdf.Point(margin_x, y),
                pymupdf.Point(page_w - margin_x, y),
                color=rule_col,
                width=0.8,
            )
            y += 7.0
        elif is_grad:
            page.insert_text((margin_x, y + 10.2), label, fontname=font_bold, fontsize=10.0, color=heading_ink)
            y += 13.5
            page.draw_line(
                pymupdf.Point(margin_x, y),
                pymupdf.Point(page_w - margin_x, y),
                color=rule_col,
                width=1.0,
            )
            y += 7.0
        elif is_modern_ats:
            page.insert_text((margin_x, y + 9.8), label, fontname=font_bold, fontsize=9.8, color=brand)
            y += 13.5
            page.draw_line(
                pymupdf.Point(margin_x, y),
                pymupdf.Point(page_w - margin_x, y),
                color=rule_col,
                width=0.9,
            )
            y += 7.5
        else:
            # Classic Professional serif heading with bronze rule
            page.insert_text((margin_x, y + 10.5), label, fontname=font_bold, fontsize=10.5, color=ink)
            y += 14.0
            page.draw_line(
                pymupdf.Point(margin_x, y),
                pymupdf.Point(page_w - margin_x, y),
                color=rule_col,
                width=0.9,
            )
            y += 7.0

    def draw_left_right_row(
        left_text: str,
        right_text: str,
        fontsize: float = 10.0,
        bold_left: bool = True,
        right_mono: bool = False,
        x: float | None = None,
        width: float | None = None,
    ) -> None:
        nonlocal y
        bx = margin_x if x is None else x
        bw = content_w if width is None else width
        line_h = fontsize + 3.5
        ensure_space(line_h)
        safe_right = _pdf_safe_text(right_text)
        r_font = font_mono_bold if right_mono else font_reg
        r_size = fontsize - 1.2 if right_mono else fontsize - 0.5
        r_col = brand if right_mono else sub_ink
        right_w = pymupdf.get_text_length(safe_right, fontname=r_font, fontsize=r_size) if safe_right else 0.0
        max_left_w = max(120.0, bw - right_w - 14.0)
        left_lines = _wrap_pdf_lines(left_text, font_bold if bold_left else font_reg, fontsize, max_left_w)
        if not left_lines:
            return
        page.insert_text(
            (bx, y + fontsize),
            left_lines[0],
            fontname=font_bold if bold_left else font_reg,
            fontsize=fontsize,
            color=ink,
        )
        if safe_right:
            page.insert_text((bx + bw - right_w, y + fontsize), safe_right, fontname=r_font, fontsize=r_size, color=r_col)
        y += line_h
        for extra in left_lines[1:]:
            ensure_space(line_h)
            page.insert_text(
                (bx, y + fontsize),
                extra,
                fontname=font_bold if bold_left else font_reg,
                fontsize=fontsize,
                color=ink,
            )
            y += line_h

    def draw_bullet(text: str, fontsize: float = 9.5) -> None:
        nonlocal y
        bullet_x = margin_x + 8.0
        text_x = margin_x + 18.0
        wrapped = _wrap_pdf_lines(text, font_reg, fontsize, content_w - 18.0)
        if not wrapped:
            return
        line_h = fontsize + 3.0
        for idx, ln in enumerate(wrapped):
            ensure_space(line_h)
            if idx == 0:
                page.insert_text((bullet_x, y + fontsize), "-", fontname=font_bold, fontsize=fontsize, color=brand if (is_tech or is_grad) else sub_ink)
            page.insert_text((text_x, y + fontsize), ln, fontname=font_reg, fontsize=fontsize, color=body_ink)
            y += line_h
        y += 1.5

    # ---- HEADER PER TEMPLATE ----
    contact = resume_data.get("contact") or {}
    full_name = _pdf_safe_text(contact.get("fullName")) or "Your Name"
    headline = _pdf_safe_text(contact.get("headline"))
    contact_line = _pdf_safe_text(_build_contact_line(contact))

    if is_tech:
        # Full-bleed dark slate developer banner
        banner_bg = _rgb01(spec["banner_rgb"])
        banner_accent = _rgb01(spec["banner_accent_rgb"])
        white = (1.0, 1.0, 1.0)
        muted_light = (0.82, 0.87, 0.92)

        dev_parts = []
        for label, field in (
            ("GitHub", "github"),
            ("Portfolio", "portfolio"),
            ("LinkedIn", "linkedin"),
            ("Email", "email"),
            ("Phone", "phone"),
            ("Loc", "location"),
        ):
            val = _clean_text(contact.get(field))
            if val:
                dev_parts.append(f"{label}: {val}")
        dev_line = _pdf_safe_text("  |  ".join(dev_parts))
        dev_wrapped = _wrap_pdf_lines(dev_line, font_mono, 8.0, content_w) if dev_line else []
        banner_h = 46.0 + (15.0 if headline else 0.0) + len(dev_wrapped) * 11.5 + 16.0

        page.draw_rect(pymupdf.Rect(0, 0, page_w, banner_h), color=None, fill=banner_bg)
        by = 24.0
        page.insert_text((margin_x, by + 18.0), full_name, fontname=font_bold, fontsize=18.5, color=white)
        by += 22.0
        if headline:
            page.insert_text((margin_x, by + 10.0), headline, fontname=font_reg, fontsize=10.2, color=banner_accent)
            by += 15.0
        by += 4.0
        for ln in dev_wrapped:
            page.insert_text((margin_x, by + 8.0), ln, fontname=font_mono, fontsize=8.0, color=muted_light)
            by += 11.5
        y = banner_h + 12.0

    elif is_grad:
        # Split Left-Right Header over warm terracotta rule
        right_lines = [
            _pdf_safe_text("  |  ".join(x for x in (_clean_text(contact.get("location")), _clean_text(contact.get("phone"))) if x)),
            _pdf_safe_text(_clean_text(contact.get("email"))),
            _pdf_safe_text("  |  ".join(x for x in (_clean_text(contact.get("github")), _clean_text(contact.get("linkedin")), _clean_text(contact.get("portfolio"))) if x)),
        ]
        right_lines = [ln for ln in right_lines if ln]
        start_y = y
        page.insert_text((margin_x, y + 18.0), full_name, fontname=font_bold, fontsize=18.0, color=ink)
        ly = y + 22.0
        if headline:
            for ln in _wrap_pdf_lines(headline, font_bold, 9.8, content_w * 0.56):
                page.insert_text((margin_x, ly + 9.8), ln, fontname=font_bold, fontsize=9.8, color=brand)
                ly += 12.5
        ry = start_y + 4.0
        for rln in right_lines:
            rw = pymupdf.get_text_length(rln, fontname=font_reg, fontsize=8.3)
            page.insert_text((page_w - margin_x - rw, ry + 8.3), rln, fontname=font_reg, fontsize=8.3, color=sub_ink)
            ry += 11.5
        y = max(ly, ry) + 6.0
        page.draw_line(pymupdf.Point(margin_x, y), pymupdf.Point(page_w - margin_x, y), color=brand, width=2.0)
        y += 8.0

    elif is_classic:
        # Centered serif masthead with corporate double rule
        name_size = 19.0
        nw = pymupdf.get_text_length(full_name, fontname=font_bold, fontsize=name_size)
        page.insert_text(((page_w - nw) / 2.0, y + name_size), full_name, fontname=font_bold, fontsize=name_size, color=ink)
        y += name_size + 4.5
        if headline:
            hw = pymupdf.get_text_length(headline, fontname=font_ital, fontsize=10.4)
            page.insert_text(((page_w - hw) / 2.0, y + 10.4), headline, fontname=font_ital, fontsize=10.4, color=sub_ink)
            y += 14.0
        if contact_line:
            for cl in _wrap_pdf_lines(contact_line, font_reg, 8.8, content_w):
                cw = pymupdf.get_text_length(cl, fontname=font_reg, fontsize=8.8)
                page.insert_text(((page_w - cw) / 2.0, y + 8.8), cl, fontname=font_reg, fontsize=8.8, color=sub_ink)
                y += 12.0
        y += 4.0
        # Double rule (thick dark top + thin bronze bottom)
        page.draw_line(pymupdf.Point(margin_x, y), pymupdf.Point(page_w - margin_x, y), color=ink, width=1.6)
        page.draw_line(pymupdf.Point(margin_x, y + 2.8), pymupdf.Point(page_w - margin_x, y + 2.8), color=rule_col, width=0.75)
        y += 9.0

    else:
        # Modern Minimal ATS-Safe Single-Column Header
        page.insert_text((margin_x, y + 19.0), full_name, fontname=font_bold, fontsize=19.0, color=ink)
        y += 23.0
        if headline:
            draw_wrapped(headline, margin_x, content_w, font_reg, 10.4, brand, line_gap=3.0)
        if contact_line:
            draw_wrapped(contact_line, margin_x, content_w, font_reg, 8.7, sub_ink, line_gap=2.8)
        y += 4.0
        page.draw_line(pymupdf.Point(margin_x, y), pymupdf.Point(page_w - margin_x, y), color=brand, width=1.6)
        y += 8.0

    # ---- ORDERED SECTIONS ----
    for sec_key in _get_ordered_sections(resume_data):
        if sec_key == "summary":
            summary = _clean_text(resume_data.get("summary"))
            if not summary:
                continue
            draw_section_header(_section_label("summary", resolved_key))
            draw_wrapped(summary, margin_x, content_w, font_reg, 9.6, body_ink, line_gap=3.4)
            y += 2.0

        elif sec_key == "experience":
            entries = [e for e in (resume_data.get("experience") or []) if _clean_text(e.get("role")) or _clean_text(e.get("company"))]
            if not entries:
                continue
            draw_section_header(_section_label("experience", resolved_key))
            for exp in entries:
                role = _clean_text(exp.get("role"))
                company = _clean_text(exp.get("company"))
                loc = _clean_text(exp.get("location"))
                dates = _clean_text(exp.get("dates"))
                title_line = f"{role} — {company}" if role and company else (role or company)
                draw_left_right_row(title_line, dates, fontsize=10.0, bold_left=True, right_mono=is_tech)
                if loc:
                    draw_wrapped(loc, margin_x, content_w, font_ital, 8.7, sub_ink, line_gap=2.4)
                for b in exp.get("bullets") or []:
                    cb = _clean_text(b)
                    if cb:
                        draw_bullet(cb)
                y += 4.0

        elif sec_key == "education":
            entries = [e for e in (resume_data.get("education") or []) if _clean_text(e.get("degree")) or _clean_text(e.get("institution"))]
            if not entries:
                continue

            if is_grad:
                # Highlighted Academic Education Banner Box
                hl_bg = _rgb01(spec["highlight_bg_rgb"])
                hl_bdr = _rgb01(spec["highlight_border_rgb"])
                # Estimate height cleanly
                inner_x = margin_x + 12.0
                inner_w = content_w - 20.0
                est_h = 26.0
                for edu in entries:
                    heading = " - ".join(x for x in (_clean_text(edu.get("degree")), _clean_text(edu.get("institution"))) if x)
                    est_h += max(1, len(_wrap_pdf_lines(heading, font_bold, 10.0, inner_w - 90.0))) * 13.5
                    if _clean_text(edu.get("details")):
                        est_h += len(_wrap_pdf_lines(_clean_text(edu.get("details")), font_reg, 9.0, inner_w)) * 11.8
                    est_h += 6.0
                ensure_space(est_h + 12.0)
                y += 6.0
                box_top = y
                page.draw_rect(pymupdf.Rect(margin_x, box_top, page_w - margin_x, box_top + est_h), color=hl_bdr, fill=hl_bg, width=0.8)
                page.draw_rect(pymupdf.Rect(margin_x, box_top, margin_x + 3.5, box_top + est_h), color=None, fill=brand)
                y = box_top + 8.0
                page.insert_text((inner_x, y + 9.5), "EDUCATION", fontname=font_bold, fontsize=9.5, color=heading_ink)
                y += 14.0
                for edu in entries:
                    degree = _clean_text(edu.get("degree"))
                    inst = _clean_text(edu.get("institution"))
                    dates = _clean_text(edu.get("dates"))
                    details = _clean_text(edu.get("details"))
                    heading = f"{degree} — {inst}" if degree and inst else (degree or inst)
                    draw_left_right_row(heading, dates, fontsize=9.9, bold_left=True, x=inner_x, width=inner_w)
                    if details:
                        draw_wrapped(details, inner_x, inner_w, font_reg, 9.0, sub_ink, line_gap=2.5)
                    y += 3.0
                y = max(y + 4.0, box_top + est_h + 6.0)
            else:
                draw_section_header(_section_label("education", resolved_key))
                for edu in entries:
                    degree = _clean_text(edu.get("degree"))
                    inst = _clean_text(edu.get("institution"))
                    dates = _clean_text(edu.get("dates"))
                    details = _clean_text(edu.get("details"))
                    heading = f"{degree} — {inst}" if degree and inst else (degree or inst)
                    draw_left_right_row(heading, dates, fontsize=9.9, bold_left=True, right_mono=is_tech)
                    if details:
                        draw_wrapped(details, margin_x, content_w, font_reg, 9.1, sub_ink, line_gap=2.6)
                    y += 3.5

        elif sec_key == "skills":
            skills = [_clean_text(s) for s in (resume_data.get("skills") or []) if _clean_text(s)]
            if not skills:
                continue
            draw_section_header(_section_label("skills", resolved_key))
            if is_tech or is_grad:
                chip_bg = (0.94, 0.99, 0.98) if is_tech else (0.996, 0.97, 0.93)
                chip_bdr = (0.60, 0.96, 0.89) if is_tech else (0.95, 0.84, 0.68)
                chip_ink = (0.07, 0.37, 0.35) if is_tech else (0.47, 0.21, 0.06)
                chip_font = font_mono if is_tech else font_reg
                cur_x = margin_x
                chip_h = 15.5
                for skill in skills:
                    safe_s = _pdf_safe_text(skill)
                    tw = pymupdf.get_text_length(safe_s, fontname=chip_font, fontsize=8.3)
                    cw = min(content_w, tw + 11.0)
                    if cur_x > margin_x and cur_x + cw > page_w - margin_x:
                        cur_x = margin_x
                        y += chip_h + 4.5
                    ensure_space(chip_h + 5.0)
                    page.draw_rect(pymupdf.Rect(cur_x, y, cur_x + cw, y + chip_h), color=chip_bdr, fill=chip_bg, width=0.65)
                    page.insert_text((cur_x + 5.5, y + 11.0), safe_s, fontname=chip_font, fontsize=8.3, color=chip_ink)
                    cur_x += cw + 5.0
                y += chip_h + 6.0
            else:
                draw_wrapped(", ".join(skills), margin_x, content_w, font_reg, 9.6, body_ink, line_gap=3.4)
                y += 2.0

        elif sec_key == "projects":
            entries = [p for p in (resume_data.get("projects") or []) if _clean_text(p.get("name")) or _clean_text(p.get("description"))]
            if not entries:
                continue
            draw_section_header(_section_label("projects", resolved_key))
            for proj in entries:
                name = _clean_text(proj.get("name"))
                tech = _clean_text(proj.get("tech"))
                link = _clean_text(proj.get("link"))
                desc = _clean_text(proj.get("description"))
                if is_tech:
                    # Bordered developer project card
                    card_pad = 9.0
                    inner_x = margin_x + card_pad
                    inner_w = content_w - 2 * card_pad
                    left_hdr = f"{name}  [{tech}]" if name and tech else (name or tech)
                    desc_lines = _wrap_pdf_lines(desc, font_reg, 9.1, inner_w) if desc else []
                    card_h = 18.0 + len(desc_lines) * 12.2 + 10.0
                    ensure_space(card_h + 6.0)
                    card_top = y
                    page.draw_rect(
                        pymupdf.Rect(margin_x, card_top, page_w - margin_x, card_top + card_h),
                        color=(0.88, 0.91, 0.94),
                        fill=(0.97, 0.98, 0.99),
                        width=0.7,
                    )
                    y = card_top + 7.0
                    draw_left_right_row(left_hdr, link, fontsize=9.7, bold_left=True, right_mono=True, x=inner_x, width=inner_w)
                    if desc:
                        draw_wrapped(desc, inner_x, inner_w, font_reg, 9.1, body_ink, line_gap=2.8)
                    y = max(y + 4.0, card_top + card_h + 5.0)
                else:
                    left = f"{name} ({tech})" if name and tech else (name or tech)
                    draw_left_right_row(left, link, fontsize=9.9, bold_left=True)
                    if desc:
                        draw_bullet(desc)
                    y += 3.0

        elif sec_key == "certifications":
            entries = [c for c in (resume_data.get("certifications") or []) if _clean_text(c.get("name"))]
            if not entries:
                continue
            draw_section_header(_section_label("certifications", resolved_key))
            for cert in entries:
                cname = _clean_text(cert.get("name"))
                issuer = _clean_text(cert.get("issuer"))
                date = _clean_text(cert.get("date"))
                left = f"{cname} — {issuer}" if issuer else cname
                draw_left_right_row(left, date, fontsize=9.6, bold_left=False, right_mono=is_tech)
                y += 1.5

        elif sec_key == "achievements":
            items = [_clean_text(a) for a in (resume_data.get("achievements") or []) if _clean_text(a)]
            if not items:
                continue
            draw_section_header(_section_label("achievements", resolved_key))
            for ach in items:
                draw_bullet(ach)

    buf = io.BytesIO()
    doc.save(buf, deflate=True)
    doc.close()
    return buf.getvalue()


# =============================================================================
# DOCX XML HELPERS (Zero Layout Tables — 100% ATS-Safe Single-Column Word)
# =============================================================================
def _set_paragraph_borders(
    paragraph,
    bottom_color: str | None = None,
    bottom_val: str = "single",
    bottom_sz: str = "6",
    left_color: str | None = None,
    left_sz: str = "18",
) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    if bottom_color:
        bottom = OxmlElement("w:bottom")
        bottom.set(qn("w:val"), bottom_val)
        bottom.set(qn("w:sz"), bottom_sz)
        bottom.set(qn("w:space"), "3")
        bottom.set(qn("w:color"), bottom_color)
        p_bdr.append(bottom)
    if left_color:
        left = OxmlElement("w:left")
        left.set(qn("w:val"), "single")
        left.set(qn("w:sz"), left_sz)
        left.set(qn("w:space"), "6")
        left.set(qn("w:color"), left_color)
        p_bdr.append(left)
    p_pr.append(p_bdr)


def _set_paragraph_shading(paragraph, fill_hex: str) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill_hex)
    p_pr.append(shd)


def export_resume_docx(
    resume_data: dict[str, Any],
    template_key: str = "classic-professional",
    ats_safe: bool = False,
) -> bytes:
    """
    Generate a clean, single-column, ATS-safe Word (.docx) document via python-docx
    with template-distinct typography, header styling, borders, shading, and hierarchy.
    Zero layout tables, zero text boxes, right-aligned date tab stops, selectable text.
    """
    resolved_key = resolve_template_key(template_key)
    spec = TEMPLATE_SPECS[resolved_key]

    is_classic = resolved_key == "classic-professional"
    is_modern = resolved_key == "experienced-professional"
    is_tech = resolved_key == "technical-resume"
    is_grad = resolved_key == "student-fresher"

    font_name = spec["docx_font"]
    mono_font = spec.get("docx_mono", "Consolas")
    ink_rgb = RGBColor(*spec["accent_rgb"])
    brand_rgb = RGBColor(*spec.get("brand_rgb", spec["accent_rgb"]))
    heading_rgb = RGBColor(*spec.get("heading_rgb", spec.get("brand_rgb", spec["accent_rgb"])))
    sub_rgb = RGBColor(*spec["sub_rgb"])
    rule_hex = _rgb_hex(spec["rule_rgb"])
    brand_hex = _rgb_hex(spec.get("brand_rgb", spec["accent_rgb"]))

    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.58)
        section.bottom_margin = Inches(0.58)
        section.left_margin = Inches(0.62)
        section.right_margin = Inches(0.62)

    normal_style = doc.styles["Normal"]
    normal_style.font.name = font_name
    normal_style.font.size = Pt(10)
    normal_style.font.color.rgb = RGBColor(38, 33, 29) if is_classic else RGBColor(30, 41, 59)

    tab_stop_right = Inches(7.25)

    def add_section_heading(title: str) -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(11)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(title.upper())
        run.bold = True
        run.font.name = font_name
        run.font.size = Pt(10.2 if is_modern else 10.5)
        run.font.color.rgb = heading_rgb if (is_grad or is_modern) else ink_rgb

        if is_tech:
            _set_paragraph_borders(p, bottom_color=rule_hex, bottom_sz="4", left_color=brand_hex, left_sz="20")
        elif is_grad:
            _set_paragraph_borders(p, bottom_color=rule_hex, bottom_sz="6")
        elif is_modern:
            _set_paragraph_borders(p, bottom_color=rule_hex, bottom_sz="6")
        else:
            _set_paragraph_borders(p, bottom_color=rule_hex, bottom_sz="6")

    def add_lr_row(
        left_text: str,
        right_text: str = "",
        bold_left: bool = True,
        right_mono: bool = False,
        shade_hex: str | None = None,
        left_accent_hex: str | None = None,
    ) -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(1.5)
        p.paragraph_format.tab_stops.add_tab_stop(tab_stop_right, WD_TAB_ALIGNMENT.RIGHT)
        if shade_hex:
            _set_paragraph_shading(p, shade_hex)
        if left_accent_hex:
            _set_paragraph_borders(p, left_color=left_accent_hex, left_sz="20")
        r_left = p.add_run(left_text)
        r_left.bold = bold_left
        r_left.font.name = font_name
        r_left.font.size = Pt(10)
        r_left.font.color.rgb = ink_rgb
        if right_text:
            r_right = p.add_run(f"\t{right_text}")
            r_right.font.name = mono_font if right_mono else font_name
            r_right.font.size = Pt(8.8 if right_mono else 9.5)
            r_right.font.color.rgb = brand_rgb if right_mono else sub_rgb

    def add_bullet(text: str) -> None:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(text)
        run.font.name = font_name
        run.font.size = Pt(9.7)

    # ---- HEADER PER TEMPLATE (Always Body-Level, Never Word Header) ----
    contact = resume_data.get("contact") or {}
    full_name = _clean_text(contact.get("fullName")) or "Your Name"
    headline = _clean_text(contact.get("headline"))
    contact_line = _build_contact_line(contact)

    if is_tech:
        banner_hex = _rgb_hex(spec["banner_rgb"])
        white_rgb = RGBColor(255, 255, 255)
        teal_rgb = RGBColor(*spec["banner_accent_rgb"])
        light_slate = RGBColor(203, 213, 225)

        p_name = doc.add_paragraph()
        p_name.paragraph_format.space_before = Pt(0)
        p_name.paragraph_format.space_after = Pt(2)
        _set_paragraph_shading(p_name, banner_hex)
        r_name = p_name.add_run(f" {full_name}")
        r_name.bold = True
        r_name.font.name = font_name
        r_name.font.size = Pt(18)
        r_name.font.color.rgb = white_rgb

        if headline:
            p_head = doc.add_paragraph()
            p_head.paragraph_format.space_before = Pt(0)
            p_head.paragraph_format.space_after = Pt(2)
            _set_paragraph_shading(p_head, banner_hex)
            r_head = p_head.add_run(f" {headline}")
            r_head.font.name = font_name
            r_head.font.size = Pt(10.5)
            r_head.font.color.rgb = teal_rgb

        dev_parts = []
        for label, field in (
            ("GitHub", "github"),
            ("Portfolio", "portfolio"),
            ("LinkedIn", "linkedin"),
            ("Email", "email"),
            ("Phone", "phone"),
            ("Location", "location"),
        ):
            val = _clean_text(contact.get(field))
            if val:
                dev_parts.append(f"{label}: {val}")
        if dev_parts:
            p_dev = doc.add_paragraph()
            p_dev.paragraph_format.space_before = Pt(0)
            p_dev.paragraph_format.space_after = Pt(6)
            _set_paragraph_shading(p_dev, banner_hex)
            r_dev = p_dev.add_run(" " + "  |  ".join(dev_parts))
            r_dev.font.name = mono_font
            r_dev.font.size = Pt(8.5)
            r_dev.font.color.rgb = light_slate

    elif is_grad:
        p_top = doc.add_paragraph()
        p_top.paragraph_format.space_before = Pt(0)
        p_top.paragraph_format.space_after = Pt(2)
        p_top.paragraph_format.tab_stops.add_tab_stop(tab_stop_right, WD_TAB_ALIGNMENT.RIGHT)
        r_name = p_top.add_run(full_name)
        r_name.bold = True
        r_name.font.name = font_name
        r_name.font.size = Pt(17.5)
        r_name.font.color.rgb = ink_rgb
        top_right = "  |  ".join(x for x in (_clean_text(contact.get("location")), _clean_text(contact.get("email"))) if x)
        if top_right:
            rr = p_top.add_run(f"\t{top_right}")
            rr.font.name = font_name
            rr.font.size = Pt(9)
            rr.font.color.rgb = sub_rgb

        p_sub = doc.add_paragraph()
        p_sub.paragraph_format.space_before = Pt(0)
        p_sub.paragraph_format.space_after = Pt(6)
        p_sub.paragraph_format.tab_stops.add_tab_stop(tab_stop_right, WD_TAB_ALIGNMENT.RIGHT)
        if headline:
            rh = p_sub.add_run(headline)
            rh.bold = True
            rh.font.name = font_name
            rh.font.size = Pt(10.2)
            rh.font.color.rgb = brand_rgb
        sub_right = "  |  ".join(
            x
            for x in (
                _clean_text(contact.get("phone")),
                _clean_text(contact.get("github")),
                _clean_text(contact.get("linkedin")),
            )
            if x
        )
        if sub_right:
            rsr = p_sub.add_run(f"\t{sub_right}")
            rsr.font.name = font_name
            rsr.font.size = Pt(8.8)
            rsr.font.color.rgb = sub_rgb
        _set_paragraph_borders(p_sub, bottom_color=brand_hex, bottom_sz="12")

    elif is_classic:
        p_name = doc.add_paragraph()
        p_name.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_name.paragraph_format.space_before = Pt(0)
        p_name.paragraph_format.space_after = Pt(2)
        r_name = p_name.add_run(full_name)
        r_name.bold = True
        r_name.font.name = font_name
        r_name.font.size = Pt(18.5)
        r_name.font.color.rgb = ink_rgb

        if headline:
            p_head = doc.add_paragraph()
            p_head.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_head.paragraph_format.space_before = Pt(0)
            p_head.paragraph_format.space_after = Pt(2)
            r_head = p_head.add_run(headline)
            r_head.italic = True
            r_head.font.name = font_name
            r_head.font.size = Pt(10.5)
            r_head.font.color.rgb = sub_rgb

        if contact_line:
            p_contact = doc.add_paragraph()
            p_contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_contact.paragraph_format.space_before = Pt(0)
            p_contact.paragraph_format.space_after = Pt(6)
            r_c = p_contact.add_run(contact_line)
            r_c.font.name = font_name
            r_c.font.size = Pt(9)
            r_c.font.color.rgb = sub_rgb
            _set_paragraph_borders(p_contact, bottom_color="1C1612", bottom_val="double", bottom_sz="6")

    else:
        # Modern Minimal (ATS-Safe Single-Column Word)
        p_name = doc.add_paragraph()
        p_name.paragraph_format.space_before = Pt(0)
        p_name.paragraph_format.space_after = Pt(2)
        r_name = p_name.add_run(full_name)
        r_name.bold = True
        r_name.font.name = font_name
        r_name.font.size = Pt(19)
        r_name.font.color.rgb = ink_rgb

        if headline:
            p_head = doc.add_paragraph()
            p_head.paragraph_format.space_before = Pt(0)
            p_head.paragraph_format.space_after = Pt(2)
            r_head = p_head.add_run(headline)
            r_head.font.name = font_name
            r_head.font.size = Pt(10.5)
            r_head.font.color.rgb = brand_rgb

        if contact_line:
            p_contact = doc.add_paragraph()
            p_contact.paragraph_format.space_before = Pt(0)
            p_contact.paragraph_format.space_after = Pt(6)
            r_c = p_contact.add_run(contact_line)
            r_c.font.name = font_name
            r_c.font.size = Pt(9)
            r_c.font.color.rgb = sub_rgb
            _set_paragraph_borders(p_contact, bottom_color=brand_hex, bottom_sz="10")

    # ---- ORDERED SECTIONS ----
    for sec_key in _get_ordered_sections(resume_data):
        if sec_key == "summary":
            summary = _clean_text(resume_data.get("summary"))
            if not summary:
                continue
            add_section_heading(_section_label("summary", resolved_key))
            p = doc.add_paragraph(summary)
            p.paragraph_format.space_after = Pt(4)

        elif sec_key == "experience":
            entries = [e for e in (resume_data.get("experience") or []) if _clean_text(e.get("role")) or _clean_text(e.get("company"))]
            if not entries:
                continue
            add_section_heading(_section_label("experience", resolved_key))
            for exp in entries:
                role = _clean_text(exp.get("role"))
                company = _clean_text(exp.get("company"))
                loc = _clean_text(exp.get("location"))
                dates = _clean_text(exp.get("dates"))
                title_line = f"{role} — {company}" if role and company else (role or company)
                add_lr_row(title_line, dates, bold_left=True, right_mono=is_tech)
                if loc:
                    p_loc = doc.add_paragraph()
                    p_loc.paragraph_format.space_before = Pt(0)
                    p_loc.paragraph_format.space_after = Pt(2)
                    rl = p_loc.add_run(loc)
                    rl.italic = True
                    rl.font.name = font_name
                    rl.font.size = Pt(9)
                    rl.font.color.rgb = sub_rgb
                for b in exp.get("bullets") or []:
                    cb = _clean_text(b)
                    if cb:
                        add_bullet(cb)

        elif sec_key == "education":
            entries = [e for e in (resume_data.get("education") or []) if _clean_text(e.get("degree")) or _clean_text(e.get("institution"))]
            if not entries:
                continue
            add_section_heading(_section_label("education", resolved_key))
            hl_hex = _rgb_hex(spec["highlight_bg_rgb"]) if is_grad else None
            for edu in entries:
                degree = _clean_text(edu.get("degree"))
                inst = _clean_text(edu.get("institution"))
                dates = _clean_text(edu.get("dates"))
                details = _clean_text(edu.get("details"))
                heading = f"{degree} — {inst}" if degree and inst else (degree or inst)
                add_lr_row(
                    heading,
                    dates,
                    bold_left=True,
                    right_mono=is_tech,
                    shade_hex=hl_hex,
                    left_accent_hex=brand_hex if is_grad else None,
                )
                if details:
                    p_d = doc.add_paragraph(details)
                    p_d.paragraph_format.space_before = Pt(0)
                    p_d.paragraph_format.space_after = Pt(3)
                    if is_grad and hl_hex:
                        _set_paragraph_shading(p_d, hl_hex)
                        _set_paragraph_borders(p_d, left_color=brand_hex, left_sz="20")

        elif sec_key == "skills":
            skills = [_clean_text(s) for s in (resume_data.get("skills") or []) if _clean_text(s)]
            if not skills:
                continue
            add_section_heading(_section_label("skills", resolved_key))
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            run = p.add_run("  |  ".join(skills) if is_tech else ", ".join(skills))
            run.font.name = mono_font if is_tech else font_name
            run.font.size = Pt(9.2 if is_tech else 9.8)
            if is_tech:
                run.font.color.rgb = brand_rgb

        elif sec_key == "projects":
            entries = [p for p in (resume_data.get("projects") or []) if _clean_text(p.get("name")) or _clean_text(p.get("description"))]
            if not entries:
                continue
            add_section_heading(_section_label("projects", resolved_key))
            for proj in entries:
                name = _clean_text(proj.get("name"))
                tech = _clean_text(proj.get("tech"))
                link = _clean_text(proj.get("link"))
                desc = _clean_text(proj.get("description"))
                left = f"{name}  [{tech}]" if (is_tech and name and tech) else (f"{name} ({tech})" if name and tech else (name or tech))
                add_lr_row(
                    left,
                    link,
                    bold_left=True,
                    right_mono=is_tech,
                    shade_hex="F8FAFC" if is_tech else None,
                )
                if desc:
                    add_bullet(desc)

        elif sec_key == "certifications":
            entries = [c for c in (resume_data.get("certifications") or []) if _clean_text(c.get("name"))]
            if not entries:
                continue
            add_section_heading(_section_label("certifications", resolved_key))
            for cert in entries:
                cname = _clean_text(cert.get("name"))
                issuer = _clean_text(cert.get("issuer"))
                date = _clean_text(cert.get("date"))
                left = f"{cname} — {issuer}" if issuer else cname
                add_lr_row(left, date, bold_left=False, right_mono=is_tech)

        elif sec_key == "achievements":
            items = [_clean_text(a) for a in (resume_data.get("achievements") or []) if _clean_text(a)]
            if not items:
                continue
            add_section_heading(_section_label("achievements", resolved_key))
            for ach in items:
                add_bullet(ach)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
