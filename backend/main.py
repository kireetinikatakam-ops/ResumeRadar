"""
ResumeRadar FastAPI Backend Service
Real PDF (PyMuPDF) & DOCX (python-docx) Resume Analysis + Document Export Engine.
Hardened for production hosting (Render / Railway / Docker):
  - Bounded upload reading (prevents OOM DoS)
  - Guaranteed SpooledTemporaryFile cleanup via finally: await file.close()
  - Privacy-safe error handling & logging (never logs resume content or PII)
  - Configurable CORS origins without unsafe wildcards
"""

from __future__ import annotations

import logging
import os
from typing import Any, Literal

import docx
import pymupdf
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

from engine.analyzer import analyze_resume_bytes
from engine.exporter import (
    TEMPLATE_SPECS,
    export_resume_docx,
    export_resume_pdf,
    sanitize_filename,
)
from engine.extractor import MAX_FILE_SIZE_BYTES, ExtractionError
from engine.matcher import match_job_description

logger = logging.getLogger("resumeradar.api")

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT == "production"

MAX_ANALYZE_REQUEST_BYTES = 12 * 1024 * 1024  # 10 MB file + multipart/JD overhead
MAX_JSON_REQUEST_BYTES = 1 * 1024 * 1024      # 1 MB max for JSON endpoints

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]


def _get_allowed_origins() -> list[str]:
    env_origins = os.getenv("ALLOWED_ORIGINS", "").strip()
    if not env_origins:
        return DEFAULT_CORS_ORIGINS
    parsed = [
        o.strip().rstrip("/")
        for o in env_origins.split(",")
        if o.strip() and o.strip() != "*"
    ]
    return parsed or DEFAULT_CORS_ORIGINS


