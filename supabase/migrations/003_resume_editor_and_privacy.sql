-- ============================================================================
-- ResumeRadar Migration 003: Resume Editor Persistence & Privacy Deletion RPC
-- ============================================================================

-- 1. Store structured Resume Editor JSON and selected ATS template per resume
alter table public.resumes
  add column if not exists content_json jsonb,
  add column if not exists template_key text not null default 'classic-professional';

-- 2. Secure self-service account deletion RPC
-- Deletes the authenticated user from auth.users; ON DELETE CASCADE on all
-- foreign keys removes profiles, resumes, analysis_reports, saved_templates,
-- and user_preferences atomically.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Explicit cleanup before auth.users deletion for defense-in-depth
  delete from public.analysis_reports where user_id = v_uid;
  delete from public.saved_templates where user_id = v_uid;
  delete from public.resumes where user_id = v_uid;
  delete from public.user_preferences where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
