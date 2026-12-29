# Scope Change Workflow (Prompt 5 — Human Review Only)

- **No fake AI:** In `NEXT_PUBLIC_DATA_MODE=supabase`, change requests start in `pro_review` with **zero** fabricated AI reasoning, fake confidence scores, or automatic extra-scope classification. Real Sarvam 105B integration belongs to Prompt 6.
- **Baseline pinning:** Every `change_requests` row pins to the exact `pinned_baseline_version_id`.
- **Classification & Override:** `scope_assessments` stores human-reviewed classification (`correction`, `included_revision`, `additional_deliverable`, `timeline_change`, `format_change`, `unclear`). CHECK constraint requires `pro_override_reason` whenever overriding an AI suggestion.
- **Dual Decisions:** `record_scope_decision` RPC records each member's explicit choice (`needs_alignment` on conflict; `approved_included`, `declined`, `needs_clarification`, or `amendment_pending` on match).
- **Amendment Lock:** `lock_scope_amendment` RPC creates a new immutable `brief_versions` row (`v1.x`), transitions old baseline `locked → superseded`, updates `projects.active_baseline_version_id`, adds a deliverable row, and logs audit history atomically.
