/**
 * ResumeRadar Supabase PostgreSQL Database Service
 *
 * Manages per-user persistence across:
 *   - public.profiles
 *   - public.resumes
 *   - public.analysis_reports
 *   - public.saved_templates
 *   - public.user_preferences
 *
 * Every query is strictly scoped by authenticated user_id AND enforced by
 * PostgreSQL Row Level Security. Errors are thrown explicitly — never masked
 * with local or sample fallback data.
 */

import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const VALID_TEMPLATE_KEYS = new Set([
  'classic-professional',
  'student-fresher',
  'technical-resume',
  'experienced-professional',
]);

function normalizeTemplateKey(key) {
  return VALID_TEMPLATE_KEYS.has(key) ? key : 'classic-professional';
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

function requireUserId(userId) {
  if (!userId || typeof userId !== 'string') {
    throw new Error('Authenticated user ID is required for database operations.');
  }
  return userId;
}

function getRubricPct(report, dimensionId) {
  const dim = (report?.rubricBreakdown || []).find((d) => d.id === dimensionId);
  if (!dim || dim.achieved == null || !dim.weight) return null;
  return Number(((dim.achieved / dim.weight) * 100).toFixed(2));
}

function mapResumeRowToUi(row, latestAnalysisId = null) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.resume_name,
    fileName: row.file_name || row.resume_name,
    fileType: row.file_type || 'PDF',
    fileSizeBytes: Number(row.file_size || 0),
    targetRole: row.target_role || '',
    updatedAt: row.updated_at || row.created_at,
    createdAt: row.created_at,
    isPrimary: Boolean(row.is_primary),
    status: row.status || 'Draft',
    version: row.version || 'v1.0',
    tags: Array.isArray(row.tags) ? row.tags : [],
    templateId: row.template_id || null,
    templateKey: normalizeTemplateKey(row.template_key),
    contentJson: row.content_json || null,
    latestAnalysisId,
    isSample: false,
  };
}

function mapAnalysisRowToUi(row) {
  const payload = row.analysis_data || {};
  return {
    ...payload,
    id: row.id,
    userId: row.user_id,
    resumeId: row.resume_id || payload.resumeId || null,
    analyzedAt: row.created_at || payload.analyzedAt,
    overallIndex: row.overall_index ?? payload.overallIndex ?? null,
    jobTitle: row.job_title || payload.jobTitle || 'General Structural Readiness Check',
  };
}

