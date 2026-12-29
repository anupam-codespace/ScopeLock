# 01 — Design System & Visual Reference Review

> **Stage 1 Deliverable (Design-Only)** · No application code, packages, database schemas, or APIs are created in this stage.
>
> **Workspace inspection note:** At Stage 1 start, `/Users/anupamsaha/Desktop/Hacathon/ScopeLock` had 0 commits and no existing `docs/` folder. This package is derived from the Stage 1 prompt specification and the two attached ScopeLock dashboard reference mockups.

---

## 1. Visual Reference Audit

### Reference Sources
- **Reference A** (`media_1798547692583_1637ccdb.jpg`): Clean executive layout, strong navy sidebar with promo glass card, compact 4-KPI strip, project table card, right rail with Deadlines, Voice/AI Brief Assistant card (waveform + mic), and Quick Actions.
- **Reference B** (`media_1798547692601_6b2a860a.jpg`): Adds Templates nav item, hero trust strip, tabs inside "Your Projects" (`All / Active / In Review / Completed`), color-coded due-date pills, cleaner sidebar CTA (`New Project →`), and compact Activity feed.

### Keep / Refine / Remove Decisions

| Element | Decision | Rationale |
|---|---|---|
| Deep navy fixed sidebar + violet active nav pill | **Keep** | Strong brand anchor, clear separation from warm-ivory workspace canvas. |
| Hexagon/shield `S` monogram + `ScopeLock` wordmark | **Keep** | Matches "lock your scope" concept; render as crisp inline SVG, never raster image. |
| Warm ivory / soft tinted canvas + pure white rounded cards + restrained shadows | **Keep** | Calm, editorial, premium SaaS aesthetic with strong content readability. |
| Creative violet primary action buttons | **Keep** | High-contrast single focal color for primary CTAs (`+ New Project`, `Approve Brief`, `Submit`). |
| `Your Projects` tabs (`All`, `Active`, `In Review`, `Completed`) from Ref B | **Keep** | Essential real usability filter directly on dashboard. |
| Color-coded urgency pills (`Due in 3 days`, etc.) from Ref B | **Keep** | Faster triage than plain red text, paired with real ISO date tooltip/subtitle. |
| Compact sidebar bottom CTA (`New Project →`) from Ref B | **Refine** | Replace marketing "Learn more →" fluff in Ref A with role-aware primary action (`New Project` for Pro, `Submit Request` / `Review Pending` for Client). |
| Hero banner | **Refine** | Full-height welcoming hero only for first-run / empty-state onboarding. Once a user has ≥1 project, collapse to a compact action header strip (`Greeting + New Project + Record Voice Brief`) so KPIs and project list sit above the fold on 1280×720 / 1440×900 laptops. Drop "Watch Demo" button unless an actual demo exists (see Q-12). |
| AI Assistant robot mascot card (Ref B) | **Remove** | Violates "no generic AI chatbot interface or excessive decoration." Replace with clean, grounded **Voice Brief Capture** card (Ref A waveform concept, refined without decorative fluff) and **Pending Scope Reviews** card linking directly to `SCR-28`. |
| Hardcoded KPI numbers & fake sparklines / deltas (`12`, `↑ 12%`, `↑ +0`) | **Remove** | Ref A (12 total vs 7+3+5) and Ref B (5 total vs 3+2+1) are internally inconsistent. Replace with live server-derived counts and unambiguous definitions. Omit sparklines and `%` deltas until historical snapshots exist (≥30 days). |
| Mismatched dates (`Jun 15, 2026` next to `Due in 3 days`) | **Remove** | Compute relative deadlines from `due_date` and user timezone dynamically. |
| Example names (`NovaTech Solutions`, `Priya Sharma`, `Rohan Mehta`, `Dreamscape Media`, etc.) | **Remove** | Never copy reference placeholder names, dates, or stats into product specs or UI copy. |
| `Templates` sidebar link (Ref B) | **Defer / Optional** | Include in Phase 2 or under `Settings → Brief Templates`? Flagged in `06-design-review-and-open-questions.md` (`Q-05`). Excluded from primary nav in Stage 1 core to keep nav crisp (5 items Pro, 5 items Client). |

