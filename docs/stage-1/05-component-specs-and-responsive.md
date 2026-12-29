# 05 — Reusable Component Specs & Responsive Layouts

> All components are designed as **native, reusable UI components** — never screenshots as backgrounds, no heavy third-party visual gimmicks. Supports **Desktop (≥1280px)**, **Tablet (768–1279px)**, and **Mobile (360–767px)** without merely shrinking desktop views.

---

## 1. Reusable Component Inventory

### 1.1 Layout Shell
| Component | Purpose | Key Props / Slots | States & Behavior | A11y & Responsive |
|---|---|---|---|---|
| `AppShell` | Root authenticated layout | `role`, `sidebar`, `topBar`, `children`, `hideBottomNav` | Manages mobile drawer & tablet rail state | Landmark `<nav>`, `<header>`, `<main>`, skip-to-content link |
| `SidebarNav` | Deep navy fixed nav (`#121536`) | `role`, `items[]`, `activePath`, `ctaCard`, `user` | Collapsed (`72px` tablet), Expanded (`240px` desktop), Drawer (mobile) | `aria-current="page"`, tooltips when collapsed, Esc closes drawer |
| `MobileBottomNav` | 4-tab fixed mobile nav | `items[]`, `badgeCounts` | Active violet icon/label; hides on focused tasks (`SCR-16`, `SCR-20`) | Respects `env(safe-area-inset-bottom)`, `44×44px+` targets |
| `TopBar` | Search, bell, profile (or mobile back/title) | `title`, `showBack`, `searchProps`, `unreadCount` | Sticky with subtle backdrop blur & bottom hairline | Search combobox ARIA pattern |
| `ProjectSubNav` | Horizontal workspace tabs | `projectId`, `activeTab`, `badges` | Desktop inline underline/pill tabs; mobile smooth horizontal scroll w/ snap | `role="tablist"`, arrow-key nav, no whole-page overflow |

### 1.2 Data Display & Cards
| Component | Purpose | Key Props / Variants | States |
|---|---|---|---|
| `EditorialHeader` | Open-canvas screen header (avoids box-fatigue) | `eyebrow`, `title`, `serifAccent`, `subtitle`, `actions` | Adapts cleanly to mobile stacked actions; sits directly on `#F7F5F2` ivory |
| `IllustrationSpot` | Palette-locked editorial spot illustration | `motif` (`auth_desk`, `welcome_creative`, `empty_projects`, `empty_invites`, `baseline_seal`, `archive_folder`), `size` | Decorative `aria-hidden="true"`; strictly uses navy/violet/lavender/ivory palette |
| `NextStepBanner` | Clear reassuring guidance after major actions | `message`, `primaryCta`, `secondaryCta`, `tone` | Soft tinted band w/ left accent rule; removes post-action dead ends |
| `MetricCard` | Live dashboard KPI | `label`, `value`, `icon`, `tone`, `href`, `tooltipBreakdown` | Loading skeleton, numeric `tabular-nums`, gentle hover border lift, zero fake deltas |
| `ProjectRowCard` | Project list row / mobile card | `project`, `role`, `onMenuAction` | Hover tint, thumbnail fallback (monogram color tile), keyboard accessible |
| `DeadlineItem` | Urgency milestone item | `title`, `projectName`, `dueDate`, `urgencyTone`, `href` | Overdue (danger), ≤3d (danger/soft), ≤7d (warning), >7d (info/neutral) |
| `ActivityFeedItem` | Audit timeline row | `actor`, `message`, `timestamp`, `entityHref`, `eventType` | Crisp avatar or event icon, relative time + exact timestamp tooltip |
| `StatusBadge` | Lifecycle / deliverable pill | `variant`, `label`, `icon` | Always pairs **icon + text** (color-blind safe) |
| `ClassificationBadge` | 6-way Request Classification | `type` (`correction`, `included_revision`, `additional_deliverable`, `timeline_change`, `format_change`, `unclear`) | Optional tooltip explaining scope/round impact |
| `BaselineStamp` | Immutable version indicator | `version`, `state` (`draft`, `locked`, `superseded`), `hashPrefix` | Shows `Lock` icon + monospace version tag |
| `BaselineRequirementCard` | Anchorable `REQ-XX` block | `id`, `title`, `body`, `specs`, `sourceRef`, `highlighted`, `diffState` | Deep-link `#REQ-XX` flash highlight; Added/Modified/Removed diff styling |
| `RevisionRoundMeter` | Visual round cap bar | `used`, `total`, `correctionsCount` | Never counts `Correction` inside `used`; warning tone when `used === total` |