export const databaseService = {
  async fetchUserWorkspace(userId, authUser) {
    const uid = requireUserId(userId);
    const client = requireClient();

    const [profileRes, resumesRes, analysesRes, templatesRes, prefsRes] =
      await Promise.all([
        client.from('profiles').select('*').eq('id', uid).maybeSingle(),
        client
          .from('resumes')
          .select('*')
          .eq('user_id', uid)
          .order('updated_at', { ascending: false }),
        client
          .from('analysis_reports')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false }),
        client
          .from('saved_templates')
          .select('template_id')
          .eq('user_id', uid),
        client
          .from('user_preferences')
          .select('*')
          .eq('user_id', uid)
          .maybeSingle(),
      ]);

    const firstError =
      profileRes.error ||
      resumesRes.error ||
      analysesRes.error ||
      templatesRes.error ||
      prefsRes.error;
    if (firstError) {
      throw firstError;
    }

    // Ensure profile row exists even if created prior to trigger
    let profileRow = profileRes.data;
    if (!profileRow) {
      const fallbackName =
        authUser?.user_metadata?.full_name ||
        (authUser?.email ? authUser.email.split('@')[0] : '');
      const { data: createdProfile, error: profileCreateErr } = await client
        .from('profiles')
        .upsert({
          id: uid,
          full_name: fallbackName,
          email: authUser?.email || '',
        })
        .select('*')
        .single();
      if (profileCreateErr) throw profileCreateErr;
      profileRow = createdProfile;
    }

    let prefsRow = prefsRes.data;
    if (!prefsRow) {
      const { data: createdPrefs, error: prefsCreateErr } = await client
        .from('user_preferences')
        .upsert({ user_id: uid })
        .select('*')
        .single();
      if (prefsCreateErr) throw prefsCreateErr;
      prefsRow = createdPrefs;
    }

    // Defensive client-side ownership verification in addition to RLS + .eq('user_id', uid)
    const ownAnalysisRows = (analysesRes.data || []).filter((row) => row.user_id === uid);
    const ownResumeRows = (resumesRes.data || []).filter((row) => row.user_id === uid);

    const analyses = ownAnalysisRows.map(mapAnalysisRowToUi);

    // Map each resume to its most recent analysis report id
    const latestByResume = new Map();
    for (const rep of analyses) {
      if (rep.resumeId && !latestByResume.has(rep.resumeId)) {
        latestByResume.set(rep.resumeId, rep.id);
      }
    }

    const resumes = ownResumeRows.map((row) =>
      mapResumeRowToUi(row, latestByResume.get(row.id) || null)
    );

    const savedTemplates = (templatesRes.data || []).map((r) => r.template_id);

    const profile = {
      fullName:
        profileRow?.full_name ||
        authUser?.user_metadata?.full_name ||
        '',
      email: profileRow?.email || authUser?.email || '',
      headline: profileRow?.headline || '',
      location: profileRow?.location || '',
      targetRole: profileRow?.target_role || '',
      targetIndustry: profileRow?.target_industry || '',
      experienceLevel: profileRow?.experience_level || '',
      preferences: {
        theme: prefsRow?.theme || 'dark',
        showRubricWeights: prefsRow?.show_rubric_weights ?? true,
        strictHeadingCheck: prefsRow?.strict_heading_check ?? true,
        includeSampleBanner: false,
      },
    };

    const completedRecs = Array.isArray(prefsRow?.completed_recommendations)
      ? prefsRow.completed_recommendations
      : [];

    return {
      profile,
      resumes,
      analyses,
      savedTemplates,
      completedRecs,
      preferredTheme: prefsRow?.theme || null,
    };
  },

  async upsertProfile(userId, profile) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .upsert({
        id: uid,
        full_name: profile.fullName || '',
        email: profile.email || '',
        headline: profile.headline || '',
        location: profile.location || '',
        target_role: profile.targetRole || '',
        target_industry: profile.targetIndustry || '',
        experience_level: profile.experienceLevel || '',
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async upsertPreferences(userId, prefs) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const payload = { user_id: uid };
    if (prefs.theme !== undefined) payload.theme = prefs.theme;
    if (prefs.showRubricWeights !== undefined)
      payload.show_rubric_weights = Boolean(prefs.showRubricWeights);
    if (prefs.strictHeadingCheck !== undefined)
      payload.strict_heading_check = Boolean(prefs.strictHeadingCheck);
    if (prefs.includeSampleBanner !== undefined)
      payload.include_sample_banner = Boolean(prefs.includeSampleBanner);
    if (prefs.completedRecommendations !== undefined)
      payload.completed_recommendations = prefs.completedRecommendations;

    const { data, error } = await client
      .from('user_preferences')
      .upsert(payload, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async createResume(userId, resumeInput) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { data, error } = await client
      .from('resumes')
      .insert({
        user_id: uid,
        resume_name: resumeInput.title,
        file_name: resumeInput.fileName || `${resumeInput.title || 'Resume'}.pdf`,
        file_type: resumeInput.fileType === 'DOCX' ? 'DOCX' : 'PDF',
        file_size: Number(resumeInput.fileSizeBytes || 0),
        target_role: resumeInput.targetRole || '',
        status: resumeInput.status || 'Draft',
        version: resumeInput.version || 'v1.0',
        is_primary: Boolean(resumeInput.isPrimary),
        tags: resumeInput.tags || [],
        template_id: resumeInput.templateId || null,
        template_key: normalizeTemplateKey(resumeInput.templateKey),
        content_json: resumeInput.contentJson ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapResumeRowToUi(data, resumeInput.latestAnalysisId || null);
  },

  async updateResume(userId, resumeId, updates) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const dbUpdates = {};
    if (updates.title !== undefined) dbUpdates.resume_name = updates.title;
    if (updates.targetRole !== undefined) dbUpdates.target_role = updates.targetRole;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.isPrimary !== undefined) dbUpdates.is_primary = updates.isPrimary;
    if (updates.contentJson !== undefined) dbUpdates.content_json = updates.contentJson;
    if (updates.templateKey !== undefined) {
      dbUpdates.template_key = normalizeTemplateKey(updates.templateKey);
    }

    const { data, error } = await client
      .from('resumes')
      .update(dbUpdates)
      .eq('id', resumeId)
      .eq('user_id', uid)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async setPrimaryResume(userId, resumeId) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { error: resetErr } = await client
      .from('resumes')
      .update({ is_primary: false })
      .eq('user_id', uid);
    if (resetErr) throw resetErr;
    const { error } = await client
      .from('resumes')
      .update({ is_primary: true })
      .eq('id', resumeId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async deleteResume(userId, resumeId) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { error } = await client
      .from('resumes')
      .delete()
      .eq('id', resumeId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async createAnalysisReport(userId, resumeId, report) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const parsingScore = getRubricPct(report, 'parsing');
    const structureScore = getRubricPct(report, 'sections');
    const contentScore = getRubricPct(report, 'content') ?? getRubricPct(report, 'formatting');
    const skillsScore =
      getRubricPct(report, 'skills') ??
      (report.skillsIdentified?.totalCount != null
        ? Math.min(100, report.skillsIdentified.totalCount * 5)
        : null);
    const jdScore =
      report.keywordRelevance?.coveragePercent != null
        ? Number(report.keywordRelevance.coveragePercent)
        : getRubricPct(report, 'keywords');

    const { data, error } = await client
      .from('analysis_reports')
      .insert({
        user_id: uid,
        resume_id: resumeId || null,
        parsing_compatibility: parsingScore,
        structure_score: structureScore,
        content_quality: contentScore,
        skills_relevance: skillsScore,
        jd_alignment: jdScore,
        overall_index: report.overallIndex ?? null,
        job_title: report.jobTitle || '',
        analysis_data: report,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapAnalysisRowToUi(data);
  },

  async updateAnalysisReport(userId, reportId, updatedReport) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const jdScore =
      updatedReport.keywordRelevance?.coveragePercent != null
        ? Number(updatedReport.keywordRelevance.coveragePercent)
        : getRubricPct(updatedReport, 'keywords');

    const { data, error } = await client
      .from('analysis_reports')
      .update({
        jd_alignment: jdScore,
        overall_index: updatedReport.overallIndex ?? null,
        analysis_data: updatedReport,
      })
      .eq('id', reportId)
      .eq('user_id', uid)
      .select('*')
      .single();
    if (error) throw error;
    return mapAnalysisRowToUi(data);
  },

  async toggleSavedTemplate(userId, templateId, shouldSave) {
    const uid = requireUserId(userId);
    const client = requireClient();
    if (shouldSave) {
      const { error } = await client
        .from('saved_templates')
        .upsert(
          { user_id: uid, template_id: templateId },
          { onConflict: 'user_id,template_id' }
        );
      if (error) throw error;
    } else {
      const { error } = await client
        .from('saved_templates')
        .delete()
        .eq('user_id', uid)
        .eq('template_id', templateId);
      if (error) throw error;
    }
  },

  async deleteAnalysisReport(userId, reportId) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { error } = await client
      .from('analysis_reports')
      .delete()
      .eq('id', reportId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async clearAllAnalysisReports(userId) {
    const uid = requireUserId(userId);
    const client = requireClient();
    const { error } = await client
      .from('analysis_reports')
      .delete()
      .eq('user_id', uid);
    if (error) throw error;
  },

  async deleteMyAccount() {
    const client = requireClient();
    const { error } = await client.rpc('delete_my_account');
    if (error) throw error;
  },
};
