# 06 — Design Review Report, Conceptual Architecture & Open Questions

> **Stage 1 Gate Document** · Design-only review package. **Stop here for explicit approval** before scaffolding Next.js, installing packages, creating database tables, provisioning Supabase, or configuring APIs.

---

## 1. Repository Inspection Finding

When Stage 1 began, `/Users/anupamsaha/Desktop/Hacathon/ScopeLock` contained only an initialized `.git` directory (`0` commits, **no existing `docs/` folder**).
- Therefore, all Stage 1 specifications derive from:
  1. Your Stage 1 prompt specification and visual/functional UX instructions.
  2. The two attached ScopeLock dashboard reference mockups (`media_1798547692583_1637ccdb.jpg` and `media_1798547692601_6b2a860a.jpg`).
- If you have external PRD docs, brand guidelines, Sarvam API quota docs, or legal policies stored elsewhere, please add them to `docs/` before approving Stage 2.

---

## 2. Conceptual Data & Architecture Contract (No SQL / No Provisioning)

This is the minimum conceptual model required to support all 32 screens, immutable baselines, live KPI derivation, and auditability when Stage 2 begins:

### Core Entities (Conceptual)
- `UserProfile` — id, role (`pro` | `client`), display_name, avatar, timezone, default_voice_lang, notification_prefs, onboarding_completed.
- `Project` — id, owner_pro_id, title, type, description, status (lifecycle enum), cover_meta, target_due_date, included_revision_rounds, active_baseline_version_id, created_at, archived_at.
- `ProjectParticipant` — project_id, user_id, role (`pro` | `client`), joined_at.
- `ProjectInvitation` — id, project_id, invited_email, invited_name, token_hash, status (`pending` | `accepted` | `declined` | `revoked` | `expired`), expires_at, created_by.
- `BriefInput` — id, project_id, author_id, kind (`text_section` | `voice_note` | `reference_file` | `reference_link`), storage_ref, content, language, transcript_status (`none` | `processing` | `needs_review` | `reviewed` | `failed`), transcript_segments, reviewed_at.
- `BriefVersion` — id, project_id, version_label (`v0.1`, `v1.0`, `v1.1`), state (`draft` | `pending_approval` | `locked` | `superseded`), structured_requirements[] (stable `REQ-XX` IDs + source pointers), exclusions[], milestones[], revision_cap, ai_generated_flag, parent_version_id, content_hash, created_at.
- `ApprovalSignature` — id, entity_type (`brief_version` | `change_decision` | `amendment` | `final_delivery`), entity_id, version_ref, signer_id, signer_role, decision, note, signed_at, invalidated_at (when draft changes before 2/2).
- `ClarificationThread` & `ClarificationMessage` — id, project_id, linked_req_id (or linked_change_request_id), status (`open` | `resolved`), question, resolution_summary, resolved_by.
- `Deliverable` & `DeliverableVersion` — id, project_id, linked_req_id, title, status (`pending_upload` | `in_review` | `correction_open` | `revision_open` | `approved`), version_number, file_ref / external_url, upload_note, uploaded_by, due_date.
- `FeedbackItem` / `RevisionRound` — id, deliverable_id, deliverable_version_id, author_id, kind (`correction` | `included_revision`), round_number (nullable for `correction`), status (`open` | `addressed` | `verified`), body, linked_change_request_id.
- `ChangeRequest` — id, project_id, pinned_baseline_version_id, submitted_by, logged_on_behalf_flag, title, description, voice_note_ref, attachments[], affected_req_ids[], requested_due_date, status.
- `AIAssessment` — id, change_request_id, baseline_version_id, model_name (`sarvam-105b`), classification (6-way enum), cited_req_ids[], rationale_bullets[], overlapping_points[], delta_points[], missing_info[], confidence_signal, created_at, pro_override_classification, pro_override_reason, pro_reviewed_at.
- `FinalDelivery` — id, project_id, baseline_version_id, handover_notes, deliverable_snapshot_ids[], submitted_at, accepted_at, accepted_by.
- `Notification` — id, recipient_id, project_id, kind, title, body, target_route, read_at, created_at.
- `AuditEvent` — append-only immutable log: id, project_id, actor_id, event_type, entity_type, entity_id, summary, metadata, created_at.

### Live Dashboard KPI Derivation Formulas (Zero Hardcoding)
- **Pro `Total Projects`:** `COUNT(projects where owner = me AND status != 'archived')`.
- **Pro `Pending Approvals`:** `COUNT(brief_versions pending my sign-off) + COUNT(change_requests pending decision) + COUNT(final_deliveries awaiting client)` (tooltip shows exact breakdown).
- **Pro `Open Revision Requests`:** `COUNT(feedback_items where status IN ('open') AND project active)`.
- **Pro `Completed Projects`:** `COUNT(projects where owner = me AND status = 'completed')`.
- **Client `Active Projects`:** `COUNT(participated projects where status NOT IN ('completed','archived'))`.
- **Client `Pending My Approval`:** distinct count of items requiring *this client's* sign-off (`SCR-20`, `SCR-29`, `SCR-30`, `SCR-31`).
- **Client `Deliverables to Review`:** `COUNT(deliverables where status = 'in_review' across client's projects)`.
- **Client `Open Change Requests`:** `COUNT(change_requests where status NOT IN ('closed','amended','declined') across client's projects)`.

