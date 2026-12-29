# Project Workflow Implementation

- **Supabase adapter:** `supabaseProjectService` in `src/services/supabase-services.ts`.
- **Lifecycle:** `draft → briefing → clarification_needed → pending_brief_approval → in_progress → in_review → revision_requested → final_review → completed → archived`.
- **Ownership & membership:** `owner_id = auth.uid()` creates project; `trg_project_owner_membership` auto-inserts `owner_pro` row into `project_memberships`.
- **Final completion:** `accept_final_delivery(p_project_id)` RPC enforces client-only acceptance, stamps `accepted_at`, marks project `completed`, and appends audit record.
- **Activation switch:** Set `NEXT_PUBLIC_DATA_MODE=supabase` in `.env.local` after running `npx supabase db push`.
