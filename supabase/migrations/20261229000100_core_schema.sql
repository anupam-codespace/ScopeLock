-- ScopeLock Core Schema (Migration 001)
-- Derived from docs/stage-1/06-design-review-and-open-questions.md and Prompt 4 spec.
-- Note: Project roles live on project_memberships so any user can be an owner_pro
-- on one project and a client on another.

create extension if not exists pgcrypto;

-- 1. Enums
do $$ begin
  create type public.project_status as enum (
    'draft',
    'briefing',
    'clarification_needed',
    'pending_brief_approval',
    'in_progress',
    'in_review',
    'revision_requested',
    'final_review',
    'completed',
    'archived'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.membership_role as enum ('owner_pro', 'client');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.membership_status as enum ('active', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invitation_status as enum ('pending', 'accepted', 'declined', 'revoked', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.brief_input_kind as enum ('text_section', 'voice_note', 'reference_file', 'reference_link');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transcript_status as enum ('none', 'processing', 'needs_review', 'reviewed', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.brief_version_state as enum ('draft', 'pending_approval', 'locked', 'superseded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.clarification_status as enum ('open', 'resolved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.deliverable_status as enum ('pending_upload', 'in_review', 'correction_open', 'revision_open', 'approved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.feedback_kind as enum ('correction', 'included_revision');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.feedback_status as enum ('open', 'addressed', 'verified');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_classification as enum (
    'correction',
    'included_revision',
    'additional_deliverable',
    'timeline_change',
    'format_change',
    'unclear'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.change_request_status as enum (
    'submitted',
    'ai_analyzing',
    'pro_review',
    'needs_clarification',
    'awaiting_decisions',
    'needs_alignment',
    'approved_included',
    'amendment_pending',
    'amendment_locked',
    'declined'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.decision_choice as enum (
    'approve_included',
    'approve_amendment',
    'approve_modified',
    'decline',
    'defer_clarification'
  );
exception when duplicate_object then null; end $$;

-- 2. Profiles (1:1 with auth.users; no global fixed project role)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  company text not null default '',
  title text not null default '',
  timezone text not null default 'Asia/Kolkata',
  default_voice_language text not null default 'en-IN',
  avatar_color text not null default '#182B4D',
  onboarding_completed boolean not null default false,
  notification_prefs jsonb not null default jsonb_build_object(
    'briefUpdates', true,
    'clarifications', true,
    'deliverables', true,
    'changeRequests', true,
    'approvals', true,
    'deadlineReminders', true
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  project_type text not null check (char_length(project_type) between 2 and 60),
  description text not null default '',
  cover_tone text not null default '#182B4D',
  cover_initials text not null default 'SL',
  status public.project_status not null default 'draft',
  brief_owner text not null default 'collaborative' check (brief_owner in ('client', 'pro', 'collaborative')),
  target_due_date date,
  included_revision_rounds integer not null default 2 check (included_revision_rounds between 0 and 20),
  active_baseline_version_id uuid,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Project Memberships (authoritative role & access boundary)
create table if not exists public.project_memberships (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.membership_role not null,
  status public.membership_status not null default 'active',
  invited_by uuid references public.profiles (id) on delete set null,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (project_id, user_id)
);

-- 5. Project Invitations (pending invites NEVER grant project access)
create table if not exists public.project_invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  invited_by uuid not null references public.profiles (id) on delete restrict,
  invited_email text not null check (invited_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  invited_name text not null check (char_length(invited_name) >= 2),
  token_hash text not null unique,
  note text,
  first_step text not null default 'submit_brief' check (first_step in ('submit_brief', 'review_brief')),
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Brief Inputs (text, voice notes, reference files/links)
create table if not exists public.brief_inputs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  kind public.brief_input_kind not null,
  title text not null,
  content text not null default '',
  storage_path text,
  file_name text,
  file_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  external_url text,
  language text,
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  transcript_status public.transcript_status not null default 'none',
  transcript_segments jsonb not null default '[]'::jsonb,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Brief Versions (immutable once locked or superseded)
create table if not exists public.brief_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  version_label text not null,
  state public.brief_version_state not null default 'draft',
  summary text not null default '',
  requirements jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  included_revision_rounds integer not null default 2 check (included_revision_rounds between 0 and 20),
  ai_generated boolean not null default false,
  ai_model_label text,
  parent_version_id uuid references public.brief_versions (id) on delete restrict,
  linked_change_request_id uuid,
  content_hash text,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version_label)
);

-- Deferred FK from projects.active_baseline_version_id -> brief_versions.id
alter table public.projects
  drop constraint if exists projects_active_baseline_fk;
alter table public.projects
  add constraint projects_active_baseline_fk
  foreign key (active_baseline_version_id) references public.brief_versions (id) on delete restrict;

-- 8. Brief Approvals (append-only sign-off per exact version + approver)
create table if not exists public.brief_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  brief_version_id uuid not null references public.brief_versions (id) on delete restrict,
  approver_id uuid not null references public.profiles (id) on delete restrict,
  approver_role public.membership_role not null,
  note text,
  signed_at timestamptz not null default now(),
  invalidated_at timestamptz,
  unique (brief_version_id, approver_id)
);

-- 9. Clarifications
create table if not exists public.clarification_threads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  linked_req_id text,
  linked_change_request_id uuid,
  source text not null default 'human' check (source in ('human', 'ai_flagged')),
  question text not null check (char_length(question) >= 4),
  status public.clarification_status not null default 'open',
  resolution_summary text,
  created_by uuid not null references public.profiles (id) on delete restrict,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.clarification_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.clarification_threads (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  body text not null check (char_length(body) >= 1),
  created_at timestamptz not null default now()
);

-- 10. Deliverables & Versions
create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  linked_req_id text,
  title text not null check (char_length(title) >= 2),
  description text not null default '',
  format_spec text not null default '',
  due_date date,
  status public.deliverable_status not null default 'pending_upload',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deliverable_versions (
  id uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references public.deliverables (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  storage_path text,
  file_name text not null,
  file_type text not null,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  external_url text,
  note text not null default '',
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  uploaded_at timestamptz not null default now(),
  unique (deliverable_id, version_number)
);

-- 11. Feedback & Revision Rounds (Correction never consumes round_number)
create table if not exists public.feedback_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  deliverable_id uuid not null references public.deliverables (id) on delete cascade,
  deliverable_version_number integer not null check (deliverable_version_number >= 1),
  author_id uuid not null references public.profiles (id) on delete restrict,
  kind public.feedback_kind not null,
  round_number integer,
  body text not null check (char_length(body) >= 4),
  status public.feedback_status not null default 'open',
  pro_reply text,
  addressed_in_version integer,
  linked_change_request_id uuid,
  created_at timestamptz not null default now(),
  check (
    (kind = 'correction' and round_number is null)
    or (kind = 'included_revision' and round_number is not null and round_number >= 1)
  )
);

-- 12. Change Requests, Assessments & Decisions
create table if not exists public.change_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  code text not null,
  pinned_baseline_version_id uuid not null references public.brief_versions (id) on delete restrict,
  submitted_by uuid not null references public.profiles (id) on delete restrict,
  logged_on_behalf boolean not null default false,
  title text not null check (char_length(title) between 4 and 140),
  description text not null check (char_length(description) >= 8),
  context_note text,
  affected_req_ids text[] not null default '{}',
  requested_due_date date,
  attachment_paths text[] not null default '{}',
  status public.change_request_status not null default 'submitted',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, code)
);

alter table public.brief_versions
  drop constraint if exists brief_versions_change_request_fk;
alter table public.brief_versions
  add constraint brief_versions_change_request_fk
  foreign key (linked_change_request_id) references public.change_requests (id) on delete restrict;

create table if not exists public.scope_assessments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  change_request_id uuid not null references public.change_requests (id) on delete cascade,
  baseline_version_id uuid not null references public.brief_versions (id) on delete restrict,
  model_label text not null,
  is_mock boolean not null default false,
  classification public.request_classification not null,
  confidence text not null check (confidence in ('clear_match', 'needs_verification', 'insufficient_context')),
  summary text not null,
  why_bullets jsonb not null default '[]'::jsonb,
  overlap_bullets jsonb not null default '[]'::jsonb,
  delta_bullets jsonb not null default '[]'::jsonb,
  missing_info jsonb not null default '[]'::jsonb,
  cited_req_ids text[] not null default '{}',
  pro_reviewed_by uuid references public.profiles (id) on delete set null,
  pro_classification public.request_classification,
  pro_override_reason text,
  pro_notes text,
  pro_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    pro_classification is null
    or pro_classification = classification
    or (pro_override_reason is not null and char_length(trim(pro_override_reason)) > 0)
  )
);

create table if not exists public.scope_decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  change_request_id uuid not null references public.change_requests (id) on delete cascade,
  decider_id uuid not null references public.profiles (id) on delete restrict,
  decider_role public.membership_role not null,
  decision public.decision_choice not null,
  note text,
  baseline_version_id uuid not null references public.brief_versions (id) on delete restrict,
  decided_at timestamptz not null default now(),
  unique (change_request_id, decider_id)
);

-- 13. Final Deliveries
create table if not exists public.final_deliveries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects (id) on delete cascade,
  baseline_version_id uuid not null references public.brief_versions (id) on delete restrict,
  handover_notes text not null default '',
  package_links jsonb not null default '[]'::jsonb,
  submitted_by uuid not null references public.profiles (id) on delete restrict,
  submitted_at timestamptz not null default now(),
  accepted_by uuid references public.profiles (id) on delete restrict,
  accepted_at timestamptz
);

