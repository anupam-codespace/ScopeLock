# Brief & Approval Workflow

- **Inputs:** `brief_inputs` stores typed Tiptap sections, voice-note metadata, reference files, and reference URLs with author attribution.
- **Versioning:** `brief_versions` holds structured `REQ-XX` requirements, exclusions, milestones, and `included_revision_rounds`.
- **Stale approval guard:** `trg_invalidate_stale_brief_approvals` invalidates pending approvals and reverts state to `draft` whenever brief content changes.
- **Dual approval & immutable lock:** `approve_brief_version(p_brief_version_id, p_note)` RPC records `approver_id = auth.uid()` matching actual membership role; on `2/2` approvals it atomically sets `v1.0 LOCKED`, generates content hash, sets `projects.active_baseline_version_id`, seeds deliverable placeholders, writes audit log, and notifies partner.
- **Immutability:** `trg_protect_brief_version` rejects UPDATE/DELETE of locked or superseded versions.
- **AI note:** In `NEXT_PUBLIC_DATA_MODE=supabase`, `disabledSarvamAiService` explicitly refuses fake brief structuring until Prompt 6.
