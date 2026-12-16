-- ============================================================================
-- ResumeRadar Migration 004: Production Security & Integrity Hardening
-- Run after 001_initial_schema.sql, 002_row_level_security.sql, and
-- 003_resume_editor_and_privacy.sql.
-- ============================================================================

-- 1. Fix mutable search_path on set_updated_at() trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Revoke direct execution of internal trigger function handle_new_user()
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 3. Cascade analysis_reports deletion when parent resume is deleted
alter table public.analysis_reports
  drop constraint if exists analysis_reports_resume_id_fkey;

alter table public.analysis_reports
  add constraint analysis_reports_resume_id_fkey
  foreign key (resume_id)
  references public.resumes(id)
  on delete cascade;

-- 4. Constrain resumes.template_key and enforce at most 1 primary resume per user
alter table public.resumes
  drop constraint if exists chk_resumes_template_key;

alter table public.resumes
  add constraint chk_resumes_template_key
  check (
    template_key in (
      'classic-professional',
      'student-fresher',
      'technical-resume',
      'experienced-professional'
    )
  );

create unique index if not exists uq_resumes_one_primary_per_user
  on public.resumes(user_id)
  where is_primary = true;

-- 5. Defense-in-depth: revoke anonymous table privileges
revoke all on public.profiles from anon;
revoke all on public.resumes from anon;
revoke all on public.analysis_reports from anon;
revoke all on public.saved_templates from anon;
revoke all on public.user_preferences from anon;

-- 6. Tighten RLS policies to authenticated role & close cross-user resume_id UPDATE gap
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using (auth.uid() = id);

drop policy if exists "resumes_select_own" on public.resumes;
create policy "resumes_select_own"
  on public.resumes for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "resumes_insert_own" on public.resumes;
create policy "resumes_insert_own"
  on public.resumes for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "resumes_update_own" on public.resumes;
create policy "resumes_update_own"
  on public.resumes for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "resumes_delete_own" on public.resumes;
create policy "resumes_delete_own"
  on public.resumes for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "analysis_reports_select_own" on public.analysis_reports;
create policy "analysis_reports_select_own"
  on public.analysis_reports for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "analysis_reports_insert_own" on public.analysis_reports;
create policy "analysis_reports_insert_own"
  on public.analysis_reports for insert to authenticated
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
  on public.analysis_reports for update to authenticated
  using (auth.uid() = user_id)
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

drop policy if exists "analysis_reports_delete_own" on public.analysis_reports;
create policy "analysis_reports_delete_own"
  on public.analysis_reports for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "saved_templates_select_own" on public.saved_templates;
create policy "saved_templates_select_own"
  on public.saved_templates for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "saved_templates_insert_own" on public.saved_templates;
create policy "saved_templates_insert_own"
  on public.saved_templates for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "saved_templates_delete_own" on public.saved_templates;
create policy "saved_templates_delete_own"
  on public.saved_templates for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences for delete to authenticated
  using (auth.uid() = user_id);

-- 7. Harden delete_my_account() RPC (explicitly deny anon & verify authenticated role)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or auth.role() <> 'authenticated' then
    raise exception 'Not authenticated';
  end if;

  delete from public.analysis_reports where user_id = v_uid;
  delete from public.saved_templates where user_id = v_uid;
  delete from public.resumes where user_id = v_uid;
  delete from public.user_preferences where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