-- 14. Notifications & Immutable Audit Events
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  category text not null check (category in ('approvals', 'revisions', 'deliverables', 'briefs', 'invites')),
  title text not null,
  body text not null,
  target_href text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 15. Performance & Authorization Lookup Indexes
create index if not exists idx_memberships_user_active on public.project_memberships (user_id, status) where status = 'active';
create index if not exists idx_memberships_project_role on public.project_memberships (project_id, role, status);
create index if not exists idx_projects_owner on public.projects (owner_id, status);
create index if not exists idx_invitations_project_status on public.project_invitations (project_id, status);
create index if not exists idx_brief_inputs_project on public.brief_inputs (project_id, created_at desc);
create index if not exists idx_brief_versions_project_state on public.brief_versions (project_id, state);
create index if not exists idx_brief_approvals_version on public.brief_approvals (brief_version_id) where invalidated_at is null;
create index if not exists idx_clarifications_project on public.clarification_threads (project_id, status);
create index if not exists idx_deliverables_project on public.deliverables (project_id, status);
create index if not exists idx_feedback_deliverable on public.feedback_items (deliverable_id, kind, status);
create index if not exists idx_change_requests_project on public.change_requests (project_id, status);
create index if not exists idx_assessments_request on public.scope_assessments (change_request_id);
create index if not exists idx_decisions_request on public.scope_decisions (change_request_id);
create index if not exists idx_notifications_recipient on public.notifications (recipient_id, read_at, created_at desc);
create index if not exists idx_audit_events_project on public.audit_events (project_id, created_at desc);
