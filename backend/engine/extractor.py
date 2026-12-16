"""
Real PDF (PyMuPDF / fitz) and DOCX (python-docx) text & layout extractor.

Handles validation, paragraph preservation, layout/font inspection, and
explicit failure reporting for empty, corrupted, password-protected, and
scanned/image-only PDFs needing OCR. Never substitutes sample data.
"""

from __future__ import annotations

import io
import re
import zipfile
from dataclasses import dataclass, field
from typing import Any

import pymupdf
from docx import Document
from docx.oxml.ns import qn

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = (".pdf", ".docx")


class ExtractionError(Exception):
    """Structured extraction failure returned cleanly to the frontend."""

    def __init__(
        self,
        code: str,
        message: str,
        suggestion: str,
        http_status: int = 422,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.suggestion = suggestion
        self.http_status = http_status
        self.details = details or {}


@dataclass
class ExtractedDocument:
    file_name: str
    file_type: str  # "PDF" | "DOCX"
    file_size_bytes: int
    raw_text: str
    lines: list[str]
    paragraphs: list[str]
    page_count: int
    word_count: int
    char_count: int
    needs_ocr: bool = False
    ocr_reason: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


def validate_upload(file_name: str, file_bytes: bytes) -> str:
    """Validate filename extension, non-empty size, max size, and magic bytes."""
    if not file_name:
        raise ExtractionError(
            code="UNSUPPORTED_FILE",
            message="Missing file name.",
            suggestion="Please upload a valid .PDF or .DOCX resume document.",
            http_status=400,
        )

    lower = file_name.lower()
    if not lower.endswith(ALLOWED_EXTENSIONS):
        raise ExtractionError(
            code="UNSUPPORTED_FILE",
            message=f"Unsupported file format for '{file_name}'.",
            suggestion="Upload a standard .PDF or Word .DOCX file.",
            http_status=400,
        )

    size = len(file_bytes)
    if size == 0:
        raise ExtractionError(
            code="EMPTY_FILE",
            message="The uploaded file is empty (0 bytes).",
            suggestion="Re-export your resume and confirm the file is non-empty before uploading.",
            http_status=422,
        )

    if size > MAX_FILE_SIZE_BYTES:
        raise ExtractionError(
            code="FILE_TOO_LARGE",
            message=f"File size ({size / (1024 * 1024):.2f} MB) exceeds the 10 MB limit.",
            suggestion="Compress embedded graphics or export a clean text-based PDF/DOCX under 10 MB.",
            http_status=413,
        )

    if lower.endswith(".pdf"):
        # Allow minor leading whitespace before %PDF-
        header_window = file_bytes[:1024]
        if b"%PDF-" not in header_window:
            raise ExtractionError(
                code="CORRUPTED_FILE",
                message="This file has a .pdf extension but does not contain a valid PDF header.",
                suggestion="Confirm the file was not renamed from another format and re-export it as a PDF.",
                http_status=422,
            )
        return "PDF"

    # DOCX is an OpenXML ZIP container (PK\x03\x04)
    if not file_bytes.startswith(b"PK"):
        raise ExtractionError(
            code="CORRUPTED_FILE",
            message="This file has a .docx extension but is not a valid OpenXML Word archive.",
            suggestion="Open the document in Microsoft Word or Google Docs and save/download it as a .docx file.",
            http_status=422,
        )
    return "DOCX"


def _normalize_line(text: str) -> str:
    text = text.replace("\xa0", " ").replace("\u200b", "").replace("\ufeff", "")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def _detect_pdf_columns(page_blocks: list[dict[str, Any]], page_width: float) -> int:
    """
    Estimate whether a PDF page uses a multi-column layout by checking
    substantial text blocks whose horizontal spans sit cleanly side-by-side
    in overlapping vertical bands.
    """
    if page_width <= 0:
        return 1

    substantial = []
    for blk in page_blocks:
        if blk.get("type") != 0:
            continue
        x0, y0, x1, y1 = blk["bbox"]
        block_text = " ".join(
            "".join(span.get("text", "") for span in line.get("spans", []))
            for line in blk.get("lines", [])
        ).strip()
        # Ignore tiny header/footer/page-number fragments
        if len(block_text) < 25:
            continue
        width_ratio = (x1 - x0) / page_width
        # A column block occupies less than ~56% of the page width
        if width_ratio < 0.56:
            substantial.append((x0, y0, x1, y1))

    side_by_side_pairs = 0
    for i in range(len(substantial)):
        ax0, ay0, ax1, ay1 = substantial[i]
        for j in range(i + 1, len(substantial)):
            bx0, by0, bx1, by1 = substantial[j]
            # Vertical overlap check
            v_overlap = min(ay1, by1) - max(ay0, by0)
            min_h = max(1.0, min(ay1 - ay0, by1 - by0))
            if v_overlap / min_h > 0.35:
                # Non-overlapping horizontal spans separated by a gutter
                if ax1 + 14 < bx0 or bx1 + 14 < ax0:
                    side_by_side_pairs += 1

    if side_by_side_pairs >= 4:
        return 3 if side_by_side_pairs >= 10 else 2
    if side_by_side_pairs >= 2:
        return 2
    return 1


def extract_pdf(file_name: str, file_bytes: bytes) -> ExtractedDocument:
    """Extract text, paragraphs, and structural/font telemetry from a PDF using PyMuPDF."""
    try:
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise ExtractionError(
            code="CORRUPTED_FILE",
            message="PyMuPDF could not open this PDF file; it appears corrupted or malformed.",
            suggestion="Try re-exporting the resume from your original editor (Word, Google Docs, LaTeX, or Figma).",
            http_status=422,
            details={"parser_error": str(exc)},
        ) from exc

    try:
        if doc.needs_pass:
            raise ExtractionError(
                code="PASSWORD_PROTECTED",
                message="This PDF is password-protected or encrypted.",
                suggestion="Remove the password protection or print/export an unprotected copy before uploading.",
                http_status=422,
            )

        page_count = doc.page_count
        if page_count == 0:
            raise ExtractionError(
                code="EMPTY_FILE",
                message="This PDF contains 0 pages.",
                suggestion="Upload a valid resume document with at least one page of content.",
                http_status=422,
            )

        all_lines: list[str] = []
        paragraphs: list[str] = []
        font_names: set[str] = set()
        font_sizes: list[float] = []
        total_images = 0
        total_drawings = 0
        max_columns = 1
        links_count = 0
        header_region_lines: list[str] = []
        footer_region_lines: list[str] = []
        blank_line_runs = 0
        unreadable_char_count = 0
        non_standard_symbol_count = 0

        for page_index in range(page_count):
            page = doc.load_page(page_index)
            page_rect = page.rect
            page_width = float(page_rect.width or 612.0)
            page_height = float(page_rect.height or 792.0)

            total_images += len(page.get_images(full=False))
            try:
                total_drawings += len(page.get_drawings())
            except Exception:
                pass
            try:
                links_count += len(page.get_links())
            except Exception:
                pass

            text_dict = page.get_text("dict", sort=True)
            blocks = text_dict.get("blocks", [])
            cols = _detect_pdf_columns(blocks, page_width)
            if cols > max_columns:
                max_columns = cols

            prev_y1 = None
            for blk in blocks:
                if blk.get("type") != 0:
                    continue
                bx0, by0, bx1, by1 = blk.get("bbox", (0, 0, 0, 0))
                if prev_y1 is not None and (by0 - prev_y1) > 48:
                    blank_line_runs += 1
                prev_y1 = by1

                para_parts: list[str] = []
                for line in blk.get("lines", []):
                    spans = line.get("spans", [])
                    raw_line = "".join(span.get("text", "") for span in spans)
                    for span in spans:
                        fname = (span.get("font") or "").strip()
                        if fname:
                            # Normalize subset prefixes like ABCDEF+Calibri-Bold -> Calibri
                            cleaned_font = re.sub(r"^[A-Z]{6}\+", "", fname)
                            cleaned_font = re.split(r"[-,_]", cleaned_font)[0]
                            if cleaned_font:
                                font_names.add(cleaned_font)
                        fsize = span.get("size")
                        if isinstance(fsize, (int, float)) and fsize > 0 and span.get("text", "").strip():
                            font_sizes.append(round(float(fsize), 1))

                    # Count replacement/private-use/garbled characters
                    unreadable_char_count += raw_line.count("\ufffd")
                    non_standard_symbol_count += sum(
                        1 for ch in raw_line if 0xE000 <= ord(ch) <= 0xF8FF
                    )

                    norm = _normalize_line(raw_line)
                    if norm:
                        all_lines.append(norm)
                        para_parts.append(norm)
                        if by0 < page_height * 0.08:
                            header_region_lines.append(norm)
                        elif by1 > page_height * 0.92:
                            footer_region_lines.append(norm)

                if para_parts:
                    paragraphs.append(" ".join(para_parts))

        raw_text = "\n".join(all_lines).strip()
        char_count = len(raw_text)
        word_count = len(raw_text.split()) if raw_text else 0

        # Detect scanned / image-only PDFs that require OCR
        avg_chars_per_page = char_count / max(1, page_count)
        needs_ocr = (char_count < 60 or avg_chars_per_page < 25) and (
            total_images > 0 or total_drawings > 10
        )

        if char_count == 0 and not needs_ocr:
            raise ExtractionError(
                code="EMPTY_FILE",
                message="No readable text or images were found inside this PDF.",
                suggestion="Confirm the document is not blank and re-export a text-selectable PDF.",
                http_status=422,
            )

        min_font = min(font_sizes) if font_sizes else None
        max_font = max(font_sizes) if font_sizes else None
        # Compute modal body font size
        body_font = None
        if font_sizes:
            counts: dict[float, int] = {}
            for s in font_sizes:
                counts[s] = counts.get(s, 0) + 1
            body_font = max(counts.items(), key=lambda kv: kv[1])[0]

        ocr_reason = None
        if needs_ocr:
            ocr_reason = (
                f"Only {char_count} selectable characters were extracted across {page_count} page(s), "
                f"while {total_images} embedded image(s) were detected. This PDF appears to be a scanned "
                "or flattened image document that requires OCR (Optical Character Recognition) before "
                "automated text parsers or ATS platforms can read it."
            )

        return ExtractedDocument(
            file_name=file_name,
            file_type="PDF",
            file_size_bytes=len(file_bytes),
            raw_text=raw_text,
            lines=all_lines,
            paragraphs=paragraphs,
            page_count=page_count,
            word_count=word_count,
            char_count=char_count,
            needs_ocr=needs_ocr,
            ocr_reason=ocr_reason,
            metadata={
                "extractor": "PyMuPDF (fitz)",
                "estimated_columns": max_columns,
                "font_families": sorted(font_names),
                "font_count": len(font_names),
                "min_font_size": min_font,
                "max_font_size": max_font,
                "body_font_size": body_font,
                "embedded_images": total_images,
                "vector_drawings": total_drawings,
                "hyperlinks_count": links_count,
                "table_count": 0,
                "textbox_count": 0,
                "header_footer_text": " ".join(header_region_lines + footer_region_lines).strip(),
                "header_only_contact": False,
                "blank_line_runs": blank_line_runs,
                "unreadable_char_count": unreadable_char_count,
                "private_use_symbol_count": non_standard_symbol_count,
            },
        )
    finally:
        doc.close()


def extract_docx(file_name: str, file_bytes: bytes) -> ExtractedDocument:
    """Extract text, tables, headers/footers, and structure from a DOCX via python-docx."""
    try:
        doc = Document(io.BytesIO(file_bytes))
    except (zipfile.BadZipFile, Exception) as exc:
        raise ExtractionError(
            code="CORRUPTED_FILE",
            message="Could not parse this Word (.docx) document; the archive or XML structure may be damaged.",
            suggestion="Re-save the file as a fresh .docx document in Microsoft Word, Google Docs, or LibreOffice.",
            http_status=422,
            details={"parser_error": str(exc)},
        ) from exc

    body = doc.element.body
    lines: list[str] = []
    paragraphs: list[str] = []
    font_names: set[str] = set()
    font_sizes: list[float] = []
    heading_styles_used: set[str] = set()
    blank_line_runs = 0
    consecutive_blanks = 0
    unreadable_char_count = 0
    private_use_symbol_count = 0

    table_count = len(doc.tables)
    multi_col_tables = 0
    for tbl in doc.tables:
        if tbl.rows and len(tbl.rows[0].cells) >= 2:
            multi_col_tables += 1

    # Count Word text boxes (w:txbxContent)
    textbox_elements = body.findall(f".//{qn('w:txbxContent')}") if body is not None else []
    textbox_count = len(textbox_elements)

    # Extract header & footer text separately to check for contact-in-header traps
    header_footer_parts: list[str] = []
    for section in doc.sections:
        for container in (section.header, section.footer):
            if container:
                for p in container.paragraphs:
                    norm = _normalize_line(p.text)
                    if norm:
                        header_footer_parts.append(norm)

    # Preserve exact document reading order across paragraphs and tables
    para_map = {p._element: p for p in doc.paragraphs}
    table_map = {t._element: t for t in doc.tables}

    if body is not None:
        for child in body:
            if child in para_map:
                p = para_map[child]
                style_name = p.style.name if p.style and p.style.name else ""
                if "heading" in style_name.lower():
                    heading_styles_used.add(style_name)

                for run in p.runs:
                    if run.font and run.font.name:
                        font_names.add(run.font.name)
                    if run.font and run.font.size and run.text.strip():
                        try:
                            font_sizes.append(round(float(run.font.size.pt), 1))
                        except Exception:
                            pass

                raw_p = p.text or ""
                unreadable_char_count += raw_p.count("\ufffd")
                private_use_symbol_count += sum(
                    1 for ch in raw_p if 0xE000 <= ord(ch) <= 0xF8FF
                )

                norm = _normalize_line(raw_p)
                if not norm:
                    consecutive_blanks += 1
                    if consecutive_blanks == 2:
                        blank_line_runs += 1
                else:
                    consecutive_blanks = 0
                    lines.append(norm)
                    paragraphs.append(norm)

            elif child in table_map:
                tbl = table_map[child]
                for row in tbl.rows:
                    row_cells: list[str] = []
                    seen_cells = set()
                    for cell in row.cells:
                        if id(cell._tc) in seen_cells:
                            continue
                        seen_cells.add(id(cell._tc))
                        cell_lines = [
                            _normalize_line(cp.text)
                            for cp in cell.paragraphs
                            if _normalize_line(cp.text)
                        ]
                        if cell_lines:
                            row_cells.extend(cell_lines)
                    for cl in row_cells:
                        lines.append(cl)
                        paragraphs.append(cl)

    # Also capture text inside Word textboxes if any
    for tb in textbox_elements:
        for p_el in tb.findall(f".//{qn('w:p')}"):
            tb_text = "".join(t.text or "" for t in p_el.findall(f".//{qn('w:t')}"))
            norm = _normalize_line(tb_text)
            if norm:
                lines.append(norm)
                paragraphs.append(norm)

    body_text = "\n".join(lines).strip()
    header_footer_text = " ".join(header_footer_parts).strip()

    email_re = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
    header_only_contact = bool(
        header_footer_text
        and email_re.search(header_footer_text)
        and not email_re.search(body_text)
    )

    combined_text = body_text
    if header_only_contact and header_footer_text:
        combined_text = f"{header_footer_text}\n{body_text}".strip()
        lines = header_footer_parts + lines

    char_count = len(combined_text)
    word_count = len(combined_text.split()) if combined_text else 0

    if char_count < 15:
        raise ExtractionError(
            code="EMPTY_FILE",
            message="This DOCX document does not contain enough extractable text to analyze.",
            suggestion="Ensure your resume text is not pasted solely as an image inside the Word document.",
            http_status=422,
        )

    embedded_images = len(doc.inline_shapes)
    estimated_pages = max(1, round(word_count / 450)) if word_count else 1
    estimated_columns = 2 if multi_col_tables > 0 else 1

    min_font = min(font_sizes) if font_sizes else None
    max_font = max(font_sizes) if font_sizes else None
    body_font = None
    if font_sizes:
        counts: dict[float, int] = {}
        for s in font_sizes:
            counts[s] = counts.get(s, 0) + 1
        body_font = max(counts.items(), key=lambda kv: kv[1])[0]

    return ExtractedDocument(
        file_name=file_name,
        file_type="DOCX",
        file_size_bytes=len(file_bytes),
        raw_text=combined_text,
        lines=lines,
        paragraphs=paragraphs,
        page_count=estimated_pages,
        word_count=word_count,
        char_count=char_count,
        needs_ocr=False,
        ocr_reason=None,
        metadata={
            "extractor": "python-docx",
            "estimated_columns": estimated_columns,
            "font_families": sorted(font_names),
            "font_count": len(font_names),
            "min_font_size": min_font,
            "max_font_size": max_font,
            "body_font_size": body_font,
            "embedded_images": embedded_images,
            "vector_drawings": 0,
            "hyperlinks_count": 0,
            "table_count": table_count,
            "multi_column_tables": multi_col_tables,
            "textbox_count": textbox_count,
            "header_footer_text": header_footer_text,
            "header_only_contact": header_only_contact,
            "heading_styles_used": sorted(heading_styles_used),
            "blank_line_runs": blank_line_runs,
            "unreadable_char_count": unreadable_char_count,
            "private_use_symbol_count": private_use_symbol_count,
        },
    )


def extract_resume(file_name: str, file_bytes: bytes) -> ExtractedDocument:
    """Validate and extract a PDF or DOCX resume."""
    file_type = validate_upload(file_name, file_bytes)
    if file_type == "PDF":
        return extract_pdf(file_name, file_bytes)
    return extract_docx(file_name, file_bytes)