---

## 2. Design Tokens

All values below are design specifications (not code). Contrast ratios are calculated against intended foreground/background pairs to guarantee **WCAG 2.1 AA** (≥4.5:1 body text, ≥3:1 large text & UI controls).

### 2.1 Color Palette

#### Surfaces & Neutrals
| Token | Hex | Usage | Contrast Pairing |
|---|---|---|---|
| `nav-bg` | `#121536` | Deep navy sidebar background | `#FFFFFF` text: **16.5:1** |
| `nav-surface` | `#1B1F4B` | Sidebar promo card / hover surface | `#E2E5F6` text: **12.1:1** |
| `nav-border` | `#272C61` | Hairline divider inside sidebar | UI separator |
| `nav-text-muted` | `#B4B9DC` | Inactive sidebar icons & labels | On `#121536`: **8.9:1** |
| `canvas-warm` | `#F7F5F2` | Primary warm ivory app background | `#181B2E` text: **15.8:1** |
| `canvas-tint` | `#F2EFFA` | Subtle lavender section tint (voice card, AI rationale block) | `#181B2E` text: **14.7:1** |
| `surface-card` | `#FFFFFF` | Primary cards, modals, tables, inputs | `#181B2E` text: **16.9:1** |
| `surface-subtle` | `#F3F2F7` | Table header tint, inactive chips, read-only fields | `#4A4E69` text: **7.1:1** |
| `border-default` | `#E4E2EC` | Default card & input border (1px) | Subtle separation |
| `border-strong` | `#C7C3D6` | Input hover, table separators, focus ring fallback | **3.0+:1** on white for interactive borders |
| `text-primary` | `#181B2E` | Headings, primary labels, numeric KPIs | On `#FFFFFF`: **16.9:1** |
| `text-secondary` | `#4A4E69` | Body text, descriptions, timestamps | On `#FFFFFF`: **8.0:1** |
| `text-muted` | `#646880` | Captions, placeholders, metadata | On `#FFFFFF`: **5.5:1** |

#### Brand & Primary Actions
| Token | Hex | Usage | Contrast Pairing |
|---|---|---|---|
| `brand-violet` | `#5B3DF5` | Primary CTA fill, active sidebar pill, key links | `#FFFFFF` text: **5.5:1** |
| `brand-violet-hover` | `#492DD9` | Hover/pressed primary button | `#FFFFFF` text: **7.1:1** |
| `brand-violet-soft` | `#EFEAFE` | Active filter bg, icon chip fill, selected row | `#3E24B8` text: **7.5:1** |
| `brand-focus` | `#5B3DF5` | 2px outline + 2px `#FFFFFF` offset on `:focus-visible` | Clear keyboard ring on light & dark surfaces |

#### Semantic & Status Colors
| Token | Fill (Soft) | Text / Icon | Solid Accent | Usage |
|---|---|---|---|---|
| `status-success` | `#E8F7EF` | `#136B42` (6.3:1) | `#1B8F58` | Approved, Completed, Baseline Locked, Included Revision |
| `status-info` | `#E9F1FE` | `#1B4FA3` (7.1:1) | `#2F6FE4` | In Progress, Active, Correction |
| `status-warning` | `#FEF3E2` | `#8F4B05` (6.4:1) | `#D97706` | Pending Approval, Needs Review, Timeline Change, Unclear Request |
| `status-purple` | `#F1ECFE` | `#5227B8` (7.6:1) | `#6E41E2` | Revision Requested, Format Change, AI-Drafted (needs human review) |
| `status-danger` | `#FDECEC` | `#A12020` (6.9:1) | `#DC2626` | Overdue, Error, Rejected, Unread Badge, Potentially Additional Deliverable |
| `status-neutral` | `#F1F1F5` | `#4A4E69` (7.2:1) | `#71758E` | Draft, Archived, Cancelled, Expired Invite |

