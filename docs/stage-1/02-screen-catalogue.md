# 02 — Complete Screen Catalogue

> Every screen connects cleanly to the next stage of the 23-step ScopeLock workflow. All metrics, lists, timestamps, badges, and counts are **strictly derived from real project data** — never hardcoded.
>
> **Role legend:** `Pro` = Creative Professional · `Client` = Invited Client · `Both` = Both participants (permission-scoped UI inside).

---

## Screen Index & Route Architecture

| ID | Screen Name | Route Pattern | Roles | Workflow Step(s) |
|---|---|---|---|---|
| `SCR-01` | Sign In | `/auth/sign-in` | Public | Entry |
| `SCR-02` | Sign Up & Role Selection | `/auth/sign-up` | Public | Entry |
| `SCR-03` | Password Reset / Recovery | `/auth/reset-password` | Public | Recovery |
| `SCR-04` | Client Invitation Acceptance | `/invite/[token]` | Public → Client | Step 3 |
| `SCR-05` | Role Onboarding Setup | `/onboarding` | Both (new users) | Pre-dashboard |
| `SCR-06` | Professional Dashboard | `/dashboard` (role: pro) | Pro | Overview |
| `SCR-07` | Client Dashboard | `/dashboard` (role: client) | Client | Overview |
| `SCR-08` | Projects Directory | `/projects` | Both (scoped) | Nav / Search |
| `SCR-09` | Clients Directory | `/clients` | Pro | Management |
| `SCR-10` | Deadlines & Calendar | `/deadlines` | Both (scoped) | Scheduling |
| `SCR-11` | Notifications Center | `/notifications` | Both | Cross-stage |
| `SCR-12` | Settings & Preferences | `/settings` | Both | Account |
| `SCR-13` | Create Project Wizard | `/projects/new` | Pro | Step 1 |
| `SCR-14` | Invite Client Drawer/Modal | Modal from `SCR-13`, `SCR-21`, `SCR-09` | Pro | Step 2 |
| `SCR-15` | Brief Builder (Text / Upload / Voice) | `/projects/[id]/brief/builder` | Both | Steps 4–5 |
| `SCR-16` | Voice Recording Studio (Sarvam Dictate) | `/projects/[id]/brief/record` (or modal) | Both | Steps 5–6 |
| `SCR-17` | Transcription Review & Editor | `/projects/[id]/brief/transcript/[noteId]` | Both (author edits) | Step 7 |
| `SCR-18` | AI-Generated Structured Brief (Sarvam 105B) | `/projects/[id]/brief/review` | Both | Steps 8–9 |
| `SCR-19` | Brief Clarification Thread | `/projects/[id]/brief/clarifications` | Both | Step 10 |
| `SCR-20` | Dual-Party Brief Approval & Baseline Lock | `/projects/[id]/brief/approve` | Both | Steps 11–12 |
| `SCR-21` | Project Workspace Overview | `/projects/[id]` | Both | Hub (all steps) |
| `SCR-22` | Approved Scope Baseline Viewer | `/projects/[id]/scope` & `/scope/[version]` | Both | Step 12, 20, 23 |
| `SCR-23` | Deliverable Management & Upload | `/projects/[id]/deliverables` | Both (upload: Pro) | Step 13 |
| `SCR-24` | Deliverable Review & Feedback | `/projects/[id]/deliverables/[delivId]` | Both | Step 14 |
| `SCR-25` | Version History & Scope Diff Viewer | `/projects/[id]/history` | Both | Steps 12, 20, 23 |
| `SCR-26` | Revision Round Tracker | `/projects/[id]/revisions` | Both | Step 15 |
| `SCR-27` | Change Request Submission | `/projects/[id]/requests/new` | Client (Pro can log on behalf) | Step 16 |
| `SCR-28` | Scope Comparison & AI Explanation | `/projects/[id]/requests/[reqId]` | Both (internal review: Pro first) | Steps 17–18 |
| `SCR-29` | Human Decision Recording | `/projects/[id]/requests/[reqId]/decision` | Both | Step 19 |
| `SCR-30` | Scope Amendment Preview & Version Lock | `/projects/[id]/scope/amendment/[amendId]` | Both | Step 20 |
| `SCR-31` | Final Delivery Package | `/projects/[id]/delivery` | Both (submit: Pro, accept: Client) | Steps 21–22 |
| `SCR-32` | Project Completion & Permanent Archive | `/projects/[id]/summary` | Both | Steps 22–23 |

---

## Detailed Screen Specifications

### A. Authentication & Onboarding (`SCR-01` – `SCR-05`)

#### `SCR-01` — Sign In
- **Visual:** Split layout on Desktop (left: deep navy ScopeLock brand panel with crisp shield logo, subtle editorial drafting/brief illustration in palette tones, and editorial-serif headline *"Good work starts with shared clarity."* + 3 short trust points; right: warm ivory canvas with centered white rounded auth card). Single column stacked on Tablet/Mobile.
- **Entry:** Direct URL, signed-out redirect, link from `SCR-02` / `SCR-03`.
- **Exit:** Role-appropriate dashboard (`SCR-06` / `SCR-07`), pending invite (`SCR-04`), or `SCR-05` if onboarding incomplete.
- **Sections:** Email & password inputs, show/hide toggle, `Forgot password?` link, `Sign In` primary violet button, optional SSO button (deferred — see `Q-11`), link to `Create account`.
- **States:**
  - *Loading:* Button spinner + inputs disabled.
  - *Empty:* Standard empty form; autofocus email.
  - *Error:* Inline field validation + neutral alert banner for invalid credentials ("Email or password didn't match") without leaking account existence; rate-limit cooldown message.
  - *Success:* Redirect preserving intended deep link (e.g., `/invite/[token]` or `/projects/[id]`).