---

## 3. Design Review Audit Against Stage 1 Criteria

| Requirement | Status | Evidence |
|---|---|---|
| Preserves deep navy sidebar, violet primary actions, warm ivory & white cards, rounded corners, restrained shadows, Lucide icons | **Pass** | [01-design-system-and-mockup-review.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/01-design-system-and-mockup-review.md) |
| Screenshots NOT used as backgrounds; no copied fake names/dates/stats | **Pass** | Explicit Keep/Refine/Remove audit + live KPI formulas |
| No generic AI chatbot interface or cartoon mascot | **Pass** | Ref B robot removed; AI lives inside structured `SCR-16`, `SCR-17`, `SCR-18`, `SCR-28` |
| Covers both Professional and Client experiences across all 22+ requested areas | **Pass** | 32 screens (`SCR-01`–`SCR-32`) in [02-screen-catalogue.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/02-screen-catalogue.md) |
| Every button, link, menu, tab & form documented with action, data, confirm, success/fail, roles | **Pass** | [03-interaction-catalogue.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/03-interaction-catalogue.md) |
| Complete 23-step creative journey + Mermaid workflow, state & sequence diagrams | **Pass** | [04-workflows-and-diagrams.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/04-workflows-and-diagrams.md) |
| Distinguishes revisions from scope changes with all 6 states + AI guardrails | **Pass** | Section 6 & 7 in `04-workflows-and-diagrams.md` + `ClassificationBadge` |
| Desktop, Tablet & Mobile layouts intentionally adapted (no shrunk desktop) | **Pass** | [05-component-specs-and-responsive.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/05-component-specs-and-responsive.md) |
| Loading, empty, error, success states & accessibility (WCAG AA contrast, keyboard, touch targets) | **Pass** | Documented in `01`, `02`, `05` |
| Stage 1 restriction respected (NO code, NO Next.js, NO installs, NO Supabase, NO APIs) | **Pass** | Only Markdown design files under `docs/stage-1/` created |
| Warmth, personality & human character (Section 12: warm canvas rhythm, editorial typography, palette-locked illustrations, friendly microcopy, microinteractions, zero clutter/emojis) | **Pass** | Section 7 in [01-design-system-and-mockup-review.md](file:///Users/anupamsaha/Desktop/Hacathon/ScopeLock/docs/stage-1/01-design-system-and-mockup-review.md), microcopy updates in `02`, AI tone rule in `04`, components & microinteractions in `05` |

---

## 4. Key Design Decisions Log

| ID | Decision | Rationale |
|---|---|---|
| `DEC-01` | Collapse hero banner on returning dashboards (`≥1` project) | Puts live KPIs and `Your Projects` above the fold on laptop screens (`1280×720`) while keeping Ref A/B visual warmth for first-run users. |
| `DEC-02` | Omit KPI trend arrows & sparklines in MVP | Prevents misleading/fake deltas (`↑ +0%`) when historical baseline snapshots do not exist yet. |
| `DEC-03` | Replace Ref B chatbot robot with Voice Brief Capture + Pending Review links | Matches the "no generic AI chatbot" rule and focuses AI strictly on real workflow jobs (Dictate & Scope Compare). |
| `DEC-04` | Separate `Correction` from `Included Revision` round counter | Ensures fixing a defect caused against the agreed brief never unfairly penalizes the client's included revision rounds. |
| `DEC-05` | Dual approval requires signing the exact same version ID; edits void stale sign-offs | Guarantees immutable baseline integrity and prevents race-condition disputes. |
| `DEC-06` | `Unclear Request` pauses decision recording until clarified | Prevents forced scope assumptions on vague messages. |
| `DEC-07` | Change Requests run as an orthogonal badge/tab, never replacing project status | Avoids hiding active delivery progress when one side-request is being reviewed. |
| `DEC-08` | Keep `Templates` out of primary Stage 1 sidebar nav | Keeps navigation focused at 6 crisp items; can add later if approved (`Q-05`). |
| `DEC-09` | Default `Agenda` view for Deadlines on mobile, `Month` on desktop | Month grids are unusable on `360px` phones; agenda cards give immediate scannability. |
| `DEC-10` | Hide mobile bottom nav during focused tasks (`SCR-16`, `SCR-20`) | Gives thumb-friendly space to voice recording and immutable approval bars without crowding. |
| `DEC-11` | Preserve local audio blob on Sarvam Dictate failure | Protects users from losing spoken briefs during transient network/API errors. |
| `DEC-12` | Never expose financial quotes/pricing from AI | Hard product safety rule; scope comparison stays strictly requirement- and deliverable-focused. |
| `DEC-13` | Show AI assessment to Client *after* Pro reviews (configurable in `Q-07`) | Reduces risk of false-alarm friction if Sarvam 105B flags a goodwill tweak as additional scope before Pro checks it. |
| `DEC-14` | Read-only permanent archive for completed projects (`SCR-32`) | Protects shared provenance and eliminates accidental post-delivery mutation. |
| `DEC-15` | Selective editorial serif accent (`Fraunces` or `Instrument Serif`) for hero, auth, lock & completion titles only | Adds creative warmth and studio craft while preserving `Inter` legibility everywhere functional. |
| `DEC-16` | Alternate open warm-ivory canvas sections with white cards & left-accent tinted bands | Eliminates sterile "everything is a white rectangle" fatigue without adding clutter. |
| `DEC-17` | Restrict custom editorial illustrations to 6 purposeful moments using only the core navy/violet/lavender/ivory palette | Gives personality without cartoon mascots, random colors, or visual noise. |
| `DEC-18` | Warm, supportive, emoji-free microcopy + `NextStepBanner` after key actions | Makes ScopeLock feel human, reassuring, and confident rather than robotic. |

---

## 5. Unresolved Questions for Your Approval (Before Stage 2)

### Product & Workflow
- **`Q-01` Missing `docs/` source files:** Confirm whether any external PRD, brand kit, or architecture notes exist outside this repo, or if this Stage 1 package is now the authoritative baseline.
- **`Q-02` Single vs. Multi-collaborator projects:** Stage 1 designs **1 Pro ↔ 1 Client** per project. Do you need multiple stakeholders per side (e.g., team members / client reviewers who can all comment or sign off)?
- **`Q-04` Open clarifications gate on `SCR-20`:** Should open clarifications **hard-block** baseline lock, or allow locking with a dual-acknowledged warning?
- **`Q-05` Brief Templates (from Ref B sidebar):** Defer to post-MVP, or include simple Pro-side reusable brief templates in Stage 2?
- **`Q-06` Commercial / Fee Tracking:** Should Change Requests (`SCR-28`/`SCR-29`) stay strictly non-financial (offline invoicing), or include optional *human-entered* fee/budget fields (never AI-generated)?
- **`Q-07` AI Comparison visibility timing:** Should Client see Sarvam 105B's initial classification **immediately** upon submitting a Change Request, or **only after Pro reviews/confirms it** (recommended default in `DEC-13`)?
- **`Q-08` Invite link expiry:** Confirm default invitation TTL (recommended: `7 days`, resendable by Pro).
- **`Q-10` Who can edit transcripts (`SCR-17`):** Only the recording's author, or both Pro and Client (with edit history)?
- **`Q-11` Sign-in methods:** Email + password only for MVP, or also Google OAuth / magic link?
- **`Q-12` Hero "Watch Demo" button (Ref A):** Omit until a real product demo video exists, or provide a link/asset?

### AI & Sarvam Integration
- **`Q-03` Sarvam Dictate limits & languages:** Confirm supported language list for the dropdown (e.g., English + Indian languages), max audio clip duration (recommended: `10 min`), and accepted upload formats/size cap.
- **`Q-13` Sarvam 105B latency & UX mode:** Synchronous waiting spinner (if typically <10s) vs. background job + toast/email notification (if >15s)?

### Legal, Retention & Compliance
- **`Q-09` Account deletion & shared immutable records:** When one party deletes their account, should completed/locked baselines remain visible to the *other* party with anonymized author label (`"Former User"`)?
- **`Q-14` File storage & deliverable caps:** Max file size per upload (e.g., `25 MB` images/PDFs vs. `200 MB` video vs. external links only for heavy video)? Any retention period for raw voice audio after baseline lock?

### Visual Identity & Editorial Craft
- **`Q-15` Editorial serif accent & illustration assets:** Confirm whether you prefer `Fraunces` (warmer, softer) or `Instrument Serif` (crisper, sharper) for selective display headlines, and whether the 6 palette-locked spot illustrations should be commissioned/generated as custom SVGs during Stage 2.

---

## 6. Stage 2 Approval Gate

Before implementation begins, please confirm:
1. Visual direction & tokens (`01-design-system-and-mockup-review.md`).
2. Screen catalogue & role permissions (`02-screen-catalogue.md`, `03-interaction-catalogue.md`).
3. 23-step workflow, 6-way classification & AI guardrails (`04-workflows-and-diagrams.md`).
4. Responsive layouts & component set (`05-component-specs-and-responsive.md`).
5. Answers to `Q-01`–`Q-14` above (or confirm recommended defaults).

**No code, scaffolding, packages, database tables, Supabase setup, or API configuration will start until you explicitly approve.**