> **Accessibility rule:** Never rely on color alone. Every badge pairs **icon + explicit text label + tinted background**.

---

### 2.2 Typography

- **Primary Sans:** `Inter` (fallback: `ui-sans-serif, system-ui, -apple-system, sans-serif`) — loaded cleanly with tabular figures (`font-variant-numeric: tabular-nums`) for KPIs, version numbers, and dates.
- **Editorial Accent (selective only):** `Fraunces` (soft optical weight 500–600) or `Instrument Serif` — reserved *strictly* for first-run welcome headlines, auth brand panel statement, baseline-lock confirmation title, and project completion title. Never used for dense UI, tables, forms, badges, or KPIs.
- **Monospace (IDs & hashes only):** `JetBrains Mono` / `ui-monospace` — for requirement IDs (`REQ-04`), baseline hashes/version stamps (`v1.0-LOCKED`), and audit event IDs.

| Style | Size (Desktop / Mobile) | Line Height | Weight | Tracking | Usage |
|---|---|---|---|---|---|
| `Display / Hero` | 30px / 24px | 1.2 | 700 | `-0.02em` | First-run welcome / auth headline |
| `Page Title (H1)` | 24px / 20px | 1.25 | 700 | `-0.015em` | Workspace header, screen titles |
| `Section Title (H2)` | 18px / 17px | 1.3 | 600 | `-0.01em` | Card headers (`Your Projects`, `Approved Scope`) |
| `Card Title (H3)` | 15px / 15px | 1.35 | 600 | `0` | Project rows, deliverable titles, modals |
| `Body` | 14px / 14px | 1.5 | 400 | `0` | Brief text, AI rationale, forms, descriptions |
| `Body Strong` | 14px / 14px | 1.5 | 500 | `0` | Table primary cell, buttons, nav items |
| `Label / Meta` | 12px / 12px | 1.4 | 500 | `0.01em` | Badges, timestamps, helper text, form labels |
| `KPI Figure` | 28px / 24px | 1.15 | 700 | `-0.02em` | Dashboard metric counts (`tabular-nums`) |
| `Overline / Tag` | 11px / 11px | 1.2 | 600 | `0.04em` | Baseline version stamp, requirement IDs (`REQ-01`) |

---

### 2.3 Spacing, Radii, Elevation & Layout Grid

- **Base spacing unit:** `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48`).
- **Outer page padding:** Desktop `28px` / Tablet `20px` / Mobile `16px`.
- **Card internal padding:** Desktop `20–24px` / Mobile `16px`.
- **Card grid gap:** Desktop `20px` / Tablet `16px` / Mobile `12px`.
- **Border radii:**
  - App cards & banners: `16px`
  - Nested cards / callouts / project rows: `12px`
  - Inputs, selects, textareas, secondary buttons: `10px`
  - Primary CTA pills & status badges: `9999px` (full pill) for badges and main CTAs; `10px` for dense table/form buttons
  - Avatars: `9999px`; Deliverable thumbnails: `10px`
- **Elevation (restrained):**
  - `shadow-none`: nested blocks inside cards (use `1px solid border-default`)
  - `shadow-card`: `0 1px 2px rgba(18, 21, 54, 0.04), 0 4px 14px rgba(18, 21, 54, 0.04)`
  - `shadow-popover`: `0 10px 28px rgba(18, 21, 54, 0.12), 0 2px 6px rgba(18, 21, 54, 0.05)`
  - `shadow-modal`: `0 20px 50px rgba(18, 21, 54, 0.22)`
- **Z-index layers:** Base `0`, Sticky Header/Bar `20`, Sidebar Drawer `40`, Popover/Menu `50`, Modal `60`, Toast `70`.
- **Breakpoints:**
  - **Mobile:** `360px – 767px` (single column, bottom nav bar + slide-over menu)
  - **Tablet:** `768px – 1279px` (72px collapsed icon rail or toggleable drawer, 2-col KPIs, responsive stack)
  - **Desktop:** `≥ 1280px` (240px fixed sidebar, max content width `1360px` centered inside workspace pane, 4-col KPIs, ~68/32 dashboard split)

