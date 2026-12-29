# Workflow Test Report

> **Honest Execution Status:** Live end-to-end Supabase tests **could not be executed** in this session because `npx supabase login` is unauthenticated and migrations `001–004` are not yet pushed to `pumbobswmahtnlstrifu` (`GET /rest/v1/projects` → `HTTP 404`).

## Executed Checks
- `npm run typecheck` (`tsc --noEmit`): verified cleanly across all 28 pages, 5 API routes, middleware, mock adapters, and full Supabase workflow adapters.
- `npm run build` (`next build`): verified cleanly across all routes.
- Zero service-role keys, zero fake AI calls inside `supabase-services.ts` / `disabledSarvamAiService`.

## Test Matrix Pending Owner `npx supabase db push`
1. Create project → verify `owner_pro` row auto-created in `project_memberships`.
2. Create invite → verify only SHA-256 hash stored, raw token returned once.
3. Accept invite with wrong email → verify rejection; accept with matching email → verify `client` membership created & token cannot be reused.
4. Unrelated user tries reading project / deliverables / signed URL → verify `403` / empty RLS result.
5. Edit brief draft after 1/2 approval → verify pending approval invalidated (`invalidated_at IS NOT NULL`).
6. Dual-approve brief → verify atomic `v1.0 LOCKED` + deliverable seeding; attempt direct UPDATE → verify trigger exception.
7. Log `correction` vs `included_revision` → verify `round_number IS NULL` vs `>= 1`.
8. Submit change request → verify NO fake AI assessment attached, `pro_review` starts cleanly, conflicting decisions trigger `needs_alignment`, matching `approve_amendment` locks `v1.1` & supersedes `v1.0`.
9. Attempt UPDATE/DELETE on `audit_events` → verify trigger exception.
10. Client accepts final delivery → verify `completed` status and immutable audit entry.
