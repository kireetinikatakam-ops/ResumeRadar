/**
 * ResumeRadar Real Analysis Client Service
 *
 * Sends uploaded PDF/DOCX documents to the Python FastAPI Analysis Engine
 * (PyMuPDF + python-docx). Never silently falls back to sample data on error.
 */

import { SERVICE_CONFIG } from './config';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '',
];

export const SKILL_CATEGORIES = [
  'Programming Languages',
  'Frameworks and Libraries',
  'Databases',
  'Developer Tools',
  'Cloud and Platforms',
  'Soft Skills',
];

export class AnalysisError extends Error {
  constructor({ code, message, suggestion, details = {} }) {
    super(message);
    this.name = 'AnalysisError';
    this.code = code || 'ANALYSIS_FAILED';
    this.suggestion =
      suggestion ||
      'Verify your document opens cleanly in a PDF or Word viewer and try again.';
    this.details = details;
  }
}

export function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a PDF or DOCX resume file.' };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasValidExt) {
    return {
      valid: false,
      error: 'Unsupported file type. Please upload a .PDF or .DOCX document.',
    };
  }

  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Unexpected MIME type (${file.type}). Please upload a standard PDF or Word DOCX file.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'This file appears to be empty (0 bytes). Please select a valid resume.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 10 MB limit. Consider exporting a clean, text-based PDF or DOCX.',
    };
  }

  return { valid: true, error: null };
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Send PDF or DOCX resume to the Python FastAPI backend for real extraction and analysis.
 * Throws a structured AnalysisError on extraction failures or backend unavailability —
 * NEVER silently substitutes sample data.
 */
export async function analyzeResumeDocument({ file, jobDescription = '', jobTitle = '' }) {
  const validation = validateResumeFile(file);
  if (!validation.valid) {
    throw new AnalysisError({
      code: 'VALIDATION_ERROR',
      message: validation.error,
      suggestion: 'Select a valid, non-empty .PDF or .DOCX file under 10 MB.',
    });
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('job_description', jobDescription || '');
  formData.append('job_title', jobTitle || '');

  let response;
  try {
    response = await fetch(`${SERVICE_CONFIG.parserApiUrl}/api/v1/analyze`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new AnalysisError({
      code: 'BACKEND_UNAVAILABLE',
      message: 'Could not reach the ResumeRadar Python Analysis Engine.',
      suggestion:
        'Start the FastAPI backend server on port 8000 (uvicorn main:app --port 8000 inside backend/) and try again. Sample data is never substituted when the engine is offline.',
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new AnalysisError({
      code: 'INVALID_RESPONSE',
      message: `Unexpected response from analysis service (HTTP ${response.status}).`,
      suggestion: 'Check that the Python FastAPI backend is running cleanly and retry.',
    });
  }

  if (!response.ok || payload?.error) {
    throw new AnalysisError({
      code: payload?.code || `HTTP_${response.status}`,
      message: payload?.message || `Analysis failed with status ${response.status}.`,
      suggestion:
        payload?.suggestion ||
        'Confirm your file is unencrypted, non-corrupted, and contains selectable text.',
      details: payload?.details || {},
    });
  }

  return payload;
}

/**
 * Recompute Job Description matching after a user adds or removes extracted skills.
 */
export async function rematchJobDescription({
  extractedText = '',
  sections = [],
  skillsCategories = {},
  jobDescription = '',
  jobTitle = '',
}) {
  const response = await fetch(`${SERVICE_CONFIG.parserApiUrl}/api/v1/match-jd`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      extractedText,
      sections,
      skillsCategories,
      jobDescription,
      jobTitle,
    }),
  });

  if (!response.ok) {
    throw new Error(`Re-match failed with status ${response.status}`);
  }
  return response.json();
}
