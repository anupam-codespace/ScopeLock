# RLS Policy Reference

All 18 exposed `public` tables have `ENABLE ROW LEVEL SECURITY`. No table uses an open `USING (true)` policy.

## Helper Functions (`SECURITY DEFINER`, `search_path = public, pg_temp`)
- `has_active_membership(project_id)` — active `owner_pro` or `client` row for `auth.uid()`.
- `is_project_owner_pro(project_id)` — active `owner_pro` row for `auth.uid()`.
- `is_project_client(project_id)` — active `client` row for `auth.uid()`.

## Policy Summary
| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | Self or active co-member | Trigger only | Self (`id = auth.uid()`) | Cascade |
| `projects` | Active member | `owner_id = auth.uid()` | `owner_pro` only | Denied |
| `project_memberships` | Active member | Trigger / `accept_project_invitation` RPC only | `owner_pro` (on `client` rows only — no self-promotion!) | Denied |
| `project_invitations` | `owner_pro` only | `owner_pro` + `invited_by = auth.uid()` | `owner_pro` only | Denied |
| `brief_inputs` | Active member | Active member (`author_id = auth.uid()`) | Author only | Author only |
| `brief_versions` | Active member | Active member (`state = 'draft'`) | Active member while `draft`/`pending_approval` (locked immutable via trigger) | Blocked if locked/superseded |
| `brief_approvals` | Active member | Self matching actual role (`owner_pro`/`client`) | Denied (trigger invalidates on draft edit) | Blocked by trigger |
| `clarification_threads` / `messages` | Active member | Active member (`created_by`/`author_id = auth.uid()`) | Thread active member | Denied |
| `deliverables` | Active member | `owner_pro` only | Active member | Denied |
| `deliverable_versions` | Active member | `owner_pro` only | Denied | Denied |
| `feedback_items` | Active member | Active member (`author_id = auth.uid()`) | Active member | Denied |
| `change_requests` | Active member | Active member (`submitted_by = auth.uid()`) | Active member | Denied |
| `scope_assessments` | `owner_pro` always; `client` only after `pro_reviewed_at IS NOT NULL` | Active member | `owner_pro` only | Denied |
| `scope_decisions` | Active member | Self matching actual role | Denied | Blocked by trigger |
| `final_deliveries` | Active member | `owner_pro` only | `client` accepting (`accepted_by = auth.uid()`) | Denied |
| `notifications` | `recipient_id = auth.uid()` | Server / trigger | `recipient_id = auth.uid()` | Denied |
| `audit_events` | Active member | Active member (`actor_id = auth.uid()`) | Blocked by trigger | Blocked by trigger |
