-- ScopeLock RLS Policies, Security Functions & Integrity Triggers (Migration 002)
-- Every client-accessible table has RLS enabled with strict membership-based policies.

-- 1. Security Helper Functions (locked search_path)
create or replace function public.has_active_membership(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.project_memberships m
    where m.project_id = p_project_id
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.is_project_owner_pro(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.project_memberships m
    where m.project_id = p_project_id
      and m.user_id = auth.uid()
      and m.role = 'owner_pro'
      and m.status = 'active'
  );
$$;

create or replace function public.is_project_client(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.project_memberships m
    where m.project_id = p_project_id
      and m.user_id = auth.uid()
      and m.role = 'client'
      and m.status = 'active'
  );
$$;

-- 2. Lifecycle & Integrity Triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_brief_inputs_updated on public.brief_inputs;
create trigger trg_brief_inputs_updated before update on public.brief_inputs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_deliverables_updated on public.deliverables;
create trigger trg_deliverables_updated before update on public.deliverables
  for each row execute function public.set_updated_at();

drop trigger if exists trg_change_requests_updated on public.change_requests;
create trigger trg_change_requests_updated before update on public.change_requests
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user registers via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Auto-create owner_pro membership when a project is created
create or replace function public.handle_new_project_membership()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.project_memberships (project_id, user_id, role, status)
  values (new.id, new.owner_id, 'owner_pro', 'active')
  on conflict (project_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_project_owner_membership on public.projects;
create trigger trg_project_owner_membership
  after insert on public.projects
  for each row execute function public.handle_new_project_membership();

-- Prevent silent overwrite or deletion of locked/superseded brief versions
create or replace function public.protect_locked_brief_version()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' and old.state in ('locked', 'superseded') then
    raise exception 'Locked or superseded brief versions cannot be deleted.';
  end if;
  if tg_op = 'UPDATE' and old.state in ('locked', 'superseded') then
    -- Allow ONLY transitioning locked -> superseded when locking a newer amendment
    if old.state = 'locked' and new.state = 'superseded'
       and new.summary = old.summary
       and new.requirements = old.requirements
       and new.exclusions = old.exclusions then
      return new;
    end if;
    raise exception 'Locked or superseded brief versions are immutable. Create an amendment version instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_brief_version on public.brief_versions;
create trigger trg_protect_brief_version
  before update or delete on public.brief_versions
  for each row execute function public.protect_locked_brief_version();

-- Invalidate stale pending approvals if draft brief content changes
create or replace function public.invalidate_stale_brief_approvals()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.state in ('draft', 'pending_approval') and (
    new.summary is distinct from old.summary
    or new.requirements is distinct from old.requirements
    or new.exclusions is distinct from old.exclusions
    or new.included_revision_rounds is distinct from old.included_revision_rounds
  ) then
    update public.brief_approvals
    set invalidated_at = now()
    where brief_version_id = new.id and invalidated_at is null;
    new.state := 'draft';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_invalidate_stale_approvals on public.brief_versions;
create trigger trg_invalidate_stale_approvals
  before update on public.brief_versions
  for each row execute function public.invalidate_stale_brief_approvals();

-- Protect append-only audit events & approval records
create or replace function public.prevent_record_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Protected historical record (%) cannot be modified or deleted.', tg_table_name;
end;
$$;

drop trigger if exists trg_audit_immutable on public.audit_events;
create trigger trg_audit_immutable
  before update or delete on public.audit_events
  for each row execute function public.prevent_record_mutation();

drop trigger if exists trg_approvals_no_delete on public.brief_approvals;
create trigger trg_approvals_no_delete
  before delete on public.brief_approvals
  for each row execute function public.prevent_record_mutation();

drop trigger if exists trg_decisions_immutable on public.scope_decisions;
create trigger trg_decisions_immutable
  before delete on public.scope_decisions
  for each row execute function public.prevent_record_mutation();

-- 3. Secure RPC: Accept Invitation (NO service-role key needed)
create or replace function public.accept_project_invitation(p_raw_token text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_inv public.project_invitations%rowtype;
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_hash text := encode(digest(p_raw_token, 'sha256'), 'hex');
begin
  if v_uid is null then
    raise exception 'Authentication required to accept an invitation.';
  end if;

  select * into v_inv
  from public.project_invitations
  where token_hash = v_hash
  for update;

  if not found then
    raise exception 'Invitation not found.';
  end if;
  if v_inv.status <> 'pending' then
    raise exception 'Invitation is no longer active (%).', v_inv.status;
  end if;
  if v_inv.expires_at < now() then
    update public.project_invitations set status = 'expired' where id = v_inv.id;
    raise exception 'Invitation has expired.';
  end if;
  if lower(v_inv.invited_email) <> v_email then
    raise exception 'Signed-in email does not match the invitation email.';
  end if;

  update public.project_invitations
  set status = 'accepted', accepted_by = v_uid, accepted_at = now()
  where id = v_inv.id;

  insert into public.project_memberships (project_id, user_id, role, status, invited_by)
  values (v_inv.project_id, v_uid, 'client', 'active', v_inv.invited_by)
  on conflict (project_id, user_id)
  do update set status = 'active', removed_at = null;

  update public.projects
  set status = case when status = 'draft' then 'briefing' else status end
  where id = v_inv.project_id;

  insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
  values (v_inv.project_id, v_uid, 'invite', 'project_invitation', v_inv.id, 'Client accepted the invitation and joined the project.');

  return v_inv.project_id;
end;
$$;

grant execute on function public.accept_project_invitation(text) to authenticated;

-- 4. Enable RLS on EVERY exposed table
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_memberships enable row level security;
alter table public.project_invitations enable row level security;
alter table public.brief_inputs enable row level security;
alter table public.brief_versions enable row level security;
alter table public.brief_approvals enable row level security;
alter table public.clarification_threads enable row level security;
alter table public.clarification_messages enable row level security;
alter table public.deliverables enable row level security;
alter table public.deliverable_versions enable row level security;
alter table public.feedback_items enable row level security;
alter table public.change_requests enable row level security;
alter table public.scope_assessments enable row level security;
alter table public.scope_decisions enable row level security;
alter table public.final_deliveries enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;

-- 5. Least-Privilege RLS Policies

-- profiles: read own or co-member's profile; update only own
create policy profiles_select_self_or_comember on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1
      from public.project_memberships m1
      join public.project_memberships m2 on m1.project_id = m2.project_id
      where m1.user_id = auth.uid() and m1.status = 'active'
        and m2.user_id = profiles.id and m2.status = 'active'
    )
  );
create policy profiles_update_self on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- projects: read only by active members; insert by owner_id = auth.uid(); update by owner_pro only
create policy projects_select_members on public.projects
  for select using (public.has_active_membership(id));
create policy projects_insert_owner on public.projects
  for insert with check (owner_id = auth.uid());
create policy projects_update_owner on public.projects
  for update using (public.is_project_owner_pro(id)) with check (public.is_project_owner_pro(id));

-- project_memberships: read by active members; ONLY owner_pro may remove/update (no self-promotion!)
create policy memberships_select_members on public.project_memberships
  for select using (public.has_active_membership(project_id));
create policy memberships_update_owner on public.project_memberships
  for update using (public.is_project_owner_pro(project_id) and role = 'client')
  with check (public.is_project_owner_pro(project_id) and role = 'client');

-- project_invitations: managed only by owner_pro (pending invites grant NO project read access)
create policy invitations_owner_select on public.project_invitations
  for select using (public.is_project_owner_pro(project_id));
create policy invitations_owner_insert on public.project_invitations
  for insert with check (public.is_project_owner_pro(project_id) and invited_by = auth.uid());
create policy invitations_owner_update on public.project_invitations
  for update using (public.is_project_owner_pro(project_id)) with check (public.is_project_owner_pro(project_id));

-- brief_inputs: active members read/add; author updates/deletes own before lock
create policy brief_inputs_select on public.brief_inputs
  for select using (public.has_active_membership(project_id));
create policy brief_inputs_insert on public.brief_inputs
  for insert with check (public.has_active_membership(project_id) and author_id = auth.uid());
create policy brief_inputs_update_author on public.brief_inputs
  for update using (public.has_active_membership(project_id) and author_id = auth.uid())
  with check (public.has_active_membership(project_id) and author_id = auth.uid());
create policy brief_inputs_delete_author on public.brief_inputs
  for delete using (public.has_active_membership(project_id) and author_id = auth.uid());

-- brief_versions: active members read & edit draft versions; locked versions guarded by trigger
create policy brief_versions_select on public.brief_versions
  for select using (public.has_active_membership(project_id));
create policy brief_versions_insert on public.brief_versions
  for insert with check (public.has_active_membership(project_id) and created_by = auth.uid() and state = 'draft');
create policy brief_versions_update on public.brief_versions
  for update using (public.has_active_membership(project_id) and state in ('draft', 'pending_approval'))
  with check (public.has_active_membership(project_id));

-- brief_approvals: active members read; insert ONLY as self matching real role
create policy brief_approvals_select on public.brief_approvals
  for select using (public.has_active_membership(project_id));
create policy brief_approvals_insert_self on public.brief_approvals
  for insert with check (
    approver_id = auth.uid()
    and (
      (approver_role = 'owner_pro' and public.is_project_owner_pro(project_id))
      or (approver_role = 'client' and public.is_project_client(project_id))
    )
  );

-- clarifications
create policy clar_threads_select on public.clarification_threads
  for select using (public.has_active_membership(project_id));
create policy clar_threads_insert on public.clarification_threads
  for insert with check (public.has_active_membership(project_id) and created_by = auth.uid());
create policy clar_threads_update on public.clarification_threads
  for update using (public.has_active_membership(project_id))
  with check (public.has_active_membership(project_id));

create policy clar_messages_select on public.clarification_messages
  for select using (public.has_active_membership(project_id));
create policy clar_messages_insert on public.clarification_messages
  for insert with check (public.has_active_membership(project_id) and author_id = auth.uid());

-- deliverables & versions: read by active members; upload/create by owner_pro only; client can approve status
create policy deliverables_select on public.deliverables
  for select using (public.has_active_membership(project_id));
create policy deliverables_insert_pro on public.deliverables
  for insert with check (public.is_project_owner_pro(project_id) and created_by = auth.uid());
create policy deliverables_update_members on public.deliverables
  for update using (public.has_active_membership(project_id))
  with check (public.has_active_membership(project_id));

create policy deliv_versions_select on public.deliverable_versions
  for select using (public.has_active_membership(project_id));
create policy deliv_versions_insert_pro on public.deliverable_versions
  for insert with check (public.is_project_owner_pro(project_id) and uploaded_by = auth.uid());

-- feedback_items
create policy feedback_select on public.feedback_items
  for select using (public.has_active_membership(project_id));
create policy feedback_insert on public.feedback_items
  for insert with check (public.has_active_membership(project_id) and author_id = auth.uid());
create policy feedback_update on public.feedback_items
  for update using (public.has_active_membership(project_id))
  with check (public.has_active_membership(project_id));

-- change_requests
create policy change_req_select on public.change_requests
  for select using (public.has_active_membership(project_id));
create policy change_req_insert on public.change_requests
  for insert with check (public.has_active_membership(project_id) and submitted_by = auth.uid());
create policy change_req_update on public.change_requests
  for update using (public.has_active_membership(project_id))
  with check (public.has_active_membership(project_id));

-- scope_assessments: members read after pro review (pro always reads); only owner_pro updates pro review fields
create policy assessments_select on public.scope_assessments
  for select using (
    public.is_project_owner_pro(project_id)
    or (public.is_project_client(project_id) and pro_reviewed_at is not null)
  );
create policy assessments_insert_member on public.scope_assessments
  for insert with check (public.has_active_membership(project_id));
create policy assessments_update_pro on public.scope_assessments
  for update using (public.is_project_owner_pro(project_id))
  with check (public.is_project_owner_pro(project_id));

-- scope_decisions: read by members; insert ONLY as self matching real role
create policy decisions_select on public.scope_decisions
  for select using (public.has_active_membership(project_id));
create policy decisions_insert_self on public.scope_decisions
  for insert with check (
    decider_id = auth.uid()
    and (
      (decider_role = 'owner_pro' and public.is_project_owner_pro(project_id))
      or (decider_role = 'client' and public.is_project_client(project_id))
    )
  );

-- final_deliveries
create policy final_delivery_select on public.final_deliveries
  for select using (public.has_active_membership(project_id));
create policy final_delivery_insert_pro on public.final_deliveries
  for insert with check (public.is_project_owner_pro(project_id) and submitted_by = auth.uid());
create policy final_delivery_accept_client on public.final_deliveries
  for update using (public.is_project_client(project_id) and accepted_at is null)
  with check (public.is_project_client(project_id) and accepted_by = auth.uid());

-- notifications: strictly recipient-only read & mark-read
create policy notifications_select_self on public.notifications
  for select using (recipient_id = auth.uid());
create policy notifications_update_self on public.notifications
  for update using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- audit_events: read by active members; insert by active members as self; NO update/delete allowed
create policy audit_select_members on public.audit_events
  for select using (public.has_active_membership(project_id));
create policy audit_insert_self on public.audit_events
  for insert with check (public.has_active_membership(project_id) and actor_id = auth.uid());
