-- ============================================================================
-- ResumeRadar Migration 002: Strict Row Level Security (RLS) Policies
-- Guarantees authenticated users can ONLY view or modify their own data.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.analysis_reports enable row level security;
alter table public.saved_templates enable row level security;
alter table public.user_preferences enable row level security;

-- ----------------------------------------------------------------------------
-- profiles: user owns row where auth.uid() = id
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- resumes: user owns rows where auth.uid() = user_id
-- ----------------------------------------------------------------------------
drop policy if exists "resumes_select_own" on public.resumes;
create policy "resumes_select_own"
  on public.resumes for select
  using (auth.uid() = user_id);

drop policy if exists "resumes_insert_own" on public.resumes;
create policy "resumes_insert_own"
  on public.resumes for insert
  with check (auth.uid() = user_id);

drop policy if exists "resumes_update_own" on public.resumes;
create policy "resumes_update_own"
  on public.resumes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "resumes_delete_own" on public.resumes;
create policy "resumes_delete_own"
  on public.resumes for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- analysis_reports: user owns row AND any referenced resume_id belongs to user
-- ----------------------------------------------------------------------------
drop policy if exists "analysis_reports_select_own" on public.analysis_reports;
create policy "analysis_reports_select_own"
  on public.analysis_reports for select
  using (auth.uid() = user_id);

drop policy if exists "analysis_reports_insert_own" on public.analysis_reports;
create policy "analysis_reports_insert_own"
  on public.analysis_reports for insert
  with check (
    auth.uid() = user_id
    and (
      resume_id is null
      or exists (
        select 1 from public.resumes r
        where r.id = resume_id and r.user_id = auth.uid()
      )
    )
  );

drop policy if exists "analysis_reports_update_own" on public.analysis_reports;
create policy "analysis_reports_update_own"
  on public.analysis_reports for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "analysis_reports_delete_own" on public.analysis_reports;
create policy "analysis_reports_delete_own"
  on public.analysis_reports for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- saved_templates: user owns rows where auth.uid() = user_id
-- ----------------------------------------------------------------------------
drop policy if exists "saved_templates_select_own" on public.saved_templates;
create policy "saved_templates_select_own"
  on public.saved_templates for select
  using (auth.uid() = user_id);

drop policy if exists "saved_templates_insert_own" on public.saved_templates;
create policy "saved_templates_insert_own"
  on public.saved_templates for insert
  with check (auth.uid() = user_id);

drop policy if exists "saved_templates_delete_own" on public.saved_templates;
create policy "saved_templates_delete_own"
  on public.saved_templates for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- user_preferences: user owns row where auth.uid() = user_id
-- ----------------------------------------------------------------------------
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