### 1.3 Core Workflow Components
| Component | Purpose | Key Props / Behavior | States & Guardrails |
|---|---|---|---|
| `BriefSectionEditor` | Guided brief text input | `sectionKey`, `value`, `autosaveState`, `onChange` | Idle, Saving, Saved timestamp, Offline/Error retry |
| `FileDropzone` | Drag-drop reference/deliverable uploader | `accept`, `maxSizeMB`, `multiple`, `files[]`, `onUpload` | Empty, Drag-over, Uploading %, Validation error, Uploaded w/ remove |
| `VoiceRecorderPanel` | Real mic capture (Sarvam Dictate) | `language`, `maxDurationSec`, `onClipReady`, `onUploadFallback` | Idle, Recording (real waveform), Paused, Denied fallback, Processing |
| `TranscriptReviewPane` | Audio player + editable synced transcript | `audioUrl`, `segments[]`, `language`, `onSave`, `onConfirm` | Playback sync, low-confidence subtle underline, dirty unsaved guard |
| `AIAssessmentCard` | Sarvam 105B structured rationale | `classification`, `confidence`, `reasoningBullets[]`, `citations[]`, `disclaimer` | Analyzing stepper, Ready, Unavailable manual fallback. **No chatbot UI.** |
| `ScopeDiffViewer` | Compare two baseline snapshots | `leftVersion`, `rightVersion`, `changes[]` | Desktop 2-column side-by-side · Mobile unified stacked w/ change pills |
| `DualApprovalPanel` | 2-party sign-off block | `versionLabel`, `proStatus`, `clientStatus`, `currentUserRole`, `onApprove`, `onReturn` | `0/2`, `1/2 Waiting`, `2/2 Locked`, `Stale/Reset` warning, `Conflict` state |
| `DecisionRecorder` | Structured change decision form | `options[]`, `partnerChoice`, `requiresReason`, `onSubmit` | Disabled until checked; surfaces `Needs Alignment` on conflicting choices |
| `ParticipantAvatarStack` | Overlapping avatars + tooltip | `participants[]`, `max` | Shows initials fallback cleanly when no avatar uploaded |

### 1.4 Feedback, Overlays & Utility States
| Component | Purpose | Behavior |
|---|---|---|
| `Modal` / `Drawer` | Forms, invite, source provenance, upload | Focus trap, Esc close, backdrop click guard when form is dirty |
| `ConfirmDialog` | Destructive/immutable actions | Variant `default`, `danger`, `immutable` (adds mandatory ack checkbox) |
| `Toast` | Brief confirmation/error feedback | Bottom-right (Desktop) / above sticky bar (Mobile); `aria-live="polite"`; manual close |
| `SkeletonLoader` | Layout-matched shimmer placeholders | Respects `prefers-reduced-motion`; matches exact card height (zero CLS) |
| `EmptyState` | Warm, actionable zero-data panel | `motif` (`IllustrationSpot`) or Lucide icon chip, natural encouraging copy, single clear CTA (no dead buttons) |
| `ErrorBanner` | Supportive card/page-level failure recovery | Calm plain-English explanation (`"Nothing was lost"` when preserved), `Retry` button, keeps unsaved work |

---

### 1.5 Microinteraction Behavior Spec

| Interaction | Feedback | Duration & Curve | Reduced-Motion Behavior |
|---|---|---|---|
| Card / Project Row hover | Subtle border darken + soft shadow lift | `150ms ease-out` | Instant border shift |
| Sidebar active pill / Tab indicator | Smooth horizontal/vertical highlight shift | `200ms cubic-bezier(0.2, 0.8, 0.2, 1)` | Instant state swap |
| Button press | Tiny `1px` settle / darken to `brand-violet-hover` | `100ms ease-in-out` | Color change only |
| Baseline Lock (`SCR-20`) | Soft sage wash + shield check stroke reveal | `280ms ease-out` | Instant locked banner |
| Transcript Confirmed (`SCR-17`) | Badge transition `Needs Review` → `Reviewed` | `180ms ease-out` | Instant badge swap |
| Citation Jump (`#REQ-XX`) | Gentle lavender highlight fade on target card | `1200ms ease-out` | Static focus border until blur |
| Voice Recording (`SCR-16`) | Real-time mic amplitude bars | Live audio frame | Subtle numeric/dot recording indicator |
| Toast confirmation | Gentle slide+fade up | `220ms ease-out` | Fade only (`0ms` translate) |

---

## 2. Responsive Layout Architecture

> **Principle:** Every breakpoint reorganizes density, hierarchy, and action placement intentionally — never scales down desktop pixels.

### 2.1 Breakpoint Grid Summary

