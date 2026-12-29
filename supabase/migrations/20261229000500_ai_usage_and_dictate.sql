-- ScopeLock Additive Migration 005: AI Usage Logs & Dictate Job Tracking
-- Never stores raw API keys or permanent raw audio.

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  feature text not null check (feature in ('dictate_clip', 'dictate_job', 'brief_generate', 'requirement_check', 'scope_compare')),
  model_name text not null,
  status text not null check (status in ('ok', 'degraded', 'error')),
  total_tokens integer,
  created_at timestamptz not null default now()
);

create table if not exists public.dictate_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  sarvam_job_id text not null unique,
  status text not null default 'processing',
  cleaned_up_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.ai_usage_logs enable row level security;
alter table public.dictate_jobs enable row level security;

create policy ai_usage_select_member on public.ai_usage_logs
  for select using (project_id is not null and public.has_active_membership(project_id));
create policy ai_usage_insert_self on public.ai_usage_logs
  for insert with check (actor_id = auth.uid());

create policy dictate_jobs_select_member on public.dictate_jobs
  for select using (public.has_active_membership(project_id));
create policy dictate_jobs_insert_self on public.dictate_jobs
  for insert with check (public.has_active_membership(project_id) and created_by = auth.uid());
create policy dictate_jobs_update_self on public.dictate_jobs
  for update using (created_by = auth.uid()) with check (created_by = auth.uid());
