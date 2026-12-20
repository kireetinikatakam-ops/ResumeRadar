/**
 * Real Resume PDF & DOCX Export Client
 * Streams actual generated binary PDF (PyMuPDF) and DOCX (python-docx)
 * files from the FastAPI backend and triggers browser downloads.
 */

import { SERVICE_CONFIG } from './config';
import { EDITOR_TEMPLATES, resolveTemplateKey } from '../data/templates';

export { EDITOR_TEMPLATES };

async function triggerExport(format, { fileName, templateKey, resume, atsSafe = false }) {
  const endpoint = `${SERVICE_CONFIG.parserApiUrl}/api/v1/export/${format}`;
  const resolvedKey = resolveTemplateKey(templateKey);

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: fileName || resume?.contact?.fullName || 'ResumeRadar_Resume',
        templateKey: resolvedKey,
        atsSafe: Boolean(atsSafe),
        resume,
      }),
    });
  } catch {
    throw new Error(
      `Unable to reach the Python Export Engine at ${endpoint}. Start FastAPI on port 8000 to generate real ${format.toUpperCase()} files.`
    );
  }

  if (!response.ok) {
    let msg = `Export failed (HTTP ${response.status}).`;
    try {
      const errJson = await response.json();
      if (errJson?.message) msg = errJson.message;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }

  const blob = await response.blob();
  if (!blob || blob.size === 0) {
    throw new Error(`Received an empty ${format.toUpperCase()} file from the export service.`);
  }

  const suffix = atsSafe && resolvedKey === 'experienced-professional' ? '_ATS_Safe' : '';
  const cleanBase =
    (fileName || resume?.contact?.fullName || 'ResumeRadar_Resume')
      .replace(/[^A-Za-z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'ResumeRadar_Resume';
  const downloadName = `${cleanBase}${suffix}.${format}`;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);

  return { fileName: downloadName, sizeBytes: blob.size };
}

export function exportResumeAsPdf(params) {
  return triggerExport('pdf', params);
}

export function exportResumeAsDocx(params) {
  return triggerExport('docx', params);
}