app = FastAPI(
    title="ResumeRadar Analysis & Export Engine",
    version="2.2.0",
    docs_url=None if IS_PRODUCTION else "/docs",
    redoc_url=None if IS_PRODUCTION else "/redoc",
    openapi_url=None if IS_PRODUCTION else "/openapi.json",
    description=(
        "Transparent rule-based PDF/DOCX resume extraction, 11-section detection, "
        "quality diagnostics, 6-category skill extraction, evidence-backed JD matching, "
        "and ATS-friendly PDF/DOCX resume export."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
    expose_headers=["Content-Disposition"],
)


@app.middleware("http")
async def security_and_size_guard(request: Request, call_next):
    # Early Content-Length check to reject oversized payloads before buffering
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit():
        size = int(content_length)
        limit = (
            MAX_ANALYZE_REQUEST_BYTES
            if request.url.path.endswith("/analyze")
            else MAX_JSON_REQUEST_BYTES
        )
        if size > limit:
            return JSONResponse(
                status_code=413,
                content={
                    "error": True,
                    "code": "PAYLOAD_TOO_LARGE",
                    "message": "Request payload exceeds the maximum allowed size.",
                    "suggestion": "Upload a PDF or DOCX resume under 10 MB.",
                },
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


class RematchRequest(BaseModel):
    extractedText: str = Field(default="", max_length=150_000)
    sections: list[dict[str, Any]] = Field(default_factory=list)
    skillsCategories: dict[str, list[str]] = Field(default_factory=dict)
    jobDescription: str = Field(default="", max_length=60_000)
    jobTitle: str = Field(default="", max_length=200)


class ContactInfoModel(BaseModel):
    fullName: str = Field(default="", max_length=140)
    headline: str = Field(default="", max_length=200)
    email: str = Field(default="", max_length=160)
    phone: str = Field(default="", max_length=60)
    location: str = Field(default="", max_length=140)
    linkedin: str = Field(default="", max_length=220)
    github: str = Field(default="", max_length=220)
    portfolio: str = Field(default="", max_length=220)


class ExperienceEntryModel(BaseModel):
    id: str = ""
    role: str = Field(default="", max_length=160)
    company: str = Field(default="", max_length=160)
    location: str = Field(default="", max_length=120)
    dates: str = Field(default="", max_length=100)
    bullets: list[str] = Field(default_factory=list, max_length=30)


class EducationEntryModel(BaseModel):
    id: str = ""
    degree: str = Field(default="", max_length=200)
    institution: str = Field(default="", max_length=200)
    dates: str = Field(default="", max_length=100)
    details: str = Field(default="", max_length=300)


class ProjectEntryModel(BaseModel):
    id: str = ""
    name: str = Field(default="", max_length=160)
    tech: str = Field(default="", max_length=200)
    link: str = Field(default="", max_length=220)
    description: str = Field(default="", max_length=1200)


class CertificationEntryModel(BaseModel):
    id: str = ""
    name: str = Field(default="", max_length=200)
    issuer: str = Field(default="", max_length=160)
    date: str = Field(default="", max_length=80)


class ResumeDocumentModel(BaseModel):
    contact: ContactInfoModel = Field(default_factory=ContactInfoModel)
    summary: str = Field(default="", max_length=3000)
    experience: list[ExperienceEntryModel] = Field(default_factory=list, max_length=25)
    education: list[EducationEntryModel] = Field(default_factory=list, max_length=15)
    skills: list[str] = Field(default_factory=list, max_length=120)
    projects: list[ProjectEntryModel] = Field(default_factory=list, max_length=20)
    certifications: list[CertificationEntryModel] = Field(default_factory=list, max_length=25)
    achievements: list[str] = Field(default_factory=list, max_length=30)
    sectionOrder: list[str] = Field(default_factory=list, max_length=15)


class ExportResumeRequest(BaseModel):
    fileName: str = Field(default="ResumeRadar_Resume", max_length=120)
    templateKey: Literal[
        "classic-professional",
        "student-fresher",
        "technical-resume",
        "experienced-professional",
        "modern-minimal",
        "tech-professional",
        "graduate-starter",
    ] = "classic-professional"
    atsSafe: bool = False
    resume: ResumeDocumentModel


@app.get("/api/v1/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "ResumeRadar Analysis & Export Engine",
        "version": "2.2.0",
        "environment": ENVIRONMENT,
        "extractors": {
            "pdf": f"PyMuPDF {pymupdf.version[0]}",
            "docx": f"python-docx {docx.__version__}",
        },
        "exportTemplates": list(TEMPLATE_SPECS.keys()),
    }


@app.post("/api/v1/analyze")
async def analyze_endpoint(
    file: UploadFile = File(...),
    job_description: str = Form(default=""),
    job_title: str = Form(default=""),
):
    """
    Parse and analyze an uploaded PDF or DOCX in memory.
    Explicitly closes the UploadFile handle in finally to ensure any Starlette
    SpooledTemporaryFile buffer is deleted immediately after processing.
    """
    try:
        # Bounded read: never buffer more than MAX_FILE_SIZE_BYTES + 1 into RAM
        file_bytes = await file.read(MAX_FILE_SIZE_BYTES + 1)
        if len(file_bytes) > MAX_FILE_SIZE_BYTES:
            return JSONResponse(
                status_code=413,
                content={
                    "error": True,
                    "code": "FILE_TOO_LARGE",
                    "message": "Uploaded file exceeds the 10 MB maximum size limit.",
                    "suggestion": "Compress embedded graphics or export a clean text-based PDF/DOCX under 10 MB.",
                },
            )

        report = analyze_resume_bytes(
            file_name=file.filename or "uploaded_resume",
            file_bytes=file_bytes,
            job_description=job_description[:60_000],
            job_title=job_title[:200],
        )
        return JSONResponse(status_code=200, content=report, headers={"Cache-Control": "no-store"})
    except ExtractionError as exc:
        logger.info("Document extraction rejected with code=%s", exc.code)
        return JSONResponse(
            status_code=exc.http_status,
            content={
                "error": True,
                "code": exc.code,
                "message": exc.message,
                "suggestion": exc.suggestion,
                "details": {},
            },
        )
    except Exception:
        # Never log resume text or sensitive payload contents
        logger.warning("Unexpected error during resume analysis")
        return JSONResponse(
            status_code=500,
            content={
                "error": True,
                "code": "ANALYSIS_FAILED",
                "message": "An unexpected error occurred while analyzing this document.",
                "suggestion": "Verify the file opens cleanly in a PDF or Word viewer and try again.",
                "details": {},
            },
        )
    finally:
        # Guarantees immediate cleanup of Starlette SpooledTemporaryFile (>1 MB uploads)
        await file.close()


@app.post("/api/v1/match-jd")
def rematch_jd_endpoint(payload: RematchRequest) -> dict[str, Any]:
    """Recompute JD matching cleanly after a user corrects extracted skills."""
    lines = [ln.strip() for ln in payload.extractedText.splitlines() if ln.strip()]
    return match_job_description(
        resume_text=payload.extractedText,
        resume_lines=lines,
        sections_list=payload.sections,
        resume_skills_by_cat=payload.skillsCategories,
        job_description=payload.jobDescription,
        job_title=payload.jobTitle,
    )


@app.post("/api/v1/export/pdf")
def export_pdf_endpoint(payload: ExportResumeRequest) -> Response:
    """Generate and stream a real selectable-text ATS-friendly PDF resume."""
    try:
        pdf_bytes = export_resume_pdf(
            payload.resume.model_dump(),
            template_key=payload.templateKey,
            ats_safe=payload.atsSafe,
        )
        safe_name = sanitize_filename(payload.fileName, "pdf")
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{safe_name}"',
                "Cache-Control": "no-store",
            },
        )
    except Exception:
        logger.warning("Unexpected error during PDF export")
        return JSONResponse(
            status_code=500,
            content={
                "error": True,
                "code": "EXPORT_PDF_FAILED",
                "message": "Unable to generate PDF export.",
                "suggestion": "Verify your resume fields contain standard text and retry.",
            },
        )


@app.post("/api/v1/export/docx")
def export_docx_endpoint(payload: ExportResumeRequest) -> Response:
    """Generate and stream a real ATS-friendly Word (.docx) resume."""
    try:
        docx_bytes = export_resume_docx(
            payload.resume.model_dump(),
            template_key=payload.templateKey,
            ats_safe=payload.atsSafe,
        )
        safe_name = sanitize_filename(payload.fileName, "docx")
        return Response(
            content=docx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f'attachment; filename="{safe_name}"',
                "Cache-Control": "no-store",
            },
        )
    except Exception:
        logger.warning("Unexpected error during DOCX export")
        return JSONResponse(
            status_code=500,
            content={
                "error": True,
                "code": "EXPORT_DOCX_FAILED",
                "message": "Unable to generate DOCX export.",
                "suggestion": "Verify your resume fields contain standard text and retry.",
            },
        )