---

## 3. Iconography Style (Lucide-Style)

Use a single consistent outline icon set (Lucide, 24×24 viewBox, `1.75px` stroke width, round caps/joins). Standard sizes: `16px` inline/badges, `18px` buttons, `20px` nav items, `24px` empty states/KPI icon chips.

| Concept | Icon Name |
|---|---|
| Dashboard | `LayoutDashboard` |
| Projects | `FolderKanban` |
| Clients | `Users` |
| Deliverables | `Package` |
| Brief / Document | `FileText` |
| Immutable Baseline / Scope Lock | `ShieldCheck` / `Lock` |
| Voice Recording | `Mic` / `Square` / `Waveform` (`AudioLines`) |
| Transcription | `Captions` / `FileAudio` |
| AI Analysis (Sarvam 105B) | `Sparkles` (restrained — never cartoon bots) |
| Revisions | `RefreshCw` |
| Change Request / Comparison | `GitCompareArrows` / `ArrowLeftRight` |
| Clarification / Comment | `MessageSquareText` |
| Approval / Decision | `CheckCircle2` / `Scale` |
| Upload / Download | `Upload` / `Download` |
| Version History | `History` |
| Deadline / Calendar | `CalendarClock` |
| Notifications | `Bell` |
| Settings | `Settings` |
| Warning / Unclear | `AlertTriangle` |
| Out-of-Scope / Additional | `PlusCircle` |
| Format Change | `SlidersHorizontal` |
| Error / Reject | `XCircle` |
| Security / Audit | `ScrollText` |

---

## 4. Complete Status & Classification Taxonomy

### 4.1 Project Lifecycle Statuses
| Status | Badge Style | Meaning | Next Valid Transitions |
|---|---|---|---|
| `Draft` | Neutral | Created by Pro, no active client brief locked yet | `Invite Sent`, `Archived` |
| `Briefing` | Info | Client invited/accepted; brief drafting, voice recording, or AI structuring in progress | `Clarification Needed`, `Pending Brief Approval` |
| `Clarification Needed` | Warning | Open questions exist on draft brief version | `Pending Brief Approval`, `Briefing` |
| `Pending Brief Approval` | Warning | Draft brief frozen for dual-party sign-off (0/2 or 1/2 signed) | `Baseline Locked`, `Clarification Needed` |
| `In Progress` | Info | Baseline `v1.0` locked; Pro executing work & uploading deliverables | `In Review`, `Change Requested`, `Completed` (via Final Delivery) |
| `In Review` | Purple | One or more deliverables awaiting client feedback/approval | `Revision Requested`, `In Progress`, `Final Review` |
| `Revision Requested` | Purple | Active included revision round opened by client | `In Progress`, `In Review` |
| `Final Review` | Warning | Final delivery package submitted for acceptance | `Completed`, `Revision Requested` |
| `Completed` | Success | Client accepted final delivery; project read-only archive | `Archived` (optional) |
| `Archived` | Neutral | Hidden from active lists; full immutable history retained | Read-only forever (or unarchive to `Completed`) |

> *Note:* `Change Request Open` is displayed as a secondary indicator chip alongside the project status (e.g., `In Progress` + `1 Change Request`) so an open change request never hides core delivery progress.

### 4.2 Scope Version / Baseline Badges
- `Draft Brief (v0.x)` — Neutral dashed pill, editable via builder or AI structuring.
- `Awaiting Both Approvals` — Warning pill, shows explicit sign-off tally (`1 of 2 approved`).
- `Locked Baseline (v1.0)` — Success pill with `Lock` icon; immutable snapshot with timestamp + SHA-style integrity hash prefix.
- `Amended Baseline (v1.1, v2.0, ...)` — Success pill with `ShieldCheck` icon + link `Compare with v1.0`.
- `Superseded (v1.0)` — Neutral muted pill when a newer amended baseline replaces it (still fully viewable).

