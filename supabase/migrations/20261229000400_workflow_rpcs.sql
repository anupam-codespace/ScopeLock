-- ScopeLock Additive Migration 004: Atomic Core Workflow RPCs
-- Keeps multi-table mutations transactional without exposing a service-role key.
-- Strictly enforces auth.uid() and public.project_memberships authorization.

-- 1. Create Invitation (stores SHA-256 hash only; returns raw token ONCE to owner_pro)
create or replace function public.create_project_invitation(
  p_project_id uuid,
  p_email text,
  p_name text,
  p_first_step text default 'submit_brief',
  p_note text default null
)
returns table (
  invitation_id uuid,
  raw_token text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_raw text;
  v_hash text;
  v_inv_id uuid;
  v_exp timestamptz := now() + interval '7 days';
  v_title text;
begin
  if v_uid is null or not public.is_project_owner_pro(p_project_id) then
    raise exception 'Only the project owner can create invitations.';
  end if;

  if p_first_step not in ('submit_brief', 'review_brief') then
    raise exception 'Invalid first_step value.';
  end if;

  -- Revoke previous pending invites on the same project
  update public.project_invitations
  set status = 'revoked'
  where project_id = p_project_id and status = 'pending';

  v_raw := encode(gen_random_bytes(24), 'hex');
  v_hash := encode(digest(v_raw, 'sha256'), 'hex');

  insert into public.project_invitations (
    project_id, invited_by, invited_email, invited_name, token_hash, first_step, note, status, expires_at
  )
  values (
    p_project_id, v_uid, lower(trim(p_email)), trim(p_name), v_hash, p_first_step, p_note, 'pending', v_exp
  )
  returning id into v_inv_id;

  update public.projects
  set status = case when status = 'draft' then 'briefing' else status end
  where id = p_project_id
  returning title into v_title;

  insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
  values (p_project_id, v_uid, 'invite', 'project_invitation', v_inv_id, format('Created invitation for %s.', trim(p_name)));

  return query select v_inv_id, v_raw, v_exp;
end;
$$;

grant execute on function public.create_project_invitation(uuid, text, text, text, text) to authenticated;

-- 2. Atomic Brief Approval & Auto-Lock on 2/2 Signatures
create or replace function public.approve_brief_version(
  p_brief_version_id uuid,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_bv public.brief_versions%rowtype;
  v_role public.membership_role;
  v_has_pro boolean;
  v_has_client boolean;
  v_hash text;
  v_other_id uuid;
  v_proj_title text;
  v_req jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_bv
  from public.brief_versions
  where id = p_brief_version_id
  for update;

  if not found then
    raise exception 'Brief version not found.';
  end if;

  if v_bv.state not in ('draft', 'pending_approval') then
    raise exception 'This brief version cannot be approved (state: %).', v_bv.state;
  end if;

  select m.role into v_role
  from public.project_memberships m
  where m.project_id = v_bv.project_id and m.user_id = v_uid and m.status = 'active';

  if v_role is null then
    raise exception 'Active project membership required to approve.';
  end if;

  insert into public.brief_approvals (project_id, brief_version_id, approver_id, approver_role, note)
  values (v_bv.project_id, v_bv.id, v_uid, v_role, p_note)
  on conflict (brief_version_id, approver_id) do nothing;

  select
    exists (
      select 1 from public.brief_approvals
      where brief_version_id = v_bv.id and approver_role = 'owner_pro' and invalidated_at is null
    ),
    exists (
      select 1 from public.brief_approvals
      where brief_version_id = v_bv.id and approver_role = 'client' and invalidated_at is null
    )
  into v_has_pro, v_has_client;

  select title into v_proj_title from public.projects where id = v_bv.project_id;
  select m.user_id into v_other_id
  from public.project_memberships m
  where m.project_id = v_bv.project_id and m.user_id <> v_uid and m.status = 'active'
  limit 1;

  if v_has_pro and v_has_client then
    v_hash := upper(substring(encode(digest(v_bv.summary || v_bv.requirements::text, 'sha256'), 'hex') from 1 for 8));

    update public.brief_versions
    set state = 'locked', version_label = 'v1.0', content_hash = v_hash, locked_at = now()
    where id = v_bv.id;

    update public.projects
    set active_baseline_version_id = v_bv.id, status = 'in_progress'
    where id = v_bv.project_id;

    -- Seed placeholder deliverables from baseline deliverable requirements if none exist
    if not exists (select 1 from public.deliverables where project_id = v_bv.project_id) then
      for v_req in select * from jsonb_array_elements(v_bv.requirements)
      loop
        if (v_req ->> 'category') = 'deliverable' then
          insert into public.deliverables (project_id, linked_req_id, title, description, format_spec, created_by)
          values (
            v_bv.project_id,
            v_req ->> 'id',
            coalesce(v_req ->> 'title', 'Deliverable'),
            coalesce(v_req ->> 'description', ''),
            coalesce(v_req ->> 'formatSpec', ''),
            v_uid
          );
        end if;
      end loop;
    end if;

    insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
    values (v_bv.project_id, v_uid, 'approval', 'brief_version', v_bv.id, format('Both parties approved. Locked Baseline v1.0 (%s).', v_hash));

    if v_other_id is not null then
      insert into public.notifications (recipient_id, project_id, category, title, body, target_href)
      values (
        v_other_id, v_bv.project_id, 'approvals',
        'Baseline v1.0 is now locked',
        format('Both approvals are recorded for %s.', v_proj_title),
        format('/projects/%s/scope', v_bv.project_id)
      );
    end if;

    return 'locked';
  else
    update public.brief_versions set state = 'pending_approval' where id = v_bv.id;
    update public.projects set status = 'pending_brief_approval' where id = v_bv.project_id;

    insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
    values (v_bv.project_id, v_uid, 'approval', 'brief_version', v_bv.id, format('Approved brief %s (1 of 2 signatures).', v_bv.version_label));

    if v_other_id is not null then
      insert into public.notifications (recipient_id, project_id, category, title, body, target_href)
      values (
        v_other_id, v_bv.project_id, 'approvals',
        format('Approval needed on brief %s', v_bv.version_label),
        format('Your sign-off is needed to lock Baseline v1.0 for %s.', v_proj_title),
        format('/projects/%s/brief/approve', v_bv.project_id)
      );
    end if;

    return 'pending_approval';
  end if;
end;
$$;

grant execute on function public.approve_brief_version(uuid, text) to authenticated;

-- 3. Atomic Dual-Party Scope Decision Recording
create or replace function public.record_scope_decision(
  p_change_request_id uuid,
  p_decision public.decision_choice,
  p_note text default null
)
returns public.change_request_status
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_cr public.change_requests%rowtype;
  v_role public.membership_role;
  v_pro_dec public.decision_choice;
  v_cli_dec public.decision_choice;
  v_next_status public.change_request_status := 'awaiting_decisions';
begin
  select * into v_cr from public.change_requests where id = p_change_request_id for update;
  if not found then raise exception 'Change request not found.'; end if;

  select role into v_role from public.project_memberships
  where project_id = v_cr.project_id and user_id = v_uid and status = 'active';
  if v_role is null then raise exception 'Active membership required.'; end if;

  if v_cr.status in ('amendment_locked', 'declined', 'approved_included') then
    raise exception 'Decision already finalized for %.', v_cr.code;
  end if;

  insert into public.scope_decisions (
    project_id, change_request_id, decider_id, decider_role, decision, note, baseline_version_id
  )
  values (
    v_cr.project_id, v_cr.id, v_uid, v_role, p_decision, p_note, v_cr.pinned_baseline_version_id
  )
  on conflict (change_request_id, decider_id)
  do update set decision = excluded.decision, note = excluded.note, decided_at = now();

  select decision into v_pro_dec from public.scope_decisions where change_request_id = v_cr.id and decider_role = 'owner_pro';
  select decision into v_cli_dec from public.scope_decisions where change_request_id = v_cr.id and decider_role = 'client';

  if v_pro_dec is not null and v_cli_dec is not null then
    if v_pro_dec <> v_cli_dec then
      v_next_status := 'needs_alignment';
    elsif v_pro_dec = 'approve_included' then
      v_next_status := 'approved_included';
    elsif v_pro_dec = 'decline' then
      v_next_status := 'declined';
    elsif v_pro_dec = 'defer_clarification' then
      v_next_status := 'needs_clarification';
    else
      v_next_status := 'amendment_pending';
    end if;
  end if;

  update public.change_requests set status = v_next_status where id = v_cr.id;

  insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
  values (v_cr.project_id, v_uid, 'change_request', 'change_request', v_cr.id, format('Recorded decision (%s) on %s.', p_decision, v_cr.code));

  return v_next_status;
end;
$$;

grant execute on function public.record_scope_decision(uuid, public.decision_choice, text) to authenticated;

-- 4. Atomic Scope Amendment Lock (creates new immutable brief_version, supersedes old)
create or replace function public.lock_scope_amendment(p_change_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_cr public.change_requests%rowtype;
  v_old public.brief_versions%rowtype;
  v_new_id uuid;
  v_new_label text;
  v_next_minor integer;
  v_new_reqs jsonb;
  v_hash text;
begin
  select * into v_cr from public.change_requests where id = p_change_request_id for update;
  if not found then raise exception 'Change request not found.'; end if;
  if not public.is_project_owner_pro(v_cr.project_id) then
    raise exception 'Only the project owner can finalize an agreed amendment version.';
  end if;
  if v_cr.status <> 'amendment_pending' then
    raise exception 'Both parties must approve as an amendment before locking.';
  end if;

  select * into v_old from public.brief_versions where id = v_cr.pinned_baseline_version_id for update;
  select count(*) + 1 into v_next_minor from public.brief_versions where project_id = v_cr.project_id and state in ('locked', 'superseded');
  v_new_label := format('v1.%s', v_next_minor - 1);

  v_new_reqs := v_old.requirements || jsonb_build_array(
    jsonb_build_object(
      'id', format('REQ-%s', v_cr.code),
      'category', 'deliverable',
      'title', v_cr.title,
      'description', v_cr.description,
      'sourceLabel', format('%s Approved Amendment', v_cr.code)
    )
  );
  v_hash := upper(substring(encode(digest(v_new_label || v_cr.title, 'sha256'), 'hex') from 1 for 8));

  update public.brief_versions set state = 'superseded' where id = v_old.id;

  insert into public.brief_versions (
    project_id, created_by, version_label, state, summary, requirements, exclusions, milestones,
    included_revision_rounds, ai_generated, parent_version_id, linked_change_request_id, content_hash, locked_at
  )
  values (
    v_cr.project_id, v_uid, v_new_label, 'locked',
    v_old.summary || format(' Amended via %s: %s.', v_cr.code, v_cr.title),
    v_new_reqs, v_old.exclusions, v_old.milestones, v_old.included_revision_rounds,
    false, v_old.id, v_cr.id, v_hash, now()
  )
  returning id into v_new_id;

  update public.projects
  set active_baseline_version_id = v_new_id,
      target_due_date = coalesce(v_cr.requested_due_date, target_due_date)
  where id = v_cr.project_id;

  update public.change_requests set status = 'amendment_locked' where id = v_cr.id;

  insert into public.deliverables (project_id, linked_req_id, title, description, format_spec, due_date, created_by)
  values (v_cr.project_id, format('REQ-%s', v_cr.code), v_cr.title, v_cr.description, 'Per approved amendment', v_cr.requested_due_date, v_uid);

  insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
  values (v_cr.project_id, v_uid, 'approval', 'brief_version', v_new_id, format('Locked amended Baseline %s from %s.', v_new_label, v_cr.code));

  return v_new_id;
end;
$$;

grant execute on function public.lock_scope_amendment(uuid) to authenticated;

-- 5. Atomic Client Final Delivery Acceptance
create or replace function public.accept_final_delivery(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_project_client(p_project_id) then
    raise exception 'Only the project client can accept final delivery.';
  end if;

  update public.final_deliveries
  set accepted_by = v_uid, accepted_at = now()
  where project_id = p_project_id and accepted_at is null;

  if not found then
    raise exception 'No pending final delivery found for this project.';
  end if;

  update public.projects set status = 'completed' where id = p_project_id;

  insert into public.audit_events (project_id, actor_id, event_type, entity_type, entity_id, summary)
  values (p_project_id, v_uid, 'delivery', 'project', p_project_id, 'Accepted final delivery and completed the project.');
end;
$$;

grant execute on function public.accept_final_delivery(uuid) to authenticated;
