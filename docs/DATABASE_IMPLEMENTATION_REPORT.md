# Database Implementation Report

> **Spec Source Note:** `FINAL_DATABASE_SPECIFICATION.md` was not present in the repository at Prompt 4 start. Schema implements the complete approved model derived from `docs/stage-1/06-design-review-and-open-questions.md` and Prompt 4 requirements.

## Migration Files (Version-Controlled)
1. `supabase/migrations/20261229000100_core_schema.sql` — Enums, tables, foreign keys, CHECK constraints, unique constraints, and authorization/query indexes.
2. `supabase/migrations/20261229000200_rls_and_integrity.sql` — Security-definer helper functions, lifecycle/immutability triggers, `accept_project_invitation` RPC, RLS enablement, and least-privilege policies on all 18 tables.
3. `supabase/migrations/20261229000300_storage_buckets.sql` — 3 private buckets (`project-references`, `project-voice-notes`, `project-deliverables`), MIME allowlists, size limits, and membership-based `storage.objects` policies.

## Implemented Tables (18)
`profiles`, `projects`, `project_memberships`, `project_invitations`, `brief_inputs`, `brief_versions`, `brief_approvals`, `clarification_threads`, `clarification_messages`, `deliverables`, `deliverable_versions`, `feedback_items`, `change_requests`, `scope_assessments`, `scope_decisions`, `final_deliveries`, `notifications`, `audit_events`.

## Key Integrity Guarantees
- **Project-level roles:** Roles live on `project_memberships (project_id, user_id, role, status)` — a user can be `owner_pro` on Project A and `client` on Project B.
- **Immutable baselines:** `trg_protect_brief_version` blocks UPDATE/DELETE of `locked` or `superseded` versions (except `locked → superseded` when locking an amendment with unchanged content).
- **Stale approval invalidation:** Editing a draft brief triggers `trg_invalidate_stale_brief_approvals`, setting `invalidated_at = now()` and resetting state to `draft`.
- **Append-only audit & approvals:** `trg_audit_immutable` blocks UPDATE/DELETE on `audit_events`; `trg_approvals_no_delete` and `trg_decisions_immutable` block deletion of approvals and decisions.
- **Correction vs. revision cap:** CHECK constraint guarantees `correction` always has `round_number IS NULL`, while `included_revision` requires `round_number >= 1`.
- **Override rationale required:** CHECK constraint on `scope_assessments` requires non-empty `pro_override_reason` whenever `pro_classification <> classification`.

## TypeScript Types
- Mirrored cleanly in `src/types/database.types.ts` (to be replaced with live generated types via `npx supabase gen types typescript ...` after pushing migrations).

## Push Status
- **Not yet applied to remote database** (`pumbobswmahtnlstrifu`) because local Supabase CLI is not authenticated.