#### `SCR-02` — Sign Up & Role Selection
- **Entry:** Landing/auth link; invited clients bypass role choice via `SCR-04`.
- **Exit:** Email verification state → `SCR-05` Onboarding Setup.
- **Sections:** Role selector cards (`Creative Professional` — create projects, invite clients, upload deliverables; `Client` — collaborate on invited projects, submit briefs & reviews), full name, email, password strength indicator, Terms/Privacy checkbox, `Create Account` button.
- **States:** Inline validation (weak password, duplicate email prompt to sign in), verification-sent confirmation panel with resend timer.

#### `SCR-03` — Password Reset / Recovery
- **Entry:** `Forgot password?` on `SCR-01`.
- **Exit:** Back to `SCR-01` after reset.
- **Sections:** Step A: email input → sends reset link. Step B (tokenized link): new password + confirm password.
- **States:** Always shows neutral confirmation on Step A ("If an account exists for this email, a link has been sent"); expired/invalid token state with `Request new link` action.

#### `SCR-04` — Client Invitation Acceptance (Step 3)
- **Entry:** Clicking emailed invitation link `/invite/[token]`.
- **Exit:** `SCR-15` Brief Builder (if brief not started), `SCR-18` Brief Review (if brief ready), or `SCR-21` Project Workspace.
- **Sections:** ScopeLock header, card showing inviting Professional's name/studio, Project Title, short project summary, expected role (`Client`), invite expiry timestamp. If signed out: inline Sign Up (email pre-filled & locked to invited email) or Sign In switch. If signed in with matching email: `Accept Invitation` primary button + `Decline` subtle link.
- **Permission Rule:** If signed in with a *different* email than the invite target, block acceptance and offer `Switch account` to prevent unauthorized project access.
- **States:**
  - *Loading:* Skeleton invite card while validating token.
  - *Error:* Clear states for `Expired`, `Already Accepted` (link straight to workspace), `Revoked by Professional`, or `Invalid Token`.
  - *Success:* Confirms joined project, creates audit event, routes directly to next required action.

#### `SCR-05` — Role Onboarding Setup
- **Entry:** First login after email verification.
- **Exit:** `SCR-06` (Pro) or `SCR-07` (Client).
- **Sections:** Profile avatar upload (optional), display name, timezone (auto-detected, editable — drives deadline calculations), studio/company name (optional for Pro), default language preference for voice transcription (linked to Sarvam Dictate supported languages — see `Q-03`), notification digest preference. `Complete Setup` + `Skip optional details`.
- **States:** Inline validation; instant save + redirect on success; retry banner on network failure.

---

### B. Dashboards & Global Views (`SCR-06` – `SCR-12`)

#### `SCR-06` — Professional Dashboard
- **Visual Direction:** Directly evolves Reference A + B.
  - **Top bar:** Search input (`Search projects, clients, requests...`), Notification bell with live unread badge, Profile avatar menu.
  - **Header / Hero Strip:**
    - *First-run (0 projects):* Open warm-lavender editorial band (soft illustration of storyboard frame, pen, audio wave & shield — no heavy card border) with editorial-serif headline `"Let's bring your next project to life."`, short reassuring subtitle, `+ New Project` button, and `Record Voice Brief` button.
    - *Active user (≥1 project):* Open warm-ivory header (no heavy white wrapper card) with friendly greeting (`"Good afternoon, [First Name]"`), compact next-action line (e.g., `"2 approvals waiting on you"` or `"Everything looks calm right now"`), `+ New Project` primary CTA, and `Record Voice Brief` secondary CTA — keeps KPIs and Projects above the fold.
  - **KPI Strip (4 equal cards, ALL derived live):**
    1. `Total Projects` — count of non-archived projects owned by Pro.
    2. `Pending Approvals` — count of briefs + amendments + final deliveries awaiting approval (tooltip breaks down `X briefs · Y amendments · Z deliveries`).
    3. `Open Revision Requests` — count of active `Revision Requested` / `Correction` threads across active projects.
    4. `Completed Projects` — count of projects in `Completed` status.
    - *No fake trend arrows or sparklines.* Clicking any KPI card navigates to `SCR-08` with the matching filter active.
  - **Main Grid (Desktop ~68 / 32 split):**
    - *Left column:*
      - **Your Projects** card with tabs: `All` · `Active` · `In Review` · `Completed` + `View All →` (`SCR-08`). Shows top 5 sorted by next action/due date. Each row: thumbnail/initials tile, project title, client name (or `"No client invited yet"`), lifecycle status badge, secondary change-request chip if >0, computed due date (`Due in X days` + formatted date), participant avatars, `•••` quick menu.
      - **Recent Activity** card with `View All →` (`SCR-11`). Chronological real audit events across owned projects (actor avatar, concise message, relative time, direct link to target entity).
    - *Right rail:*
      - **Upcoming Deadlines** card (`View Calendar →` `SCR-10`). Top 4 upcoming milestones/due dates with color-coded urgency pills (`Overdue`, `Due in ≤3 days`, `Due in ≤7 days`, later).
      - **Voice Brief Capture** card (replaces Ref B chatbot robot!). Soft lavender tint, subtle static waveform icon, `"Turn spoken ideas into a structured brief with Sarvam Dictate & 105B"`, `Record Voice Brief →` button (opens project selector or `SCR-16`).
      - **Quick Actions** card: `Create a New Project`, `Invite a Client`, `Review Pending Requests` (shows live count badge).
