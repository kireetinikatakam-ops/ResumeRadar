/**
 * ResumeRadar Local Demo Persistence Service
 *
 * Used EXCLUSIVELY when Supabase is not configured AND the user explicitly
 * enters Demo Mode. Real authenticated Supabase accounts NEVER read from or
 * fall back to this local storage layer.
 */

import { INITIAL_ANALYSES, INITIAL_RESUMES } from '../data/sampleResumes.js';

export const STORAGE_KEYS = {
  resumes: 'resumeradar-resumes-v1',
  analyses: 'resumeradar-analyses-v1',
  profile: 'resumeradar-profile-v1',
  completedRecs: 'resumeradar-completed-recs-v1',
  savedTemplates: 'resumeradar-saved-templates-v1',
  legacyEditorDrafts: 'resumeradar-editor-drafts-v1',
};

export const EMPTY_PROFILE = {
  fullName: '',
  email: '',
  headline: '',
  location: '',
  targetRole: '',
  targetIndustry: '',
  experienceLevel: '',
  preferences: {
    showRubricWeights: true,
    strictHeadingCheck: true,
    includeSampleBanner: false,
    emailSummaries: false,
  },
};

export const DEMO_PROFILE = {
  fullName: 'Elena Vance (Demo)',
  email: 'demo@resumeradar.local',
  headline: 'Senior Frontend Engineer & Design Systems Architect',
  location: 'San Francisco, CA (Hybrid / Remote)',
  targetRole: 'Senior Frontend Engineer',
  targetIndustry: 'SaaS & Financial Technology',
  experienceLevel: 'Senior (5–8 years)',
  preferences: {
    showRubricWeights: true,
    strictHeadingCheck: true,
    includeSampleBanner: true,
    emailSummaries: false,
  },
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export const resumeRepository = {
  // Never auto-seed sample data on empty storage — demo data is seeded ONLY
  // when the user explicitly opts into Demo Mode via resetDemoData().
  loadResumes: () => readStorage(STORAGE_KEYS.resumes, []),
  saveResumes: (items) => writeStorage(STORAGE_KEYS.resumes, items),

  loadAnalyses: () => readStorage(STORAGE_KEYS.analyses, []),
  saveAnalyses: (items) => writeStorage(STORAGE_KEYS.analyses, items),

  loadProfile: () => readStorage(STORAGE_KEYS.profile, EMPTY_PROFILE),
  saveProfile: (profile) => writeStorage(STORAGE_KEYS.profile, profile),

  loadCompletedRecs: () => readStorage(STORAGE_KEYS.completedRecs, []),
  saveCompletedRecs: (ids) => writeStorage(STORAGE_KEYS.completedRecs, ids),

  loadSavedTemplates: () => readStorage(STORAGE_KEYS.savedTemplates, []),
  saveSavedTemplates: (ids) => writeStorage(STORAGE_KEYS.savedTemplates, ids),

  hasLocalWorkspaceData: () => {
    try {
      return Boolean(
        localStorage.getItem(STORAGE_KEYS.resumes) ||
          localStorage.getItem(STORAGE_KEYS.analyses) ||
          localStorage.getItem(STORAGE_KEYS.profile)
      );
    } catch {
      return false;
    }
  },

  clearLocalWorkspace: () => {
    try {
      Object.values(STORAGE_KEYS).forEach((key) => {
        localStorage.removeItem(key);
      });
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  },

  resetDemoData: () => {
    writeStorage(STORAGE_KEYS.resumes, INITIAL_RESUMES);
    writeStorage(STORAGE_KEYS.analyses, INITIAL_ANALYSES);
    writeStorage(STORAGE_KEYS.profile, DEMO_PROFILE);
    writeStorage(STORAGE_KEYS.completedRecs, []);
    writeStorage(STORAGE_KEYS.savedTemplates, ['tpl-modern-technical']);
  },
};
