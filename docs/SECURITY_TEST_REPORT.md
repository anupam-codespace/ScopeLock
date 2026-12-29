# Security Test Report

> **Honest Execution Status:** Automated **live multi-account RLS & storage tests have NOT been executed yet** because the remote Supabase project (`pumbobswmahtnlstrifu`) does not have migrations pushed (`GET /rest/v1/projects` → `HTTP 404`) and the local Supabase CLI is not logged in.

## Verified Checks (Executed)
- **Live Supabase reachability:** `GET https://pumbobswmahtnlstrifu.supabase.co/auth/v1/health` → `HTTP 200` (`GoTrue v2.200.0`).
- **Remote schema probe:** `GET /rest/v1/projects` → `HTTP 404` (confirmed empty/unmigrated table; nothing overwritten).
- **Zero service-role / secret keys in repo:** Verified no `service_role`, `SUPABASE_SECRET_KEY`, or DB password appears anywhere in source files or `.env.local`.
- **Gitignore protection:** Verified `.env*` (`!.env.example`) is active in `.gitignore`.
- **Static security design review (migrations & API routes):**
  - RLS enabled on all 18 exposed tables.
  - All `SECURITY DEFINER` helpers lock `search_path = public, pg_temp`.
  - No `USING (true)` policies anywhere.
  - Pending invitations grant zero project read access.
  - `project_memberships` UPDATE restricts `owner_pro` to `client` rows (prevents self-promotion).
  - `brief_approvals` & `scope_decisions` verify `approver_id`/`decider_id = auth.uid()` AND actual membership role.
  - `audit_events` blocks UPDATE/DELETE via trigger.
  - Locked `brief_versions` block content edits & deletion via trigger.
  - `/api/storage/signed-url` validates bucket allowlist, blocks `..` / leading `/`, verifies UUID prefix + active membership, and issues 300s signed URLs.
  - `/auth/callback` blocks open redirects (allows relative same-origin paths only).

## Required Live Tests After `npx supabase db push`
Execute with 3 separate Auth accounts (`proA`, `clientA`, `unrelatedB`) before production:
1. `unrelatedB` cannot SELECT/UPDATE `proA`'s project, briefs, deliverables, or signed URLs.
2. `clientA` cannot INSERT deliverables, upload to `project-deliverables`, create invitations, or read `scope_assessments` before `pro_reviewed_at`.
3. `clientA` cannot UPDATE their own `project_memberships.role` to `owner_pro`.
4. Pending invite token does NOT grant project read access until `accept_project_invitation` succeeds with matching email.
5. Removed member (`status = 'removed'`) immediately loses SELECT access to project tables and private storage.
6. Direct UPDATE/DELETE on locked `brief_versions` or `audit_events` raises PostgreSQL exception.
7. Submitting oversized (>25 MB / >100 MB) or disallowed MIME types (e.g., `text/html`, `.exe`) is rejected by Supabase Storage.