| Dimension | Desktop (`≥1280px`) | Tablet (`768px – 1279px`) | Mobile (`360px – 767px`) |
|---|---|---|---|
| Sidebar / Nav | Fixed `240px` left navy rail | Collapsed `72px` icon rail (toggleable) | Top `56px` bar + Bottom `64px` 4-tab bar + Slide-over drawer |
| Content Padding | `28px` | `20px` | `16px` |
| KPI Cards (`SCR-06`/`07`) | `4` columns | `2 × 2` grid | `2 × 2` compact grid (or stacked if `<380px` long labels) |
| Dashboard Body | 2-col (`~68% / 32%`) | Main column full + right-rail widgets in 2-col row below | Single vertical stack (Action Required → Projects → Deadlines → Voice/Actions → Activity) |
| Project Lists | Structured horizontal rows (`table`-like flex grid) | Compact rows (drop avatar stack if narrow) | Stacked cards (Title + Status top row, Client + Due date bottom row, `•••` top-right) |
| Dual-Pane Workflows (`SCR-17`, `SCR-24`, `SCR-28`) | Side-by-side 2 columns | Side-by-side `50/50` or collapsible top panel (`1024px` split) | Segmented tab toggle (`Request` / `Baseline` or `Preview` / `Feedback`) + sticky bottom action bar |
| Scope Diff (`SCR-25`, `SCR-30`) | Side-by-side diff | Side-by-side or toggleable | Unified vertical diff with `Added / Modified / Removed` pills |
| Calendar (`SCR-10`) | Month grid + side agenda | Compact month grid + agenda below | **Agenda list default** (month grid optional horizontal mini picker) |
| Forms & Modals | Centered modal (`max-w-lg`/`xl`) | Centered modal / side drawer | **Full-height bottom sheet** or dedicated route screen |
| Sticky Action Bars | Inline card footer | Inline sticky footer | Fixed bottom safe-area bar (hides bottom tab nav during focused tasks) |

---

### 2.2 Key Screen Wireframes Across Breakpoints

#### A. Professional Dashboard (`SCR-06`)

**Desktop (≥1280px)**
```text
+---------------+---------------------------------------------------------------+
| [S] ScopeLock |  [ Search projects, clients...            ]     [Bell 3] (Av) |
|               +---------------------------------------------------------------+
| > Dashboard   |  Welcome back, [Name]        [+ New Project] [Record Voice]   |
|   Projects    |  +-----------+ +-----------+ +-----------+ +-----------+      |
|   Clients     |  | Total     | | Pending   | | Revisions | | Completed |      |
|   Deadlines   |  +-----------+ +-----------+ +-----------+ +-----------+      |
|   Alerts  [3] |  +------------------------------------+  +-----------------+  |
|   Settings    |  | Your Projects            View All> |  | Upcoming Dates  |  |
|               |  | [All][Active][In Review][Done]     |  | - item  [3d]    |  |
| +-----------+ |  | [thumb] Title | Status | Due | ... |  | - item  [5d]    |  |
| | New Proj  | |  | [thumb] Title | Status | Due | ... |  +-----------------+  |
| +-----------+ |  +------------------------------------+  +-----------------+  |
| (Av) Name     |  +------------------------------------+  | Voice Brief     |  |
|      Pro   v  |  | Recent Activity          View All> |  | [Record Note >] |  |
+---------------+  +------------------------------------+  +-----------------+  |
```

**Tablet (768–1279px)**
```text
+----+--------------------------------------------------+
| S  | [Search...                  ]     [Bell 3] (Av)  |
| D* +--------------------------------------------------+
| P  | Welcome back      [+ New Project] [Record Voice] |
| C  | +-----------------------+ +--------------------+ |
| K  | | Total Projects        | | Pending Approvals  | |
| B  | +-----------------------+ +--------------------+ |
| S  | +-----------------------+ +--------------------+ |
|    | | Open Revisions        | | Completed          | |
| +  | +-----------------------+ +--------------------+ |
|    | +----------------------------------------------+ |
| Av | | Your Projects  [All][Active][Review][Done]   | |
+----+ | [thumb] Title | Status | Due Date | ...      | |
       +----------------------------------------------+ |
       | +-----------------------+ +------------------+ |
       | | Upcoming Deadlines    | | Voice Brief Card | |
       | +-----------------------+ +------------------+ |
       | +--------------------------------------------+ |
       | | Recent Activity                            | |
       | +--------------------------------------------+ |
       +------------------------------------------------+
```