### 4.3 Request Classification Taxonomy (6 Distinct States)

Normal revisions **must never** automatically become additional scope. Every request assessed by Sarvam 105B (and confirmed/overridden by humans) receives one of these six explicit states:

| Classification | Visual Badge | Scope Impact Default | Human Action Required |
|---|---|---|---|
| **Correction** | Info (`Wrench`) — *"Defect / error against approved brief"* | **No extra scope** (Pro fixes) | Pro acknowledges & uploads fix (does **not** consume included revision round). |
| **Included Revision** | Success (`RefreshCw`) — *"Within agreed deliverable & revision cap"* | **No extra scope** (uses 1 round if round cap applies) | Tracked inside deliverable revision tracker (`Round 1 of 2`). |
| **Potentially Additional Deliverable** | Danger (`PlusCircle`) — *"New asset/item outside baseline"* | **Likely scope change** | Pro reviews AI evidence; parties record decision (Approve as Amendment / Decline / Reclassify). |
| **Timeline Change** | Warning (`CalendarClock`) — *"Alters deadline, milestone, or turnaround"* | **Schedule impact** | Pro assesses schedule feasibility; approved amendment updates dates. |
| **Format Change** | Purple (`SlidersHorizontal`) — *"New file type, ratio, resolution, or export"* | **Check baseline specs** | Compare against baseline deliverable format spec; may be included or amended. |
| **Unclear Request** | Warning (`HelpCircle`) — *"Insufficient detail to classify"* | **Paused pending clarification** | Returns to clarification Q&A thread; cannot lock decision until clarified or reclassified. |

---

## 5. Role-Based Navigation Architecture

### 5.1 Desktop Sidebar (240px fixed, `#121536`)

**Professional Role (`pro`)**
1. `Dashboard` (`SCR-06`)
2. `Projects` (`SCR-08`) — with optional count badge of active projects
3. `Clients` (`SCR-09`)
4. `Deadlines` (`SCR-10`) — calendar/list view of real due dates
5. `Notifications` (`SCR-11`) — real unread count badge
6. `Settings` (`SCR-12`)
- Bottom action card: `New Project →` primary violet button + subtle secondary link `Record Voice Brief`
- Profile footer: Avatar, Name, `"Creative Professional"`, dropdown (`Account Settings`, `Notification Preferences`, `Sign Out`).