- **States:**
  - *Loading:* Matched card skeletons (no layout shift).
  - *Empty (new Pro):* Warm welcome hero + airy open-canvas empty state with single-tone sketchbook illustration (`"Your creative workspace is ready. Start your first project whenever you like."`) + `Create Your First Project` CTA; `Deadlines` and `Activity` show friendly calm empty messages.
  - *Error:* Card-level retry banner per failed widget (dashboard remains usable if e.g. Activity fails).

#### `SCR-07` — Client Dashboard
- **Visual Direction:** Same warm ivory + navy sidebar + violet primary actions, tailored to a client's single-minded goal: *see what needs my input, review work, track scope safely.*
- **KPI Strip (4 live cards):**
  1. `Active Projects` — invited projects not completed/archived.
  2. `Pending My Approval` — briefs, amendments, or final deliveries waiting on *this client*.
  3. `Deliverables to Review` — uploaded deliverables awaiting feedback/approval.
  4. `Open Change Requests` — client's submitted requests not yet decided.
- **Main Grid:**
  - *Left column:*
    - **Action Required** priority strip (only shown when >0 items): direct cards linking to exact decision screen (`Approve brief v1.0 for [Project]`, `Review deliverable [Name]`, `Confirm decision on [Request]`, `Accept final delivery`).
    - **My Projects** card (tabs: `All` · `Active` · `In Review` · `Completed`) showing Professional name, status, baseline version pill (`v1.0 Locked` or `Briefing`), next due date, direct `Open` link.
    - **Recent Activity** feed scoped strictly to client's projects.
  - *Right rail:*
    - **Upcoming Deadlines** (client's projects only).
    - **Submit a Request / Brief** card: direct `Record Voice Brief` (when any project is in `Briefing`) or `Submit Change Request` (when projects have locked baselines).
- **States:**
  - *Empty (no invitations yet):* Calm welcoming state with subtle envelope illustration: `"Nothing waiting on you yet. When a creative professional invites you, your project workspace and brief will appear right here."` (no dead buttons).

#### `SCR-08` — Projects Directory
- **Entry:** Sidebar `Projects`, dashboard `View All →`, KPI card clicks, top search.
- **Controls:** Search input, Role-aware filters (Status multi-select, Client filter [Pro], Has Open Changes toggle, Sort by Due Date / Recently Updated / Title), View toggle (`List` / `Grid`), `+ New Project` button [Pro].
- **States:** Paginated/infinite rows; empty search results state with `Clear filters`; archived filter toggle to reach completed history.

#### `SCR-09` — Clients Directory *(Pro only)*
- **Entry:** Sidebar `Clients`, `Quick Actions → View My Clients`.
- **Content:** Searchable list of invited/active/pending clients showing: Name, Email, Company, Active Projects count, Pending Invite status badge, Last Activity, actions (`Invite to Project`, `Resend Invite`, `View Projects`).
- **Permission:** Strictly blocked for `Client` role (redirect + 403 notice).

#### `SCR-10` — Deadlines & Calendar
- **Entry:** Sidebar `Deadlines`, dashboard `View Calendar →`.
- **Content:** Toggle between `Month Calendar` and `Upcoming Agenda List` (Agenda default on mobile!). Displays real project due dates, deliverable milestone dates, pending approval target dates, and approved timeline changes. Clicking an item opens a compact detail popover → `Open Project` / `Open Deliverable`.

#### `SCR-11` — Notifications Center
- **Entry:** Sidebar `Notifications`, top-bar bell icon (quick popover shows latest 5 + `View all`).
- **Content:** Tabs: `All` · `Unread` · `Approvals` · `Revisions & Changes` · `Deliverables`. Bulk `Mark all as read`. Every notification links directly to the relevant screen (`SCR-19`, `SCR-20`, `SCR-24`, `SCR-28`, `SCR-31`).

#### `SCR-12` — Settings & Preferences
- **Tabs:**
  - `Profile`: Avatar, name, role badge (read-only), studio/company, timezone.
  - `Notifications`: Per-event email & in-app toggles (brief updates, clarifications, deliverables, change requests, approvals, reminders).
  - `Voice & AI Preferences`: Default Sarvam Dictate transcription language, auto-punctuation toggle, clear transparency note on AI usage (*"AI structures drafts and explains comparisons — it never approves work or changes scope automatically."*).
  - `Security`: Change password, active sessions sign-out, account deletion request (confirmation + impact warning about retained shared project records).
  - *(Pro optional, deferred note)* `Brief Templates` placeholder noted in Open Questions `Q-05`.

---

### C. Project Creation, Invitations & Brief Workflow (`SCR-13` – `SCR-20`)

#### `SCR-13` — Create Project Wizard *(Pro only, Step 1)*
- **Entry:** `+ New Project` from dashboard, sidebar, `SCR-08`.
- **Flow:** Clean 3-step stepper inside a focused card (with `Save as Draft` anytime):
  1. **Basics:** Project Title, Project Type (e.g., Brand Identity, Video, Web/UI, Photography, Copywriting, Illustration, Other), Short Description, Target Delivery Date (optional until baseline locked), Cover Thumbnail/Color tag (optional).
  2. **Working Terms (Non-financial metadata):** Included Revision Rounds count (default e.g., 2 — editable), Expected Brief Owner (`Client submits requirements` vs. `Professional drafts first` vs. `Collaborative`), Expected Milestone Cadence (optional). *See `Q-06` for optional budget/fee metadata.*
  3. **Invite Client (optional now):** Name, Email, optional personal note, `Create & Send Invite` OR `Create Project Only` (leaves in `Draft`).
- **Exit:** `SCR-21` Project Workspace (with status banner if invite sent or still needed).

#### `SCR-14` — Invite Client Modal / Drawer *(Pro only, Step 2)*
- **Entry:** `Invite Client` from `SCR-21`, `SCR-09`, or `SCR-06` Quick Actions.
- **Fields:** Client email (autocomplete from existing `SCR-09` directory), Client name, optional intro message, what they'll do first (`Submit project brief` / `Review draft brief`), preview of invite email copy.
- **States:** Validates email; prevents duplicate active invite on same project; shows `Invite Sent` confirmation with copyable one-time invite link & expiry date (`7 days` default, see `Q-08`), plus `Revoke` / `Resend` actions on workspace.

#### `SCR-15` — Brief Builder *(Steps 4–5)*
- **Entry:** `SCR-04` (after client accepts), `SCR-21` `Build Brief` / `Submit Requirements`.
- **Purpose:** Unified capture hub offering **three equal input modes** on an airy warm-ivory layout (not nested boxes inside boxes) with friendly opening copy (`"Share the idea your way — write it out, talk it through, or drop in a few references."`):
  1. **Write / Type:** Guided sections (Goals & Objective, Target Audience, Deliverables Needed, Formats & Sizes, Style / Brand References, Timeline / Key Dates, Out-of-Scope / Constraints). Auto-saves draft.
  2. **Record Voice Note:** Prominent inline card launching `SCR-16` Sarvam Dictate studio. Shows list of recorded notes & transcription status (`Transcribing...`, `Needs Review`, `Reviewed`).
  3. **Upload References:** Drag-and-drop / file picker for PDFs, images, docs, brand kits, links (URL list with title/notes). Shows upload progress, file size, type, preview/remove.
- **Sticky footer action bar:** `Save Draft` · `Structure Brief with Sarvam 105B →` (enabled once ≥1 text section, reviewed transcript, or reference exists; warns if any voice transcript is still unreviewed!).
- **Permission:** Both Pro and Client can contribute during `Briefing`. Author attribution shown on every note/file.

#### `SCR-16` — Voice Recording Studio *(Sarvam Dictate, Steps 5–6)*
- **Entry:** `Record Voice Note` from `SCR-15`, `SCR-06` Quick Action (after project pick), or `SCR-07`.
- **Layout:** Clean focused card (distraction-free; hides mobile bottom tab bar).
  - **Project header & gentle prompt:** Context badge + inviting copy (`"Speak naturally — mention what you're making, formats, or dates that matter."`).
  - Language selector (default from Settings; auto-detect if supported — see `Q-03`).
  - Live audio level waveform (real mic input, not decorative animation).
  - Large circular touch-friendly `Record` / `Pause` / `Stop` buttons (`≥64px` primary button).
  - Timer (`00:00` / max duration indicator, e.g. 10 min — see `Q-03`).
  - Optional `Upload audio file` fallback (`.mp3`, `.wav`, `.m4a`, `.webm`) if mic unavailable or denied.
  - Recording list below: playback bar, timestamp, duration, `Transcribe with Sarvam Dictate →`.
- **States:**
  - *Permission denied:* Clear browser mic instructions + `Upload audio file` / `Type instead` links.
  - *Recording:* Red pulsing indicator + `Pause` / `Stop`.
  - *Uploading / Transcribing:* Step progress (`Uploading audio` → `Sarvam Dictate transcribing...` → `Ready for review`). Keep user able to leave and receive notification when ready.
  - *Error:* Preserve local audio blob for retry (`Retry Transcription` or `Download Audio`) so spoken ideas are **never lost**.

#### `SCR-17` — Transcription Review & Editor *(Step 7)*
- **Entry:** Automatically after Sarvam Dictate completes on `SCR-16`, or clicking a voice note in `SCR-15`.
- **Purpose:** Human-in-the-loop accuracy verification before AI structures requirements.
- **Layout (Desktop 2-pane / Mobile stacked):**
  - Left/Top: Audio player with playback speed (`0.75x–2x`), waveform scrub bar, timestamp markers, original language badge, Sarvam Dictate attribution.
  - Right/Bottom: Editable transcript text (paragraph/timestamp blocks). Highlight low-confidence segments subtly (if API returns confidence) with `"Verify this phrase"` tooltip. Clicking timestamp jumps audio to that second.
- **Actions:** `Save Edits`, `Re-run Transcription` (confirm, changes language), `Confirm Transcript & Add to Brief →` (marks transcript `Reviewed`, returns to `SCR-15` or proceeds to `SCR-18`), `Delete Recording` (confirm).
- **Guardrail:** AI structuring (`SCR-18`) flags unreviewed transcripts and prompts confirmation or jumps back here first.

#### `SCR-18` — AI-Generated Structured Brief *(Sarvam 105B, Steps 8–9)*
- **Entry:** `Structure Brief with Sarvam 105B` from `SCR-15` / `SCR-17`, or `View Brief` from `SCR-21`.
- **Header:** Brief version badge (`Draft v0.2 · AI-Structured`), Sarvam 105B attribution pill, warm lavender reassurance strip: *"Here's a structured draft based on what you shared. Review it together and refine anything that feels off — nothing locks until you both approve."*
- **Structured Sections (each requirement receives stable ID `REQ-01`, `REQ-02`, ...):**
  1. Project Summary & Objective
  2. Deliverables List (Name, Quantity, Format/Dimensions, Channel, Acceptance Criteria)
  3. Included Revision Rounds & Rules
  4. Timeline & Milestones
  5. Brand / Creative Direction & References (linked to uploaded files/URLs)
  6. Explicit Exclusions / Out of Scope
  7. **Open Ambiguities / AI Flagged Questions** (auto-surfaced uncertainties with `Send to Clarifications` button!)
- **Provenance Drawer:** Each item has a subtle `Source` pill (e.g., `Voice Note #1 @ 01:14`, `Uploaded PDF p.2`, `Typed note`). Clicking opens side drawer showing the exact source snippet.
- **Actions:** Inline edit (creates next minor draft `v0.x`, tracks author & timestamp), `Add Requirement`, `Flag for Clarification` (`SCR-19`), `Regenerate Draft` (confirm; keeps previous draft snapshot), `Send for Dual Approval →` (`SCR-20`).
- **States:**
  - *Generating:* Step indicator (`Reading inputs` → `Extracting deliverables & specs` → `Flagging ambiguities`) with cancel/background option.
  - *Error / Timeout:* Clear error banner + `Retry Structuring` + `Continue Editing Manually` (never blocks workflow on AI outage!).

#### `SCR-19` — Brief Clarification Thread *(Step 10)*
- **Entry:** From `SCR-18` flagged questions, `SCR-21` alert, or notification.
- **Layout:** Left: filterable list of clarification items (`Open`, `Resolved`, `AI Flagged`) linked to specific requirement IDs (`REQ-03`). Right: structured Q&A thread (not a free-for-all chat — each thread has Question, linked Requirement card, replies, optional attachment/voice reply, and **Resolution Summary**).
- **Actions:** `Ask Clarification` (picks requirement ID or general), `Reply`, `Apply Resolution to Brief` (updates linked `REQ-XX` draft field inline with diff preview + marks thread `Resolved`), `Reopen`.
- **Gate:** `SCR-20` Dual Approval shows count of open clarifications. Recommended rule: block baseline lock while `Open` clarifications remain, unless both parties explicitly acknowledge/dismiss them (see `Q-04`).

#### `SCR-20` — Dual-Party Brief Approval & Baseline Lock *(Steps 11–12)*
- **Entry:** `Send for Dual Approval` from `SCR-18`, or `Approve Brief` from Dashboard/Workspace.
- **Purpose:** Both parties explicitly review and sign off the **exact same brief version** (`v0.x`).
- **Layout:**
  - Top **Lock Status Banner:** Visual 2-party tracker: `[Pro: Signed / Pending]` ↔ `[Client: Signed / Pending]`. Notice: *"Approving freezes this exact version (v0.4) as Immutable Baseline v1.0 once both parties sign."*
  - Full read-only rendered brief snapshot (`REQ-01`..`REQ-N`, deliverables, formats, revision cap, timeline, exclusions, linked references, resolved clarifications summary).
  - Integrity stamp preview (version ID + content hash prefix + timestamp once locked).
  - Bottom **Sticky Approval Action Card:**
    - Required checkbox: *"I have reviewed Brief Draft v0.4 and confirm it accurately reflects the agreed scope."*
    - Optional comment field.
    - Primary button: `Approve Brief v0.4` (opens confirmation dialog spelling out immutability).
    - Secondary button: `Request Changes / Return to Clarification` (opens `SCR-19` composer — **automatically voids** the other party's pending approval if content changes!).
- **Concurrency Safety:** If one party edits the brief *after* the other already signed, the system invalidates the stale signature, notifies both parties, and requires both to approve the new draft version.
- **Success State:** Once 2/2 approve → calm editorial confirmation state (subtle shield/seal illustration, `Fraunces`/`Instrument Serif` title: **"You're both aligned. Baseline v1.0 is locked."**), timestamp + read-only permalink, clear next step sentence (*"Next: work moves into Deliverables, and any new ideas can be reviewed separately as Change Requests."*), and buttons to `Open Workspace` / `View Baseline`.

---

### D. Project Workspace, Deliverables & Revisions (`SCR-21` – `SCR-26`)

#### `SCR-21` — Project Workspace Overview *(Hub)*
- **Entry:** Clicking any project on Dashboard, `SCR-08`, Deadlines, or Notifications.
- **Header:** Breadcrumb (`Projects / [Title]`), Project Title, Client ↔ Pro avatars, Lifecycle Status pill, Baseline Version pill (`v1.0 Locked` / `Drafting` / `v1.1 Amended`), contextual primary action button (adapts dynamically to project stage — e.g., `Invite Client`, `Build Brief`, `Approve Brief`, `Upload Deliverable`, `Review Deliverable`, `Accept Final Delivery`), `•••` menu (`Invite Client`, `Export Summary`, `Archive Project`).
- **Workspace Sub-Navigation Tabs** (horizontal scrolling pill tabs on mobile):
  - `Overview` (`SCR-21`)
  - `Scope Baseline` (`SCR-22`) — badge shows current locked version (`v1.0`)
  - `Deliverables` (`SCR-23`) — badge shows count awaiting review
  - `Revisions` (`SCR-26`) — badge shows open rounds
  - `Change Requests` (`SCR-27`/`SCR-28`) — badge shows open requests
  - `History` (`SCR-25`)
- **Overview Tab Body (2-column Desktop, stacked Mobile):**
  - *Left:* Next-Step Workflow Card (clear progress bar across 5 macro-phases: `Setup → Brief & Lock → Delivery → Review → Completed`), Deliverable Snapshot grid, Open Change Requests preview (if any).
  - *Right:* Participants card (with `Invite / Resend` for Pro), Key Dates / Milestones card, Revision Allowance meter (`1 of 2 included rounds used`), Recent Project Activity feed.
- **States:** Permission-scoped — Clients never see `Invite Client`, `Upload Deliverable`, or `Archive Project`.

#### `SCR-22` — Approved Scope Baseline Viewer *(Steps 12, 20, 23)*
- **Entry:** Workspace tab `Scope Baseline`, links from AI comparison citations (`REQ-04`), or History.
- **Header:** Prominent green `LOCKED · READ-ONLY` shield banner, Version Switcher dropdown (`v1.0 Original` / `v1.1 Amended` / ...), `Compare Versions` button (`SCR-25`), `Print / Export PDF` button.
- **Content:** Numbered, anchorable requirements (`#REQ-01`, `#REQ-02`...) so AI comparisons and clarifications deep-link and highlight the exact card. Includes Dual-Approval Certificate card at bottom (Pro name + signed timestamp, Client name + signed timestamp, version hash prefix, amendment lineage link if `v1.x`).
- **Read-Only Guarantee:** Zero edit buttons on locked baselines. Only `Propose Change Request →` (`SCR-27`) button for adding or altering scope.

#### `SCR-23` — Deliverable Management & Upload *(Step 13)*
- **Entry:** Workspace tab `Deliverables`.
- **Content:**
  - Filter bar (`All`, `Awaiting Upload`, `In Review`, `Revision Requested`, `Approved`).
  - Deliverable rows/cards mapped to baseline requirements (`REQ-02: Hero Banner Set — 3 files`), showing latest version (`v2`), status badge, thumbnail/file icon, upload timestamp, due date, open feedback count.
  - **Upload Modal / Drawer (Pro only):** Select baseline deliverable (or mark `Final Delivery Package`), upload file(s) (drag-drop + progress bar + size/type validation) OR paste external delivery link (e.g., Figma/Frame/Drive), version note (`"Updated color contrast per Round 1 feedback"`), optional checkbox `Notify client for review`.
- **Permission:** Only `Pro` sees `+ Upload Deliverable` / `Upload New Version`. `Client` sees `Review` / `Download`.

#### `SCR-24` — Deliverable Review & Feedback *(Step 14)*
- **Entry:** Clicking a deliverable from `SCR-23`, Dashboard `Action Required`, or Notification.
- **Layout:**
  - Left/Main (65%): In-browser preview (image zoom/pan, PDF viewer, video/audio player, or safe external-link preview card with download button). Version selector (`v1`, `v2 latest`) + side-by-side toggle (`Compare v1 vs v2` for images).
  - Right (35%): Deliverable metadata (linked `REQ-XX`, baseline format spec, status badge, revision round counter) + **Structured Feedback Panel**.
- **Feedback Actions (Client):**
  - `Approve Deliverable` (confirm → marks deliverable `Approved`).
  - `Request Feedback / Revision` — opens composer with **radio choice**:
    - `Fix an error / defect` (pre-tags **Correction** — doesn't consume revision cap)
    - `Adjustment within agreed scope` (pre-tags **Included Revision**)
    - `Ask for something new or different` (smart nudge: *"Looks like a scope change? Submit as a Change Request for clear comparison →"* links to `SCR-27` with text pre-filled!)
- **Feedback Actions (Pro):** Reply to feedback, mark item addressed, `Upload Revised Version`, or `Flag as Potential Scope Change` (promotes item to `SCR-27`/`SCR-28` comparison flow with client notification — never silently rejects!).

#### `SCR-25` — Version History & Scope Diff Viewer *(Steps 12, 20, 23)*
- **Entry:** Workspace tab `History`, `Compare Versions` from `SCR-22`, or `SCR-32`.
- **Two Sub-Tabs:**
  1. **Scope Versions:** Visual side-by-side (Desktop) / unified stacked (Mobile) diff between any two versions (`v1.0` vs `v1.1`, or `v0.3 draft` vs `v1.0`). Color-coded `Added` (green), `Modified` (amber), `Removed` (red strike-through) requirement cards + linked Decision & Approval metadata.
  2. **Audit Timeline:** Filterable immutable log of every project event (`Briefs`, `Approvals`, `Deliverables`, `Revisions`, `Change Requests`, `Decisions`, `Delivery`). Exportable to CSV/PDF summary.

#### `SCR-26` — Revision Round Tracker *(Step 15)*
- **Entry:** Workspace tab `Revisions`.
- **Content:**
  - Summary cards: `Included Rounds Used` (e.g., `1 / 2 used`), `Corrections Logged` (separate count — does **not** burn rounds!), `Pending Pro Response`.
  - Round-by-round accordion/cards linked to deliverables, showing each feedback item, tag (`Correction` vs. `Included Revision`), status (`Open`, `In Progress`, `Addressed`, `Verified`), linked deliverable version uploaded in response, timestamps.
  - **When round cap is reached:** Warm amber-tinted supportive banner: *"You've used both included revision rounds. Need another tweak or addition? Submit a request so you can agree on next steps together."* (`Submit Request →` `SCR-27`). Never blocks reporting genuine `Correction` defects.

---

### E. Change Requests, AI Scope Comparison & Amendments (`SCR-27` – `SCR-30`)

#### `SCR-27` — Change Request Submission *(Step 16)*
- **Entry:** `New Change Request` from Workspace, `SCR-22` Baseline Viewer, `SCR-24` nudge, or `SCR-07` Client Dashboard.
- **Purpose:** Keeps *new* requests strictly separate from normal included revision feedback.
- **Form:**
  - Linked Baseline Version badge (read-only: `Compared against v1.0`).
  - Short Title (`"Add 5 vertical reel cutdowns for Instagram"`).
  - Detailed Description — supports **Type text**, **Record Voice** (inline Sarvam Dictate modal → transcript review), and **Attach References** (files/URLs).
  - Affected Deliverable(s) (optional multi-select from baseline list or `"Entire project / New deliverable"`).
  - Requested Target Date (optional date picker).
  - Sender's Note / Context (`"Why is this needed?"`).
- **Submit Action:** `Submit Change Request` → runs Sarvam 105B comparison automatically (`SCR-28`).
- **Permission:** Primarily `Client`; `Pro` may also log a request received off-platform (clearly tagged `Logged by Professional — requires client acknowledgment`).

#### `SCR-28` — Scope Comparison & AI Explanation *(Sarvam 105B, Steps 17–18)*
- **Entry:** Immediately after `SCR-27` submit, or clicking any request in Workspace / Dashboard.
- **Layout:**
  - Top **Header:** Request ID (`CR-02`), Title, Status (`AI Assessment Ready · Awaiting Pro Review`), Submitted by / timestamp.
  - **Classification Banner** (one of the 6 explicit states — never blank or hidden):
    - Displays AI-suggested classification badge (e.g., `Potentially Additional Deliverable` / `Included Revision` / `Correction` / `Timeline Change` / `Format Change` / `Unclear Request`).
    - Clear supportive disclaimer chip: *"Helpful comparison — you and your client decide what's included or changed."*
  - **Side-by-Side Comparison Grid (Desktop 2-col / Mobile stacked):**
    - *Left card:* **New Request (`CR-02`)** — exact text, attachments, requested date, transcript source if voice.
    - *Right card:* **Cited Baseline Requirements (`v1.0`)** — verbatim excerpts of the exact `REQ-XX` items Sarvam 105B referenced, each clickable to jump to `SCR-22#REQ-XX`. Explicitly shows `"No matching deliverable found in Baseline v1.0"` when absent.
  - **AI Reasoning Panel** (soft lavender-tinted band with left violet accent rule, calm human wording — **not** a chatbot!):
    - **Why this classification:** concise plain-English rationale.
    - **What overlaps baseline:** matched items.
    - **What is new / changed:** delta items (deliverables, formats, counts, dates).
    - **Missing info / Questions to resolve:** shown prominently when `Unclear Request` or partial certainty.
    - **Confidence / Signal badge:** `Clear Match` / `Needs Human Verification` / `Insufficient Context`.
  - **Financial Safety Notice:** Explicitly displays *"ScopeLock AI does not estimate fees, make pricing decisions, or modify agreements."*
  - **Professional Review Panel (`Pro` only before sharing decision proposal):**
    - Confirm AI classification **OR** Override classification (requires short written reason, e.g., *"Included as goodwill minor tweak"* → reclassifies to `Included Revision`).
    - Add plain-text Impact Notes (effort/schedule impact, optional commercial note agreed offline/externally — see `Q-06`).
    - Actions: `Proceed to Record Decision →` (`SCR-29`) · `Ask Clarification` (if `Unclear Request`) · `Re-run AI Comparison` (if request updated).
  - **Client View during Pro Review:** Shows transparent request, AI comparison & reasoning (see `Q-07` on whether AI card shows to Client immediately or after Pro reviews — default recommended: visible after Pro marks `Reviewed` with clear note `"Under review by [Pro]"` while pending, avoiding surprise misclassifications!).
- **States:**
  - *AI Analyzing:* Clear step indicator (`Loading locked baseline v1.0` → `Comparing requirements` → `Generating cited rationale`).
  - *AI Error / Unavailable:* Shows Request side-by-side with full Baseline v1.0 manually + `"AI comparison unavailable — Pro can classify manually"` (never blocks decisions!).

#### `SCR-29` — Human Decision Recording *(Step 19)*
- **Entry:** `Proceed to Record Decision` from `SCR-28`.
- **Purpose:** Both parties explicitly record their decision on the request. **Zero automatic approval.**
- **Decision Options (mapped cleanly to classification):**
  - `Approve as Included Revision / Correction` *(no baseline version bump; routes directly to `SCR-26` Revision Tracker)*
  - `Approve as Scope Amendment` *(creates draft amendment → `SCR-30` to lock new baseline version `v1.1`)*
  - `Approve with Modifications` *(requires entering agreed adjusted scope/date → `SCR-30`)*
  - `Decline Request` *(project continues under unchanged baseline `v1.0`; mandatory short reason)*
  - `Park / Defer to Clarification` *(stays open pending more detail)*
- **Dual-Party Signature Block:** Same explicit 2-party UI pattern as `SCR-20`:
  - Pro Decision + Written Rationale + Checkbox + Timestamp.
  - Client Decision + Written Acknowledgement + Checkbox + Timestamp.
- **Disagreement State:** If Pro and Client select conflicting decisions (e.g., Pro selects `Scope Amendment`, Client selects `Included Revision`), status becomes `Needs Alignment`, highlights the difference calmly, and opens a focused reply box — never forces or overrides either party!

#### `SCR-30` — Scope Amendment Preview & Version Lock *(Step 20)*
- **Entry:** Both parties select `Approve as Scope Amendment` (or `Approve with Modifications`) on `SCR-29`.
- **Layout:** Clean preview diff showing `Baseline v1.0` → **New Baseline `v1.1`** (only changed/added requirements highlighted, updated delivery dates if timeline changed, updated revision cap if modified, linked `CR-02` ID).
- **Actions:** `Confirm & Lock Baseline v1.1` (both confirm final diff if edited since `SCR-29`; otherwise locks immediately on second signature).
- **Success State:** Old `v1.0` becomes `Superseded (read-only archive)`. `v1.1` becomes active `Locked Baseline`. Both parties receive confirmation + link to `SCR-22` / `SCR-25`.

---

### F. Delivery, Completion & Archive (`SCR-31` – `SCR-32`)

#### `SCR-31` — Final Delivery Package *(Steps 21–22)*
- **Entry:** `Prepare Final Delivery` [Pro] or `Review Final Delivery` [Client] from `SCR-21` / Dashboard.
- **Layout:**
  - **Baseline Checklist:** Automated checklist cross-referencing *every* deliverable in the current active Locked Baseline (`v1.x`) with its current status (`Approved`, `Pending`, `Uploaded`). Warns clearly if any baseline deliverable isn't uploaded or approved yet.
  - **Final Package Files / Handover Links:** Organized download bundle (individual files + `Download All` zip if implemented) + handover notes (usage rights/asset notes entered by Pro, no legal advice claims).
  - **Completion Action:**
    - *Pro:* `Submit Final Delivery for Acceptance` (confirm modal; transitions project to `Final Review`, notifies client).
    - *Client:* `Accept Final Delivery & Complete Project` (confirm modal with acknowledgement checkbox: *"All agreed deliverables in Baseline v1.x have been received."*), OR `Request Final Issue Fix` (opens focused issue note linked to baseline item — returns to `Revision Requested` / `Correction`).
- **States:** Clear blocked warning if Pro attempts submission with 0 files; retry UI for failed bundle download.

#### `SCR-32` — Project Completion & Permanent History *(Steps 22–23)*
- **Entry:** After Client accepts on `SCR-31`, or opening any `Completed` / `Archived` project.
- **Layout:**
  - Calm editorial completion band (portfolio/seal spot illustration, editorial-serif title: **"That's a wrap."**) — concise reassurance (*"Final work is accepted, and the complete history stays safely accessible for you both."*), completion date, active final baseline version (`v1.1`), accepted by Client name + timestamp, Pro name.
  - **Permanent Record Summary Cards:**
    - Final Approved Baseline (`SCR-22` link)
    - All Delivered Files (`SCR-23`/`SCR-31` downloads)
    - Amendment & Change Decisions Count (`SCR-25` link)
    - Revision Rounds Summary (`SCR-26` link)
  - **Full Audit Export:** `Export Project Record (PDF)` / `Export History (CSV)`.
  - **Actions:** `Archive Project` (Pro, moves out of active list — stays searchable), `Start Follow-On Project` (Pro, opens `SCR-13` pre-filled with same Client, *fresh* empty brief).
- **Read-Only Guarantee:** Completed projects remain permanently accessible and tamper-evident for both parties.