**Mobile (360–767px)**
```text
+-----------------------------------+
| [=]  ScopeLock     [Bell 3] (Av)  |
+-----------------------------------+
| [ Search projects, clients...   ] |
| [+ New Project]  [Record Voice]   |
| +---------------+ +-------------+ |
| | Total         | | Pending     | |
| +---------------+ +-------------+ |
| | Revisions     | | Completed   | |
| +---------------+ +-------------+ |
| Your Projects           View all> |
| [All] [Active] [Review] [Done] -> | (scroll pills)
| +-------------------------------+ |
| | Title             [Status] .. | |
| | Client  ·  Due in 3 days      | |
| +-------------------------------+ |
| Upcoming Deadlines                |
| +-------------------------------+ |
| | Title                 [3d]    | |
| +-------------------------------+ |
| [ Voice Brief Capture Card ]      |
| Recent Activity                   |
+-----------------------------------+
| [Home*] [Projects] [Dates] [Alert]|
+-----------------------------------+
```

#### B. Scope Comparison & AI Explanation (`SCR-28`)

**Desktop (≥1280px)**
```text
+-------------------------------------------------------------------+
| < Back to Project    CR-02: Add 5 vertical reel cutdowns          |
| [Potentially Additional Deliverable]  [Advisory AI — Pro Review]  |
+-------------------------------+-----------------------------------+
| NEW REQUEST (CR-02)           | CITED BASELINE (v1.0 LOCKED)      |
| Exact text / transcript       | #REQ-02 Promotional Video (1x)    |
| Attached refs                 | "1 horizontal 16:9 30s video"     |
| Requested date                | No vertical cutdowns listed       |
+-------------------------------+-----------------------------------+
| [lavender] AI Reasoning (Sarvam 105B)                             |
| • Why: Request adds 5 net-new aspect-ratio deliverables           |
| • Overlap: Same brand asset source                                |
| • Delta: Quantity (+5) & Format (9:16 vertical)                   |
| • Notice: AI never estimates pricing or alters scope              |
+-------------------------------------------------------------------+
| Pro Classification Review: (o) Confirm  ( ) Override [reason...]  |
|                            [Ask Clarification] [Record Decision>] |
+-------------------------------------------------------------------+
```

**Mobile (360–767px)**
```text
+-----------------------------------+
| < CR-02                [Status]   |
| Add 5 vertical reel cutdowns      |
| [Additional Deliverable]          |
| [AI advisory · Human decides]     |
|                                   |
| [ Request ] [ Baseline ] [ AI ]   |  <-- segmented toggle (no cramping!)
| +-------------------------------+ |
| | (selected pane full width)    | |
| | Verbatim text / REQ-02 links  | |
| +-------------------------------+ |
|                                   |
| [Pro Review / Confirm Card]       |
+-----------------------------------+
| Sticky Bar: [Clarify] [Decide ->] |
+-----------------------------------+
```

#### C. Voice Recording Studio (`SCR-16`) & Dual Approval (`SCR-20`)
- **Mobile (`SCR-16`):** Focused full-screen layout with bottom tab nav **hidden**. Top close/back button, project badge, language pill, large centered real waveform, timer, `64px` circular Record/Stop button anchored cleanly in thumb zone, `"Upload audio file"` link underneath.
- **Mobile (`SCR-20`):** Read-only collapsible requirement sections (expand all toggle), prominent `1/2 signed` banner at top, sticky bottom approval drawer with ack checkbox + full-width `Approve Brief v0.x` primary button (`48px` height).

---

## 3. Responsive Quality & Edge-Case Checklist

- **No horizontal overflow:** Test every screen at `360px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`. Wrap long filenames, URLs, and email addresses with `overflow-wrap: anywhere` and truncate table headers safely.
- **Tables transform cleanly:** Multi-column lists become stacked cards under `768px` (never tiny horizontal scroll spreadsheets).
- **Tab bars scroll gracefully:** Horizontal `ProjectSubNav` and filter pills scroll smoothly with subtle fade edge indicator (`overflow-x: auto; scrollbar-width: none` + accessible arrow buttons on tablet/desktop if needed).
- **Touch-friendly forms:** Input height `≥44px` on touch viewports, `16px` font size on mobile inputs to prevent iOS Safari auto-zoom, proper `inputMode` (`email`, `search`, `numeric`).
- **Keyboard & Zoom:** Survives `200%` browser zoom without clipped text or overlapping buttons.
- **Long text resilience:** Project titles up to 100 chars, long client names, 30+ deliverables, 10+ amendment versions — all wrap or paginate cleanly.
- **Print / Export View (`SCR-22`, `SCR-25`, `SCR-32`):** Hide sidebar/top bar/sticky buttons in print CSS layout so exported PDF baselines look crisp and executive-ready.
