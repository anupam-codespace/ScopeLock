# 03 — Functional Interaction Catalogue

> **Rule:** Every button, link, menu, tab, and form across ScopeLock has a defined behavior, data mutation, confirmation rule, success/failure path, and role permission. **Zero dead or decorative controls.**
>
> Confirmation legend: `No` = immediate / reversible · `Confirm` = modal confirmation · `Confirm+Ack` = modal + explicit acknowledgement checkbox (immutable/legal-grade record).

---

## Global Chrome & Navigation

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `GLB-01` | All authed | Sidebar Nav Items (`Dashboard`, `Projects`, `Clients`, `Deadlines`, `Notifications`, `Settings`, `Approvals & Reviews`) | Link | Target route (`SCR-06`..`SCR-12`) | Reads active route badge counts | No | Active pill moves to selected route | Route error boundary with retry | Role-scoped (`Clients` Pro only; `Approvals` Client only) |
| `GLB-02` | All authed | Global Search Input | Form / Combobox | Live dropdown results; `Enter` opens `SCR-08?q=...` | Reads projects, clients (Pro), requests matching query | No | Shows grouped top 5 matches; click opens entity | Inline `"Search unavailable — press Enter to retry"` | Role-scoped (never leaks other users' data) |
| `GLB-03` | All authed | Notification Bell Icon | Popover trigger | Latest 5 notifications popover → `View all` (`SCR-11`) | Reads unread count & latest notifications | No | Opens popover; clicking item marks read & navigates | Popover retry button | Both |
| `GLB-04` | All authed | Profile Menu → `Account Settings` / `Sign Out` | Menu | `SCR-12` / invalidates session → `SCR-01` | Clears auth session token on sign-out | No | Redirects to `SCR-01` cleanly | Toast `"Could not sign out — retry"` | Both |
| `GLB-05` | All authed | Sidebar Bottom CTA (`New Project →` / `Submit Request →`) | Button | Pro: `SCR-13` · Client: Project picker modal → `SCR-27` (or `SCR-15` if Briefing) | Reads active projects for Client picker | No | Opens target creation screen | Empty state if Client has 0 active projects | Role-specific |
| `GLB-06` | Tablet | Rail Collapse / Expand Toggle | Icon button | Toggles sidebar `72px` ↔ `240px` | Persists UI preference locally | No | Smooth width resize, tooltips adapt | Falls back to default collapsed | Both |
| `GLB-07` | Mobile | Top Bar Hamburger / Bottom Nav Tabs | Button / Nav | Slide-over drawer / 4 core routes | Reads unread/action counts | No | Drawer slides in / tab switches cleanly | Esc / backdrop closes drawer | Both |

---

## Authentication & Onboarding (`SCR-01` – `SCR-05`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `AUT-01` | `SCR-01` | `Sign In` submit | Form | `SCR-06` / `SCR-07` / `SCR-05` / pending `SCR-04` | Authenticates credentials; reads user role & onboarding flag | No | Session established; redirects to destination | Neutral error alert (no email enumeration); cooldown on rate limit | Public |
| `AUT-02` | `SCR-01` | `Forgot password?` | Link | `SCR-03` | None | No | Opens reset form | — | Public |
| `AUT-03` | `SCR-02` | Role Card Select (`Creative Professional` / `Client`) | Radio cards | Updates form selection | Local state → sent as user role on submit | No | Selected card highlighted with violet border | Required error on submit if empty | Public |
| `AUT-04` | `SCR-02` | `Create Account` submit | Form | Email verification panel | Creates unverified account & sends verification email | No | Displays `"Check your inbox"` with resend timer | Inline errors (weak password, email taken → link to sign in) | Public |
| `AUT-05` | `SCR-03` | `Send Reset Link` | Form | Confirmation banner | Requests password reset email | No | Neutral confirmation shown | Rate-limit toast / inline email format error | Public |
| `AUT-06` | `SCR-03` | `Save New Password` | Form | `SCR-01` | Validates token & updates password hash | No | Toast `"Password updated — please sign in"` | Expired token card with `Request new link` | Public (valid token) |
| `AUT-07` | `SCR-04` | `Accept Invitation` | Button | `SCR-15` / `SCR-18` / `SCR-21` | Verifies token + matching email; attaches client to project; marks invite `accepted`; writes audit log | No | Toast `"Joined [Project]"` + direct route to next action | Mismatched email blocker / expired / revoked / network retry | Invited email only |
| `AUT-08` | `SCR-04` | `Decline Invitation` | Text button | Declined confirmation view | Marks invite `declined`; notifies Pro; writes audit log | Confirm | Shows calm declined confirmation | Retry toast | Invited email only |
| `AUT-09` | `SCR-05` | `Complete Setup` | Form | `SCR-06` / `SCR-07` | Updates profile name, avatar, timezone, language, digest prefs; sets `onboarding_completed = true` | No | Redirects to dashboard | Field validation / upload retry | Both (new users) |
| `AUT-10` | `SCR-05` | `Skip optional details` | Secondary button | `SCR-06` / `SCR-07` | Sets `onboarding_completed = true` using defaults | No | Redirects to dashboard | Retry toast | Both (new users) |

---

## Dashboards, Directory, Deadlines, Notifications & Settings (`SCR-06` – `SCR-12`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `DSH-01` | `SCR-06` | `+ New Project` | Primary button | `SCR-13` | None | No | Opens Create Project Wizard | — | Pro |
| `DSH-02` | `SCR-06` / `SCR-07` | `Record Voice Brief` | Secondary button | If 1 briefing project: `SCR-16`. If >1: project picker modal → `SCR-16`. If 0 (Pro): prompts create project. | Reads projects eligible for brief editing | No | Launches Sarvam Dictate studio | Shows empty-eligible message guiding next step | Both |
| `DSH-03` | `SCR-06` / `SCR-07` | KPI Metric Card (all 4) | Card link | `SCR-08` with matching preset filter | Reads filtered project count | No | Filters project list to match KPI exactly | Inline retry if count query failed | Both (own KPIs) |
| `DSH-04` | `SCR-06` / `SCR-07` | `Your Projects` Tabs (`All` / `Active` / `In Review` / `Completed`) | Tablist | Updates card list in place | Reads top 5 projects for selected tab | No | Active tab underline/pill shifts; list updates with skeleton | Inline card retry | Both (scoped) |
| `DSH-05` | `SCR-06` | Project Row `•••` Menu (`Open Workspace`, `Invite Client`, `View Scope`, `Archive`) | Menu | `SCR-21`, `SCR-14`, `SCR-22`, or Archive action | Archive updates status to `Archived` + audit event | Confirm (for Archive only) | Navigates or updates list & decrements active KPI | Error toast; row stays unchanged | Pro |
| `DSH-06` | `SCR-06` | `Quick Actions → Invite a Client` | Button | Project selector (if needed) → `SCR-14` | Reads draft/active projects | No | Opens Invite modal | Toast if no projects exist → offers `New Project` | Pro |
| `DSH-07` | `SCR-06` | `Quick Actions → Review Pending Requests` | Button | `SCR-08?filter=open_changes` or direct `SCR-28` if exactly 1 | Reads open requests count | No | Routes straight to pending work | Retry toast | Pro |
| `DSH-08` | `SCR-07` | `Action Required` Card CTA | Primary button | Exact screen (`SCR-20`, `SCR-24`, `SCR-29`, `SCR-31`) | Reads target item ID | No | Opens required action directly | 404/resolved banner refreshes dashboard | Client |
| `DIR-01` | `SCR-08` | Search, Filter Chips, Sort, Grid/List Toggle | Controls | Updates URL query params + filtered list | Queries scoped projects | No | Results update; bookmarkable URL | Empty state + `Clear filters` or error retry | Both (scoped) |
| `CLI-01` | `SCR-09` | `Invite to Project` / `Resend Invite` | Row button | `SCR-14` pre-filled / resends token email | Creates or refreshes invitation token + sends email | Confirm (for Resend) | Toast `"Invitation sent"` + updates timestamp | Inline error banner (invalid/bounced email) | Pro |
| `CAL-01` | `SCR-10` | `Month` / `Agenda` toggle & Event click | Toggle / Card | Switches view / Popover → `Open Project` | Reads scoped milestones & due dates | No | Displays real dates in user timezone | Error retry card | Both (scoped) |
| `NTF-01` | `SCR-11` | `Mark all as read` / Filter Tabs / Item click | Buttons / Tabs | Updates read state / routes to target screen | Updates `read_at` timestamp | No | Unread badges clear to 0 immediately | Reverts state + toast on error | Both |
| `SET-01` | `SCR-12` | `Save Profile` / `Save Preferences` | Form | Stays on tab | Updates user profile, timezone, language, notification toggles | No | Inline `"Saved"` badge + toast | Field errors or save retry banner | Both |
| `SET-02` | `SCR-12` | `Update Password` / `Sign Out Other Devices` | Form / Button | Stays on Security tab | Changes password / revokes other sessions | Confirm (for revoke all) | Confirmation toast | Wrong current password inline error | Both |
| `SET-03` | `SCR-12` | `Request Account Deletion` | Danger button | Confirmation modal | Marks deletion request; preserves immutable shared audit records anonymized per policy (see `Q-09`) | Confirm+Ack | Signs out + email confirmation | Blocked warning if active undelivered projects exist | Both |

---

## Project Setup, Brief Builder, Voice & Approval (`SCR-13` – `SCR-20`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `PRJ-01` | `SCR-13` | `Save as Draft` | Button | `SCR-21` (status: `Draft`) | Inserts project record + initial metadata + audit log | No | Opens Workspace with `"Invite a client to begin"` banner | Field validation inline / retry | Pro |
| `PRJ-02` | `SCR-13` | `Create & Send Invite` | Primary button | `SCR-21` (status: `Briefing` / `Invite Pending`) | Creates project + invite token + sends email + audit log | No | Toast `"Project created & invite emailed"` | If project created but email failed: stays on `SCR-21` with prominent `Retry Invite Email` banner (never loses project!) | Pro |
| `PRJ-03` | `SCR-14` | `Send Invitation` | Form | Closes modal, refreshes `SCR-21` / `SCR-09` | Creates invite token (expires per policy), sends email, audit log | No | Displays copyable invite link + expiry | Duplicate invite warning / invalid email error | Pro |
| `PRJ-04` | `SCR-14` / `SCR-21` | `Revoke Invite` | Button | Updates invite card | Marks token `revoked` + audit log | Confirm | Invite card returns to `"No active invite"` | Retry toast | Pro |
| `BRF-01` | `SCR-15` | Brief Text Section Inputs | Form (autosave) | In place | Saves draft section content + updated author/timestamp | No | Subtle `"Saved just now"` indicator | `"Offline — changes queued locally"` warning + manual `Retry Save` | Both (during `Briefing`/`Clarification`) |
| `BRF-02` | `SCR-15` | `Upload References` Dropzone / URL Add | Uploader / Form | In place | Uploads reference files (type/size validated) or saves URL metadata | No | Shows uploaded chip with preview & remove icon | Rejects unsupported/oversized file clearly; retry failed upload | Both |
| `BRF-03` | `SCR-15` | `Record Voice Note` | Button | `SCR-16` | None | No | Opens recording studio for this project | — | Both |
| `BRF-04` | `SCR-15` | `Structure Brief with Sarvam 105B →` | Primary button | `SCR-18` (with processing state) | Sends saved text + reviewed transcripts + reference summaries to Sarvam 105B; writes draft `v0.x` | Confirm if unreviewed transcript exists | Opens structured draft `SCR-18` with provenance tags | Error banner with `Retry` & `Continue Editing Manually` | Both |
| `VOX-01` | `SCR-16` | `Record` / `Pause` / `Stop` | Circle controls | In place | Captures local browser audio stream | No | Live waveform + timer; creates draft audio clip on stop | Mic permission denied screen with `Upload Audio` fallback | Both |
| `VOX-02` | `SCR-16` | `Upload Audio File` | File input | In place | Accepts supported audio formats & duration | No | Loads into clip list ready to transcribe | Size/format validation message | Both |
| `VOX-03` | `SCR-16` | `Transcribe with Sarvam Dictate →` | Primary button | `SCR-17` (after completion or while polling) | Uploads audio, runs Sarvam Dictate STT job, stores transcript blocks | No | Toast + opens `SCR-17` for human review | Keeps audio blob safe; offers `Retry` or `Download Audio` | Both |
| `TRN-01` | `SCR-17` | Audio Play / Speed / Timestamp Click | Media controls | In place | Reads audio stream | No | Syncs playback with highlighted transcript block | Audio load error with retry | Both |
| `TRN-02` | `SCR-17` | Inline Transcript Edit & `Save Edits` | Editor / Button | In place | Saves corrected transcript text, logs edit flag | No | `"Edits saved"` indicator | Error banner retaining unsaved text | Author (or Pro/Client agreed — see `Q-10`) |
| `TRN-03` | `SCR-17` | `Re-run Transcription` | Secondary button | In place | Re-runs Sarvam Dictate (e.g., corrected language) | Confirm (warns edits overwritten) | Replaces draft blocks with new transcript | Preserves previous text on failure | Author |
| `TRN-04` | `SCR-17` | `Confirm Transcript & Add to Brief →` | Primary button | `SCR-15` (attaches reviewed note) | Marks transcript `reviewed = true` + audit log | No | Note shows green `Reviewed` badge in Brief Builder | Retry toast | Author |
| `TRN-05` | `SCR-17` | `Delete Recording` | Danger icon button | Returns to `SCR-15` | Deletes audio & transcript draft (only before baseline lock) | Confirm | Removed from brief inputs | Retry toast | Author |
| `STR-01` | `SCR-18` | Inline Edit Requirement (`REQ-XX`) / `Add Requirement` | Inline form | In place | Creates/updates draft `v0.x`; invalidates any stale approval | No | Version increments (`v0.2 → v0.3`); author badge updates | Inline validation / save retry | Both (before lock) |
| `STR-02` | `SCR-18` | `Source` Provenance Pill | Chip button | Opens right source drawer | Reads linked transcript excerpt / file ref / typed input | No | Highlights exact origin text | `"Source clip removed"` fallback message | Both |
| `STR-03` | `SCR-18` | `Flag for Clarification` | Icon button | Opens `SCR-19` pre-linked to `REQ-XX` | Creates clarification item draft | No | Opens thread composer | Retry toast | Both |
| `STR-04` | `SCR-18` | `Regenerate Draft` | Secondary button | In place (new `v0.x`) | Calls Sarvam 105B again; preserves prior draft version in history | Confirm | New draft loads with compare option | Keeps prior draft intact on failure | Both |
| `STR-05` | `SCR-18` | `Send for Dual Approval →` | Primary button | `SCR-20` | Sets project `Pending Brief Approval`; freezes editable draft snapshot; notifies other party | Confirm (lists open clarification count if >0) | Both parties see approval screen | Blocked/warning if 0 deliverables defined | Both |
| `CLR-01` | `SCR-19` | `Ask Clarification` / `Reply` | Form | In place | Inserts thread/reply + notifies other party | No | Appears immediately in thread; unread dot for recipient | Retains draft text + retry | Both |
| `CLR-02` | `SCR-19` | `Apply Resolution to Brief` | Primary button | Opens mini diff preview → updates `REQ-XX` | Updates linked brief draft item; marks thread `Resolved`; logs audit event | Confirm | Green `Resolved` badge + updated `v0.x` | Error toast; thread stays open | Both |
| `CLR-03` | `SCR-19` | `Reopen Thread` | Secondary button | In place | Sets thread `Open` again | No | Moves back to `Open` filter | Retry toast | Both |
| `APP-01` | `SCR-20` | `Approve Brief v0.x` | Primary button | If 1/2: stays on `SCR-20` awaiting partner. If 2/2: `SCR-22` locked banner. | Records actor signature + timestamp + version ID. On 2/2: creates immutable `v1.0` snapshot + content hash + sets project `In Progress` + audit log | Confirm+Ack | 1/2: `"Waiting for [Partner]"` · 2/2: `"Baseline v1.0 Locked"` | Stale-version conflict error forces reload of latest draft | Both |
| `APP-02` | `SCR-20` | `Request Changes / Return to Clarification` | Secondary button | `SCR-19` | Voids any pending approval signature on `v0.x`; sets `Clarification Needed`; notifies partner | Confirm | Opens clarification composer | Retry toast | Both |

---

## Workspace, Deliverables & Revisions (`SCR-21` – `SCR-26`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `WKS-01` | `SCR-21` | Workspace Sub-Nav Tabs (`Overview`, `Scope Baseline`, `Deliverables`, `Revisions`, `Change Requests`, `History`) | Tablist | `SCR-21`..`SCR-26` | Reads tab counts | No | Instant view switch with shared header | Route error fallback | Both |
| `WKS-02` | `SCR-21` | Stage-Adaptive Primary CTA | Primary button | Next logical screen for current stage | Reads project stage + role | No | Routes straight to bottleneck action | — | Role-specific |
| `SCP-01` | `SCR-22` | Version Switcher Dropdown | Select | Loads `/scope/[version]` | Reads selected immutable baseline snapshot | No | Displays read-only snapshot + lock certificate | Error banner with retry | Both |
| `SCP-02` | `SCR-22` | `Compare Versions` | Button | `SCR-25` diff tab | Reads two selected versions | No | Highlights Added / Modified / Removed | Disabled when only 1 version exists | Both |
| `SCP-03` | `SCR-22` | `Export PDF` | Button | Triggers download | Generates formatted printable baseline view | No | PDF downloaded | Toast with fallback `Browser Print` | Both |
| `DLV-01` | `SCR-23` | `+ Upload Deliverable` / `Upload New Version` | Button / Drawer | Upload drawer | Validates & uploads file(s) or external URL; links `REQ-XX`; increments version; notifies Client; writes audit log | No | Deliverable card updates (`In Review`) | Retains form metadata; per-file retry button | Pro only |
| `DLV-02` | `SCR-23` / `SCR-24` | `Download File` / `Open External Link` | Button / Link | Downloads asset / opens safe new tab | Logs download link request | No | File saves / opens | Expired signed URL auto-refreshes + retries once | Both |
| `REV-01` | `SCR-24` | Deliverable Version Dropdown / `Compare v1 vs v2` | Select / Toggle | Updates preview canvas | Reads deliverable version asset | No | Smoothly swaps or places images side-by-side | Fallback text if format not previewable | Both |
| `REV-02` | `SCR-24` | `Approve Deliverable` | Primary button | In place (updates status) | Marks deliverable version `Approved`; notifies Pro; writes audit log | Confirm | Green `Approved` badge; updates `SCR-31` checklist | Retry toast | Client only |
| `REV-03` | `SCR-24` | `Request Feedback / Revision` submit | Form | Creates item in `SCR-26` (or redirects nudge to `SCR-27`) | Creates `Correction` (0 round cost) or `Included Revision` (uses 1 round) + notifies Pro | No | Item appears in feedback list & `SCR-26` | Warns if revision cap hit → links `SCR-27` | Client only |
| `REV-04` | `SCR-24` | `Flag as Potential Scope Change` | Secondary button | Pre-filled `SCR-27` / `SCR-28` | Links feedback item to new Change Request; notifies Client transparently | Confirm | Opens Scope Comparison flow | Retry toast | Pro only |
| `HIS-01` | `SCR-25` | `Scope Versions` / `Audit Timeline` Tabs & Export | Tabs / Button | In place / CSV or PDF download | Reads immutable version snapshots & audit logs | No | Displays diff / filterable event list | Retry banner | Both |
| `RRT-01` | `SCR-26` | `Mark Addressed` / `Verify Fixed` | Row button | Updates item status | Pro marks `Addressed` (linked to deliverable version); Client marks `Verified` | No | Updates open round counter | Retry toast | Pro (Addressed), Client (Verify) |

---

## Change Requests, Scope Comparison & Amendments (`SCR-27` – `SCR-30`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `CHG-01` | `SCR-27` | `Record Voice Context` | Button | Inline `SCR-16` → `SCR-17` | Attaches reviewed transcript to request draft | No | Transcript populates request description | Fallback to typing | Client (or Pro logging) |
| `CHG-02` | `SCR-27` | `Submit Change Request` | Primary button | `SCR-28` (analyzing state) | Creates `CR-XX` pinned to current locked baseline `v1.x`; triggers Sarvam 105B comparison job; notifies Pro; audit log | No | Opens `SCR-28` with live AI progress | Saves request even if AI job fails (manual fallback) | Client (or Pro logging) |
| `CMP-01` | `SCR-28` | Cited `REQ-XX` Pill Click | Link | `SCR-22#REQ-XX` (or drawer) | Reads baseline requirement text | No | Highlights exact requirement used by AI | `"Requirement archived"` fallback | Both |
| `CMP-02` | `SCR-28` | `Confirm Classification` / `Override Classification` | Radio + Textarea + Button | Updates badge, unlocks `SCR-29` | Stores Pro's reviewed classification + required override reason; reveals Pro review to Client | No | Status updates to `Reviewed · Ready for Decision` | Requires reason text when overriding AI | Pro only |
| `CMP-03` | `SCR-28` | `Ask Clarification` (for `Unclear Request`) | Button | Focused clarification thread inside `SCR-28` | Posts question to requester; pauses decision recording | No | Status `Needs Clarification`; requester notified | Retry toast | Both |
| `CMP-04` | `SCR-28` | `Re-run AI Comparison` | Secondary button | In place | Calls Sarvam 105B again using clarified context; keeps prior AI result in audit trail | Confirm | Loads fresh rationale + timestamp | Keeps previous result on error | Pro only |
| `DEC-01` | `SCR-29` | `Record My Decision` | Primary button | Waiting state (1/2) · `SCR-26` (if Included/Correction) · `SCR-30` (if Amendment) · `SCR-28` (if Declined) | Writes actor decision + written note + timestamp + audit log | Confirm+Ack | 1/2: waits for partner · 2/2 match: executes path · 2/2 conflict: `Needs Alignment` banner | Version mismatch reload prompt | Both |
| `AMD-01` | `SCR-30` | `Confirm & Lock Baseline v1.x` | Primary button | `SCR-22` (new version active) | Freezes new immutable snapshot `v1.x`, marks prior `Superseded`, updates milestones/deliverables/rounds, writes audit log | Confirm+Ack | Green `Baseline v1.x Locked` banner + partner notification | Conflict reload prompt if altered | Both |

---

## Final Delivery & Completion (`SCR-31` – `SCR-32`)

| Action ID | Screen | Control & Label | Type | Opens / Navigates To | Data Read / Changed | Confirm | Success State | Failure State | Roles |
|---|---|---|---|---|---|---|---|---|---|
| `FIN-01` | `SCR-31` | `Submit Final Delivery for Acceptance` | Primary button | `SCR-21` (status: `Final Review`) | Bundles delivery links/files, sets project `Final Review`, notifies Client, writes audit log | Confirm (warns if any baseline item unapproved) | Status becomes `Final Review`; Client gets `Action Required` | Blocks if 0 files attached; retry toast | Pro only |
| `FIN-02` | `SCR-31` | `Accept Final Delivery & Complete Project` | Primary button | `SCR-32` | Marks project `Completed`, stores acceptance timestamp + client name + final baseline ref, writes audit log | Confirm+Ack | Opens `SCR-32` Completion & Permanent Record | Retry toast; project remains `Final Review` | Client only |
| `FIN-03` | `SCR-31` | `Request Final Issue Fix` | Secondary button | Opens issue modal → `SCR-26` / `SCR-24` | Creates final review issue (`Correction` or `Revision`), sets project back to `Revision Requested`, notifies Pro | Confirm | Notifies Pro with exact missing/broken item | Retry toast | Client only |
| `CMP-10` | `SCR-32` | `Export Project Record (PDF)` / `Export History (CSV)` | Buttons | Downloads file | Compiles baseline, approvals, amendments, deliverables, audit timeline | No | File downloaded | Error toast + retry | Both |
| `CMP-11` | `SCR-32` | `Archive Project` | Secondary button | `SCR-08` | Sets `Archived` (read-only preserved forever) + audit log | Confirm | Removed from active dashboard counts | Retry toast | Pro only |
| `CMP-12` | `SCR-32` | `Start Follow-On Project` | Primary button | `SCR-13` pre-filled with client | Reads client record only (clean new brief) | No | Opens Create Project Wizard | — | Pro only |