**Client Role (`client`)**
1. `Dashboard` (`SCR-07`)
2. `My Projects` (`SCR-08`, scoped to invited projects only)
3. `Approvals & Reviews` (`SCR-08?filter=needs_my_action` — focused queue for pending briefs, deliverables, change decisions, final delivery)
4. `Deadlines` (`SCR-10`, scoped to client's projects)
5. `Notifications` (`SCR-11`) — real unread count badge
6. `Settings` (`SCR-12`)
- Bottom action card: `Submit Request →` (opens project picker → `SCR-27`) or `Create Voice Brief` when an invited project is awaiting requirements
- Profile footer: Avatar, Name, `"Client"`, dropdown (`Account Settings`, `Notification Preferences`, `Sign Out`).

> Clients **never** see `Clients` directory, other clients' projects, internal Pro notes, or Pro-only workspace settings.

### 5.2 Tablet (768–1279px)
- Left rail collapses to `72px` icon-only sidebar with hover/focus tooltips and expand toggle (`Menu` icon). Profile avatar and unread dot stay anchored.

### 5.3 Mobile (360–767px)
- Fixed top bar (`56px`): `Menu` drawer trigger, `ScopeLock` compact wordmark / current page title, `Bell` icon (unread badge), optional contextual back arrow on nested screens.
- Fixed bottom navigation bar (`64px` + safe-area inset) with **4 primary destinations**:
  - **Pro:** `Home`, `Projects`, `Deadlines`, `Alerts` (+ `Clients` & `Settings` inside drawer/profile sheet).
  - **Client:** `Home`, `Projects`, `Actions` (pending approvals/reviews badge), `Alerts` (+ `Settings` inside drawer/profile sheet).
- Primary contextual actions (e.g., `Approve Brief`, `Record Voice`, `Submit Request`) live in a sticky bottom bar *above* the safe area inside detail screens, hiding the bottom tab bar during focused tasks (like `SCR-16` Voice Recorder or `SCR-20` Approval signing) so touch targets never crowd.

---

## 6. Motion, Focus & Accessibility Standards

- **Transitions:** Fast and restrained (`150ms` hover/color, `220ms` drawer/modal slide+fade). Respect `prefers-reduced-motion: reduce`.
- **Keyboard:** Logical tab order across sidebar → top bar → primary content → right rail. Escape closes modals/popovers and restores focus to trigger. Arrow keys navigate tabs (`role="tablist"`).
- **Focus Ring:** Visible `2px solid #5B3DF5` with `2px` offset on light canvas; `2px solid #FFFFFF` on dark navy sidebar.
- **Touch Targets:** Minimum `44×44px` hit area on mobile/tablet for every button, icon action, tab, and nav link.
- **Contrast:** All body text ≥ `4.5:1`; all badges, captions, and muted timestamps ≥ `4.5:1`; disabled controls clearly marked with `aria-disabled="true"` and descriptive tooltip where helpful.
- **Form Errors:** Inline error messages linked with `aria-describedby`, error summary at top on multi-field submit failure, focus moved to first invalid field.
- **Live Regions:** `aria-live="polite"` for transcription updates, AI structuring completion, upload progress, and toast notifications; `aria-live="assertive"` for blocking errors.

---

## 7. Warmth, Personality & Human Character

ScopeLock should feel like a thoughtfully crafted creative studio space where professionals and clients enjoy collaborating — calm, warm, clear, and confident, never sterile, overly corporate, or cluttered with gimmicks.

### 7.1 Canvas Rhythm (Breaking "Box Fatigue")
- **Not every section is a white rectangle.** Alternate between:
  - *Open warm ivory canvas (`#F7F5F2`)* for page headers, welcome greetings, milestone progress strips, and long-form brief prose separated by calm whitespace & hairline rules (`border-default`).
  - *Pure white elevated cards (`#FFFFFF`)* for actionable lists, project tables, forms, and decision blocks.
  - *Soft tinted bands (`#F2EFFA` lavender or `#FAF8F4` cream)* for supportive moments: voice capture prompts, AI drafting rationale, reassurance notices, and completion recaps.
  - *Warm left-accent rule (`3px solid` violet/sage/amber)* on quoted client requests, resolved clarifications, and baseline lock summaries instead of nested double-bordered boxes.

### 7.2 Creative Identity: Illustrations & Authentic Imagery
- **Illustration Palette Discipline:** Use **one** cohesive editorial illustration style (clean geometric forms, soft paper-grain or crisp matte shapes, subtle ink linework) restricted to our core palette: deep navy (`#121536`), creative violet (`#5B3DF5`), soft lavender (`#EFEAFE`), warm ivory (`#F7F5F2`), and muted accents (`#E8F7EF` sage / `#FEF3E2` amber). No random colors, cartoon mascots, or floating 3D robot bots.
- **Purposeful Illustration Moments (6 max — never filler):**
  1. `Auth Brand Panel (SCR-01/02)` — abstract creative drafting desk / locked brief motif.
  2. `First-Run Welcome Hero (SCR-06/07)` — refined creative tools motif (storyboard frame, pen nib, audio wave, shield check).
  3. `Empty States` — light single-tone spot illustrations (open sketchbook for `0 projects`, calm envelope for `no invites`, neat desk for `all caught up`).
  4. `Voice Capture Intro (SCR-16)` — clean minimal waveform ring responding gently to real mic input.
  5. `Baseline Locked Moment (SCR-20/22)` — understated ribbon/seal + shield motif.
  6. `Project Completed (SCR-32)` — crisp archival portfolio folder motif.
- **Authentic Creative Imagery:** Support real project cover thumbnails (uploaded artwork, brand mockups, stills) with gentle rounded frames (`10px`). When no cover exists, render a warm, restrained monogram tile (e.g., muted violet/navy/sage tint + project initials) — never fake stock photos.

### 7.3 Voice, Tone & Microcopy Guidelines
- **Personality:** Warm, clear, encouraging, grounded, and respectful of both parties' craft and time.
- **Hard Guardrails:** No emojis, no cheesy hype ("Awesome sauce!", "You crushed it!"), no robotic jargon (`"Mutation persisted"`, `"LLM inference complete"`, `"Payload rejected"`), and no repeating the same tagline across every screen.

| Moment | Avoid (Robotic / Sterile) | Use (Warm & Human) |
|---|---|---|
| Empty Pro Dashboard | `0 records found in projects table.` | `Your studio is ready. Start your first project whenever you like.` |
| Empty Client Dashboard | `No assigned entities.` | `Nothing here yet. Once a creative professional invites you, your projects will appear right here.` |
| Brief Builder Intro | `Input required parameters to execute brief parser.` | `Share the idea your way — write it out, talk it through, or drop in a few references.` |
| AI Structured Brief Ready | `AI output generated. Verify payload.` | `Here is a structured draft based on what you shared. Take a look together and refine anything that feels off.` |
| Clarification Needed | `Validation error: ambiguous tokens detected.` | `A couple of details could use a quick check so everyone is on the same page.` |
| Dual Approval Waiting | `Status: PENDING_COUNTERPARTY_ACK` | `Your approval is recorded. We've let [Name] know it's ready for their sign-off.` |
| Baseline Locked | `Object frozen. Read-only mode enabled.` | `You're both aligned. Baseline v1.0 is now locked as your shared reference.` |
| Revision Cap Reached | `MAX_ROUNDS_EXCEEDED (2/2)` | `You've used both included revision rounds. Need another tweak or addition? Submit a request so you can agree on next steps together.` |
| AI Scope Assessment | `Classification: OUT_OF_SCOPE (0.91)` | `This looks like it may go beyond the original brief — here is why, and the exact part we compared it against.` |
| AI Unavailable | `503 Sarvam API timeout.` | `We couldn't generate an automatic comparison right now. Nothing was lost — you can still review and decide side by side.` |
| Final Delivery Accepted | `Project state transitioned to CLOSED.` | `That's a wrap. The final delivery is accepted, and the full project record stays saved for you both.` |
| Next-Step Guidance | *(Silent redirect or dead end)* | Always pair completed actions with one clear sentence on what happens next + a direct button. |

### 7.4 Microinteractions & Tactile Feedback
- **Hover & Selection:** Cards gain a gentle `1px` border shift (`border-default` → `border-strong`) and subtle shadow deepening (`150ms ease-out`) — no bouncy scaling. Active sidebar pill and tab underline slide smoothly (`200ms cubic-bezier(0.2, 0.8, 0.2, 1)`).
- **Satisfying Moments (restrained):**
  - *Baseline lock (`SCR-20`):* One calm `280ms` check/shield stroke reveal + soft sage wash fade (zero confetti cannons).
  - *Transcript confirmed (`SCR-17`):* Gentle green pill transition (`Needs Review` → `Reviewed`).
  - *Deep-link citation (`SCR-22#REQ-XX`):* Soft `1.2s` lavender tint pulse guiding the eye to the exact requirement the AI cited.
  - *Mic recording (`SCR-16`):* Smooth real-time amplitude bars tied strictly to live audio levels.
  - *Final acceptance (`SCR-32`):* Warm understated fade-in of the completed archive seal + clear next-step links.
- **Motion Discipline:** All non-essential transitions disable cleanly under `prefers-reduced-motion: reduce`; state changes remain instant and legible.

