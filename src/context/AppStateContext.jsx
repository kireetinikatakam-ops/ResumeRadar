import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_PROFILE,
  EMPTY_PROFILE,
  resumeRepository,
} from '../services/resumeService';
import { databaseService } from '../services/databaseService';
import { INITIAL_ANALYSES, INITIAL_RESUMES } from '../data/sampleResumes';
import { createEmptyResumeDraft } from '../data/defaultResumeDraft';
import { getTemplateByKey, resolveTemplateKey } from '../data/templates';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const AppStateContext = createContext(null);

function buildInitialProfileForUser(user) {
  if (!user) return EMPTY_PROFILE;
  return {
    ...EMPTY_PROFILE,
    fullName: (user.user_metadata?.full_name || '').trim(),
    email: (user.email || '').trim(),
  };
}

export function AppStateProvider({ children }) {
  const { user, isSupabaseConfigured, isDemoMode } = useAuth();
  const { theme, setTheme } = useTheme();
  const useRemoteDb = Boolean(isSupabaseConfigured && user && !user.isLocalPreview);

  // Always start completely empty — never pre-seed sample data for real users
  const [resumes, setResumes] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [completedRecs, setCompletedRecs] = useState([]);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [activeAnalysisId, setActiveAnalysisId] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(() =>
    Boolean(isSupabaseConfigured && user && !user.isLocalPreview)
  );
  const [syncError, setSyncError] = useState(null);

  const hydratedUserRef = useRef(null);
  const userId = user?.id || null;
  const effectiveWorkspaceLoading =
    workspaceLoading || Boolean(useRemoteDb && hydratedUserRef.current !== userId && !syncError);

  // Hydrate strictly per-user workspace from Supabase (or explicit local Demo Mode)
  useEffect(() => {
    // Always wipe in-memory state immediately whenever the active user changes
    hydratedUserRef.current = null;
    setResumes([]);
    setAnalyses([]);
    setCompletedRecs([]);
    setSavedTemplates([]);
    setActiveAnalysisId(null);
    setSyncError(null);

    if (isSupabaseConfigured) {
      // Remove any legacy unscoped browser storage so local demo data can never
      // bleed into authenticated Supabase accounts.
      resumeRepository.clearLocalWorkspace();

      if (!user || !userId) {
        setProfile(EMPTY_PROFILE);
        setWorkspaceLoading(false);
        return;
      }

      setProfile(buildInitialProfileForUser(user));
      let cancelled = false;
      setWorkspaceLoading(true);

      databaseService
        .fetchUserWorkspace(userId, user)
        .then((ws) => {
          if (cancelled) return;
          hydratedUserRef.current = userId;
          setProfile(ws.profile);
          setResumes(ws.resumes);
          setAnalyses(ws.analyses);
          setSavedTemplates(ws.savedTemplates);
          setCompletedRecs(ws.completedRecs);
          setActiveAnalysisId(ws.analyses[0]?.id || null);
          if (ws.preferredTheme === 'light' || ws.preferredTheme === 'dark') {
            setTheme(ws.preferredTheme);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setResumes([]);
            setAnalyses([]);
            setCompletedRecs([]);
            setSavedTemplates([]);
            setActiveAnalysisId(null);
            setSyncError(
              err?.message ||
                'Could not load your saved workspace from Supabase. Local fallback is disabled to protect your data.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) setWorkspaceLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }

    // Non-Supabase environment: ONLY load local storage if the user explicitly
    // opted into Demo Mode.
    if (!isDemoMode || !userId) {
      setProfile(EMPTY_PROFILE);
      setWorkspaceLoading(false);
      return;
    }

    const demoResumes = resumeRepository.loadResumes();
    const demoAnalyses = resumeRepository.loadAnalyses();
    const demoProfile = resumeRepository.loadProfile();
    const demoCompletedRecs = resumeRepository.loadCompletedRecs();
    const demoSavedTemplates = resumeRepository.loadSavedTemplates();

    hydratedUserRef.current = userId;
    setResumes(demoResumes);
    setAnalyses(demoAnalyses);
    setProfile(demoProfile);
    setCompletedRecs(demoCompletedRecs);
    setSavedTemplates(demoSavedTemplates);
    setActiveAnalysisId(demoAnalyses[0]?.id || null);
    setWorkspaceLoading(false);
  }, [isSupabaseConfigured, isDemoMode, userId, setTheme]);

  // Persist theme changes to Supabase user_preferences when signed in
  useEffect(() => {
    if (!useRemoteDb || hydratedUserRef.current !== userId) return;
    databaseService.upsertPreferences(userId, { theme }).catch(() => {
      // Non-blocking preference sync
    });
  }, [theme, useRemoteDb, userId]);

  // Local Demo Mode persistence (STRICTLY disabled whenever Supabase is configured)
  useEffect(() => {
    if (!isSupabaseConfigured && isDemoMode && hydratedUserRef.current === userId) {
      resumeRepository.saveResumes(resumes);
    }
  }, [resumes, isSupabaseConfigured, isDemoMode, userId]);

  useEffect(() => {
    if (!isSupabaseConfigured && isDemoMode && hydratedUserRef.current === userId) {
      resumeRepository.saveAnalyses(analyses);
    }
  }, [analyses, isSupabaseConfigured, isDemoMode, userId]);

  useEffect(() => {
    if (!isSupabaseConfigured && isDemoMode && hydratedUserRef.current === userId) {
      resumeRepository.saveProfile(profile);
    }
  }, [profile, isSupabaseConfigured, isDemoMode, userId]);

  useEffect(() => {
    if (!isSupabaseConfigured && isDemoMode && hydratedUserRef.current === userId) {
      resumeRepository.saveCompletedRecs(completedRecs);
    }
  }, [completedRecs, isSupabaseConfigured, isDemoMode, userId]);

  useEffect(() => {
    if (!isSupabaseConfigured && isDemoMode && hydratedUserRef.current === userId) {
      resumeRepository.saveSavedTemplates(savedTemplates);
    }
  }, [savedTemplates, isSupabaseConfigured, isDemoMode, userId]);

  const assertWritable = () => {
    if (isSupabaseConfigured && !useRemoteDb) {
      throw new Error('You must be signed in to save changes to your account.');
    }
    if (!isSupabaseConfigured && !isDemoMode) {
      throw new Error('Enter Demo Mode or configure Supabase to modify workspace data.');
    }
  };

  /**
   * Manually create a brand-new blank resume owned strictly by the authenticated user.
   * Never populates fake experience, education, skills, or sample personas.
   */
  const createBlankResume = async ({
    title = 'Untitled Resume',
    targetRole = '',
    templateKey = 'classic-professional',
    contentJson = null,
  } = {}) => {
    assertWritable();
    const cleanTitle = (title || '').trim() || 'Untitled Resume';
    const cleanRole = (targetRole || '').trim();
    const safeFileBase = cleanTitle.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'Resume';
    const initialContent = contentJson || createEmptyResumeDraft(profile);

    const draft = {
      title: cleanTitle,
      fileName: `${safeFileBase}.pdf`,
      fileType: 'PDF',
      fileSizeBytes: 0,
      targetRole: cleanRole,
      updatedAt: new Date().toISOString(),
      isPrimary: resumes.length === 0,
      status: 'Draft',
      version: 'v1.0',
      tags: [],
      latestAnalysisId: null,
      isSample: false,
      templateId: null,
      templateKey,
      contentJson: initialContent,
    };

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        const created = await databaseService.createResume(userId, draft);
        setResumes((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        const message = err?.message || 'Failed to create resume in Supabase.';
        setSyncError(message);
        throw err;
      }
    }

    const localResume = { ...draft, id: `res-demo-${Date.now()}` };
    setResumes((prev) => [localResume, ...prev]);
    return localResume;
  };

  const registerAnalysis = async (analysisReport, targetRole) => {
    assertWritable();
    const cleanTitle = analysisReport.fileName
      .replace(/\.(pdf|docx)$/i, '')
      .replace(/[_-]+/g, ' ');

    const extractedTags =
      analysisReport.skillsIdentified?.allSkills?.slice(0, 3) ||
      analysisReport.skillsIdentified?.technical?.slice(0, 3) || [
        analysisReport.fileType,
      ];

    const cleanRole =
      (targetRole || '').trim() ||
      (analysisReport.jobSpecific ? analysisReport.jobTitle : '') ||
      'General Resume';

    const resumeDraft = {
      title: cleanTitle,
      fileName: analysisReport.fileName,
      fileType: analysisReport.fileType,
      fileSizeBytes: analysisReport.fileSizeBytes,
      targetRole: cleanRole,
      updatedAt: analysisReport.analyzedAt,
      isPrimary: resumes.length === 0,
      status: analysisReport.needsOcr ? 'Needs Revision' : 'Reviewed',
      version: 'v1.0',
      tags: extractedTags,
      isSample: false,
    };

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        const createdResume = await databaseService.createResume(userId, resumeDraft);
        const createdReport = await databaseService.createAnalysisReport(
          userId,
          createdResume.id,
          { ...analysisReport, resumeId: createdResume.id }
        );
        const linkedResume = { ...createdResume, latestAnalysisId: createdReport.id };
        setResumes((prev) => [linkedResume, ...prev]);
        setAnalyses((prev) => [createdReport, ...prev]);
        setActiveAnalysisId(createdReport.id);
        return createdReport;
      } catch (err) {
        const message = err?.message || 'Failed to save analysis report to Supabase.';
        setSyncError(message);
        throw err;
      }
    }

    const resumeId = `res-upload-${Date.now()}`;
    const newResume = {
      ...resumeDraft,
      id: resumeId,
      latestAnalysisId: analysisReport.id,
    };
    const linkedReport = { ...analysisReport, resumeId };

    setResumes((prev) => [newResume, ...prev]);
    setAnalyses((prev) => [linkedReport, ...prev]);
    setActiveAnalysisId(linkedReport.id);

    return linkedReport;
  };

  const updateAnalysisReport = async (analysisId, updater) => {
    assertWritable();
    const existing = analyses.find((item) => item.id === analysisId);
    if (!existing) return;
    const updated =
      typeof updater === 'function' ? updater(existing) : { ...existing, ...updater };

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        const saved = await databaseService.updateAnalysisReport(userId, analysisId, updated);
        setAnalyses((prev) => prev.map((item) => (item.id === analysisId ? saved : item)));
        return saved;
      } catch (err) {
        setSyncError(err?.message || 'Failed to sync report edits to Supabase.');
        throw err;
      }
    }

    setAnalyses((prev) => prev.map((item) => (item.id === analysisId ? updated : item)));
    return updated;
  };

  const addTemplateAsResume = async (template) => {
    assertWritable();
    const mappedTemplateKey = resolveTemplateKey(template.key || template.id);
    const tplMeta = getTemplateByKey(mappedTemplateKey);
    const baseName = (profile.fullName || '').trim() || 'My Resume';
    const emptyDraft = createEmptyResumeDraft(profile);
    emptyDraft.sectionOrder = [...tplMeta.defaultOrder];

    const draft = {
      title: `${baseName} — ${tplMeta.name}`,
      fileName: `${tplMeta.name.replace(/\s+/g, '_')}_Draft.pdf`,
      fileType: 'PDF',
      fileSizeBytes: 0,
      targetRole: profile.targetRole || '',
      updatedAt: new Date().toISOString(),
      isPrimary: resumes.length === 0,
      status: 'Draft',
      version: 'v1.0',
      tags: [tplMeta.category],
      latestAnalysisId: null,
      isSample: false,
      templateId: tplMeta.id,
      templateKey: mappedTemplateKey,
      // Always start with a clean blank resume structure — NEVER template preview persona data
      contentJson: emptyDraft,
    };

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        const created = await databaseService.createResume(userId, draft);
        setResumes((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        const message = err?.message || 'Failed to save template draft to Supabase.';
        setSyncError(message);
        throw err;
      }
    }

    const localResume = { ...draft, id: `res-tpl-${Date.now()}` };
    setResumes((prev) => [localResume, ...prev]);
    return localResume;
  };

  /**
   * Apply a selected template layout to an existing resume while preserving 100%
   * of the user's saved contentJson (never overwrites personal data or inserts sample text).
   */
  const applyTemplateToResume = async (resumeId, templateKeyOrId) => {
    assertWritable();
    const resolvedKey = resolveTemplateKey(templateKeyOrId);
    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.updateResume(userId, resumeId, {
          templateKey: resolvedKey,
        });
      } catch (err) {
        setSyncError(err?.message || 'Failed to update resume template in Supabase.');
        throw err;
      }
    }
    const nowIso = new Date().toISOString();
    setResumes((prev) =>
      prev.map((r) =>
        r.id === resumeId ? { ...r, templateKey: resolvedKey, updatedAt: nowIso } : r
      )
    );
  };

  const setPrimaryResume = async (id) => {
    assertWritable();
    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.setPrimaryResume(userId, id);
      } catch (err) {
        setSyncError(err?.message || 'Failed to update primary resume in Supabase.');
        throw err;
      }
    }
    setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r.id === id })));
  };

  const renameResume = async (id, nextTitle, nextRole) => {
    assertWritable();
    const cleanTitle = nextTitle.trim();
    const cleanRole = nextRole !== undefined ? nextRole.trim() : undefined;

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.updateResume(userId, id, {
          title: cleanTitle || undefined,
          targetRole: cleanRole,
        });
      } catch (err) {
        setSyncError(err?.message || 'Failed to save resume details to Supabase.');
        throw err;
      }
    }

    setResumes((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              title: cleanTitle || r.title,
              targetRole: cleanRole !== undefined ? cleanRole : r.targetRole,
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );
  };

  const duplicateResume = async (id) => {
    assertWritable();
    const source = resumes.find((r) => r.id === id);
    if (!source) return;

    const copyDraft = {
      ...source,
      title: `${source.title} (Copy)`,
      isPrimary: false,
      status: 'Draft',
      latestAnalysisId: null,
      updatedAt: new Date().toISOString(),
      contentJson: source.contentJson ? JSON.parse(JSON.stringify(source.contentJson)) : null,
      templateKey: source.templateKey || 'classic-professional',
    };

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        const created = await databaseService.createResume(userId, copyDraft);
        setResumes((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setSyncError(err?.message || 'Failed to duplicate resume in Supabase.');
        throw err;
      }
    }

    const localCopy = { ...copyDraft, id: `res-copy-${Date.now()}` };
    setResumes((prev) => [localCopy, ...prev]);
    return localCopy;
  };

  const deleteResume = async (id) => {
    assertWritable();
    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.deleteResume(userId, id);
      } catch (err) {
        setSyncError(err?.message || 'Failed to delete resume from Supabase.');
        throw err;
      }
    }

    setResumes((prev) => prev.filter((r) => r.id !== id));
    setAnalyses((prev) => {
      const next = prev.filter((a) => a.resumeId !== id);
      if (activeAnalysisId && !next.some((a) => a.id === activeAnalysisId)) {
        setActiveAnalysisId(next[0]?.id || null);
      }
      return next;
    });
  };

  const saveResumeContent = async (resumeId, contentJson, templateKey) => {
    assertWritable();
    if (!resumeId) {
      throw new Error('A resume record is required before saving editor changes.');
    }

    const normalizedTemplateKey = templateKey || 'classic-professional';

    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.updateResume(userId, resumeId, {
          contentJson,
          templateKey: normalizedTemplateKey,
        });
      } catch (err) {
        setSyncError(err?.message || 'Failed to save resume content to Supabase.');
        throw err;
      }
    }

    const nowIso = new Date().toISOString();
    setResumes((prev) =>
      prev.map((r) =>
        r.id === resumeId
          ? {
              ...r,
              contentJson,
              templateKey: normalizedTemplateKey,
              updatedAt: nowIso,
            }
          : r
      )
    );
  };

  const deleteAnalysisReport = async (reportId) => {
    assertWritable();
    if (isSupabaseConfigured) {
      await databaseService.deleteAnalysisReport(userId, reportId);
    }
    setAnalyses((prev) => {
      const next = prev.filter((a) => a.id !== reportId);
      if (activeAnalysisId === reportId) {
        setActiveAnalysisId(next[0]?.id || null);
      }
      return next;
    });
    setResumes((prev) =>
      prev.map((r) => (r.latestAnalysisId === reportId ? { ...r, latestAnalysisId: null } : r))
    );
  };

  const clearAnalysisHistory = async () => {
    assertWritable();
    if (isSupabaseConfigured) {
      await databaseService.clearAllAnalysisReports(userId);
    }
    setAnalyses([]);
    setActiveAnalysisId(null);
    setResumes((prev) => prev.map((r) => ({ ...r, latestAnalysisId: null })));
  };

  const deleteAccountData = async () => {
    if (isSupabaseConfigured) {
      await databaseService.deleteMyAccount();
    }
    resumeRepository.clearLocalWorkspace();
    setResumes([]);
    setAnalyses([]);
    setCompletedRecs([]);
    setSavedTemplates([]);
    setActiveAnalysisId(null);
    setProfile(EMPTY_PROFILE);
  };

  const toggleCompletedRec = (recId) => {
    const next = completedRecs.includes(recId)
      ? completedRecs.filter((item) => item !== recId)
      : [...completedRecs, recId];

    setCompletedRecs(next);

    if (useRemoteDb) {
      databaseService
        .upsertPreferences(userId, { completedRecommendations: next })
        .catch((err) => setSyncError(err?.message || 'Failed to sync completed edits.'));
    }
  };

  const toggleSavedTemplate = async (templateId) => {
    assertWritable();
    const willSave = !savedTemplates.includes(templateId);
    if (isSupabaseConfigured) {
      try {
        setSyncError(null);
        await databaseService.toggleSavedTemplate(userId, templateId, willSave);
      } catch (err) {
        setSyncError(err?.message || 'Failed to sync saved template.');
        throw err;
      }
    }
    setSavedTemplates((prev) =>
      willSave ? [...prev, templateId] : prev.filter((item) => item !== templateId)
    );
  };

  const updateProfile = async (updates) => {
    assertWritable();
    const merged = {
      ...profile,
      ...updates,
      preferences: updates.preferences
        ? { ...profile.preferences, ...updates.preferences }
        : profile.preferences,
    };

    if (isSupabaseConfigured) {
      const tasks = [];
      if (
        updates.fullName !== undefined ||
        updates.headline !== undefined ||
        updates.location !== undefined ||
        updates.targetRole !== undefined ||
        updates.targetIndustry !== undefined ||
        updates.experienceLevel !== undefined
      ) {
        tasks.push(databaseService.upsertProfile(userId, merged));
      }
      if (updates.preferences) {
        tasks.push(databaseService.upsertPreferences(userId, updates.preferences));
      }
      await Promise.all(tasks);
    }

    setProfile(merged);
  };

  const resetDemoWorkspace = () => {
    if (isSupabaseConfigured || !isDemoMode) return;
    resumeRepository.resetDemoData();
    setResumes(INITIAL_RESUMES);
    setAnalyses(INITIAL_ANALYSES);
    setCompletedRecs([]);
    setSavedTemplates(['tpl-modern-technical']);
    setActiveAnalysisId(INITIAL_ANALYSES[0]?.id || null);
    setProfile(DEMO_PROFILE);
  };

  const value = useMemo(
    () => ({
      resumes,
      analyses,
      profile,
      completedRecs,
      savedTemplates,
      activeAnalysisId,
      workspaceLoading: effectiveWorkspaceLoading,
      syncError,
      isDemoMode,
      setSyncError,
      setActiveAnalysisId,
      createBlankResume,
      registerAnalysis,
      updateAnalysisReport,
      addTemplateAsResume,
      applyTemplateToResume,
      setPrimaryResume,
      renameResume,
      duplicateResume,
      deleteResume,
      saveResumeContent,
      deleteAnalysisReport,
      clearAnalysisHistory,
      deleteAccountData,
      toggleCompletedRec,
      toggleSavedTemplate,
      updateProfile,
      resetDemoWorkspace,
    }),
    [
      resumes,
      analyses,
      profile,
      completedRecs,
      savedTemplates,
      activeAnalysisId,
      effectiveWorkspaceLoading,
      syncError,
      isDemoMode,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
