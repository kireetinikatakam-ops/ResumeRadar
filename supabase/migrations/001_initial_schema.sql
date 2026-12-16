-- ============================================================================
-- ResumeRadar Migration 001: Core PostgreSQL Schema
-- Tables: profiles, resumes, analysis_reports, saved_templates, user_preferences
-- ============================================================================

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  headline text not null default '',
  location text not null default '',
  target_role text not null default '',
  target_industry text not null default '',
  experience_level text not null default 'Senior (5–8 years)',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. resumes
-- ----------------------------------------------------------------------------
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_name text not null,
  file_name text not null default '',
  file_type text not null check (file_type in ('PDF', 'DOCX')),
  file_size bigint not null default 0 check (file_size >= 0),
  target_role text not null default '',
  status text not null default 'Draft',
  version text not null default 'v1.0',
  is_primary boolean not null default false,
  tags text[] not null default '{}',
  template_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_id on public.resumes(user_id);
create index if not exists idx_resumes_updated_at on public.resumes(user_id, updated_at desc);

drop trigger if exists trg_resumes_updated_at on public.resumes;
create trigger trg_resumes_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. analysis_reports
-- ----------------------------------------------------------------------------
create table if not exists public.analysis_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  parsing_compatibility numeric(5,2),
  structure_score numeric(5,2),
  content_quality numeric(5,2),
  skills_relevance numeric(5,2),
  jd_alignment numeric(5,2),
  overall_index integer,
  job_title text not null default '',
  analysis_data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analysis_reports_user_id on public.analysis_reports(user_id, created_at desc);
create index if not exists idx_analysis_reports_resume_id on public.analysis_reports(resume_id);

-- ----------------------------------------------------------------------------
-- 4. saved_templates
-- ----------------------------------------------------------------------------
create table if not exists public.saved_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id text not null,
  created_at timestamptz not null default now(),
  constraint uq_saved_templates_user_template unique (user_id, template_id)
);

create index if not exists idx_saved_templates_user_id on public.saved_templates(user_id);

-- ----------------------------------------------------------------------------
-- 5. user_preferences
-- ----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('light', 'dark')),
  show_rubric_weights boolean not null default true,
  strict_heading_check boolean not null default true,
  include_sample_banner boolean not null default false,
  completed_recommendations text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Auto-create profile & preferences rows on new Supabase Auth user sign-up
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
