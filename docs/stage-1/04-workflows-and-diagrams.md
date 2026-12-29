# 04 — Connected Workflows, Diagrams & AI Guardrails

> Maps all **23 steps** of the creative project journey end to end, with role paths, state machines, Sarvam Dictate / Sarvam 105B sequence diagrams, and the **6-way Revision vs. Scope Change** decision matrix.

---

## 1. End-to-End 23-Step Creative Project Journey

| Step | Action | Actor(s) | Screen(s) | AI / System Role | Output / State Change |
|---|---|---|---|---|---|
| 1 | Create a project | Pro | `SCR-13` | — | Project created (`Draft`) |
| 2 | Invite a client | Pro | `SCR-14` | Sends tokenized invite email | Invite (`Pending`, expiry timer) |
| 3 | Client accepts invitation | Client | `SCR-04` | Validates token + email match | Client linked; project → `Briefing` |
| 4 | Submit project requirements | Client (or Pro) | `SCR-15` | Autosaves draft sections | Draft requirements stored |
| 5 | Type, record voice, or upload references | Client (or Pro) | `SCR-15`, `SCR-16` | Stores raw files / audio clip | Raw brief inputs attached |
| 6 | Transcribe voice note | System | `SCR-16` | **Sarvam Dictate** (STT) | Timestamped draft transcript |
| 7 | Review & edit transcription | Client (author) | `SCR-17` | Highlights low-confidence text | Transcript marked `Reviewed` |
| 8 | Structure requirements into draft brief | System | `SCR-18` | **Sarvam 105B** | Structured `Draft v0.x` with `REQ-XX` IDs + citations + ambiguities |
| 9 | Both parties review structured brief | Pro & Client | `SCR-18` | — | Inline edits bump `v0.x` |
| 10 | Resolve clarifications | Pro & Client | `SCR-19` | — | Threads `Resolved`, applied to `REQ-XX` |
| 11 | Both approve the *exact same* brief version | Pro & Client | `SCR-20` | Enforces version match (voids stale sign-off on edit) | `2/2` approvals recorded |
| 12 | Approved brief becomes immutable baseline | System | `SCR-22`, `SCR-25` | Creates locked snapshot + hash | `Baseline v1.0 LOCKED`; project → `In Progress` |
| 13 | Upload deliverables | Pro | `SCR-23` | Validates type/size, maps to `REQ-XX` | Deliverable `v1` → `In Review` |
| 14 | Review deliverables & give feedback | Client | `SCR-24` | Smart nudge if request sounds new | Feedback logged or deliverable `Approved` |
| 15 | Track revision rounds | Pro & Client | `SCR-26` | Keeps `Correction` separate from round cap | Round meter updated (`X of Y`) |
| 16 | Submit new requests separately | Client (or Pro) | `SCR-27` | Pins request to active `Baseline v1.x` | Change Request `CR-XX` created |
| 17 | Compare new request vs. approved scope | System | `SCR-28` | **Sarvam 105B** | 6-way classification + verbatim `REQ-XX` citations + reasoning |
| 18 | Review AI assessment | Pro | `SCR-28` | Advisory only (never auto-locks) | Pro confirms or overrides w/ reason |
| 19 | Both parties record decision | Pro & Client | `SCR-29` | Flags conflicts (`Needs Alignment`) | `2/2` agreed decision recorded |
| 20 | Approved amendment creates new scope version | System | `SCR-30`, `SCR-22` | Snapshots `v1.x`, supersedes prior | New `Locked Baseline v1.1` active |
| 21 | Complete & submit final delivery | Pro | `SCR-31` | Baseline completeness checklist | Project → `Final Review` |
| 22 | Accept final work | Client | `SCR-31`, `SCR-32` | Records final acceptance timestamp | Project → `Completed` |
| 23 | Project history remains available | Both | `SCR-32`, `SCR-25`, `SCR-22` | Tamper-evident read-only archive | Permanent record + PDF/CSV export |

---

## 2. Connected Navigation Map

```mermaid
flowchart LR
  subgraph Entry["Entry & Auth"]
    A1["SCR-01 Sign In"] --> A5["SCR-05 Onboarding"]
    A2["SCR-02 Sign Up"] --> A5
    A1 --> A3["SCR-03 Reset Password"]
    A4["SCR-04 Invite Accept"] --> P_BRF["SCR-15 Brief Builder"]
  end

  subgraph Dash["Role Dashboards"]
    D_PRO["SCR-06 Pro Dashboard"]
    D_CLI["SCR-07 Client Dashboard"]
    DIR["SCR-08 Projects"]
    CLI["SCR-09 Clients (Pro)"]
    CAL["SCR-10 Deadlines"]
    NTF["SCR-11 Notifications"]
    SET["SCR-12 Settings"]
  end

  A5 --> D_PRO
  A5 --> D_CLI
  D_PRO --> DIR
  D_PRO --> CLI
  D_PRO --> CAL
  D_PRO --> NTF
  D_PRO --> SET
  D_CLI --> DIR
  D_CLI --> CAL
  D_CLI --> NTF
  D_CLI --> SET

  D_PRO --> WIZ["SCR-13 Create Project"]
  WIZ --> INV["SCR-14 Invite Client"]
  INV -.email link.-> A4
  DIR --> WKS["SCR-21 Project Workspace"]
  WKS --> P_BRF
  WKS --> SCP["SCR-22 Scope Baseline"]
  WKS --> DLV["SCR-23 Deliverables"]
  WKS --> RRT["SCR-26 Revisions"]
  WKS --> CHG["SCR-27 Change Request"]
  WKS --> HIS["SCR-25 History & Diff"]
  WKS --> FIN["SCR-31 Final Delivery"]
  FIN --> SUM["SCR-32 Completion Archive"]
```

---

## 3. End-to-End Workflow Flowchart (Steps 1–23)

```mermaid
flowchart TD
  S1["1. Pro creates project (SCR-13)"] --> S2["2. Pro invites client (SCR-14)"]
  S2 --> S3["3. Client accepts invite (SCR-04)"]
  S3 --> S4["4-5. Input requirements: Type / Upload / Voice (SCR-15)"]

  S4 -->|Voice note| S6["6. Sarvam Dictate transcribes (SCR-16)"]
  S6 --> S7["7. Author reviews transcript (SCR-17)"]
  S7 --> S4

  S4 --> S8["8. Sarvam 105B structures brief (SCR-18)"]
  S8 --> S9["9. Pro & Client review draft v0.x (SCR-18)"]
  S9 -->|Ambiguities or edits| S10["10. Clarifications resolved (SCR-19)"]
  S10 --> S9
  S9 -->|Ready to lock| S11["11. Both approve same version v0.x (SCR-20)"]
  S11 -->|Changes requested / edit made| S10
  S11 -->|2 of 2 signed| S12["12. Immutable Baseline v1.0 Locked (SCR-22)"]

  S12 --> S13["13. Pro uploads deliverable (SCR-23)"]
  S13 --> S14["14. Client reviews deliverable (SCR-24)"]
  S14 -->|Correction or Included Revision| S15["15. Revision Tracker updated (SCR-26)"]
  S15 --> S13
  S14 -->|New or changed request| S16["16. Submit Change Request separately (SCR-27)"]
  S12 -.direct request.-> S16

  S16 --> S17["17. Sarvam 105B compares vs Baseline v1.x (SCR-28)"]
  S17 --> S18["18. Pro reviews & classifies (SCR-28)"]
  S18 -->|Unclear Request| CLR_C["Clarification thread"]
  CLR_C --> S17
  S18 --> S19["19. Both parties record decision (SCR-29)"]
  S19 -->|Conflict| S19
  S19 -->|Declined| S13
  S19 -->|Approved as Included Revision| S15
  S19 -->|Approved as Amendment| S20["20. Lock Amended Baseline v1.1 (SCR-30)"]
  S20 --> S13

  S14 -->|All baseline items approved| S21["21. Pro submits Final Delivery (SCR-31)"]
  S21 --> S22["22. Client accepts final work (SCR-31)"]
  S22 -->|Issue found| S15
  S22 -->|Accepted| S23["23. Completed & Permanent History (SCR-32 / SCR-25)"]
```

---

## 4. State Machines

### 4.1 Project & Scope Baseline State Machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Briefing: Invite accepted (or Pro starts brief)
  Briefing --> ClarificationNeeded: Clarification opened
  ClarificationNeeded --> Briefing: Applied to draft
  Briefing --> PendingBriefApproval: Send for dual approval
  PendingBriefApproval --> ClarificationNeeded: Change requested / edit voids sign-off
  PendingBriefApproval --> InProgress: Both approve -> Baseline v1.0 LOCKED

  InProgress --> InReview: Deliverable uploaded
  InReview --> RevisionRequested: Correction or Included Revision opened
  RevisionRequested --> InProgress: Pro re-works
  RevisionRequested --> InReview: Revised version uploaded
  InReview --> InProgress: Deliverable approved (more pending)
  InReview --> FinalReview: Final Delivery submitted

  FinalReview --> RevisionRequested: Final issue fix requested
  FinalReview --> Completed: Client accepts final delivery
  Completed --> Archived: Pro archives (read-only retained)
  Archived --> Completed: Pro unarchives
```

> Change requests run as an **orthogonal sub-flow** (`Submitted → AI Analyzing → Pro Review → Awaiting Both Decisions → [Included | Declined | Amendment Locked | Needs Alignment]`) so an open request never erases core project delivery status.

### 4.2 Deliverable & Revision Round State Machine

```mermaid
stateDiagram-v2
  [*] --> PendingUpload: Created from Baseline REQ-XX
  PendingUpload --> InReview: Pro uploads v1
  InReview --> Approved: Client approves deliverable
  InReview --> CorrectionOpen: Defect against baseline (0 round cost)
  InReview --> RevisionOpen: Included revision (+1 round used)
  InReview --> FlaggedChange: Escalated to Change Request (SCR-27)
  CorrectionOpen --> InReview: Pro uploads fix version
  RevisionOpen --> InReview: Pro uploads revised version
  FlaggedChange --> InReview: Decision resolved (stays in scope)
  FlaggedChange --> Superseded: Amended baseline alters deliverable
  Approved --> [*]
```

---

## 5. AI Integration Sequence Diagrams

### 5.1 Voice Brief → Sarvam Dictate → Review → Sarvam 105B → Baseline Lock

```mermaid
sequenceDiagram
  actor U as Client / Pro
  participant UI as ScopeLock UI (SCR-16..20)
  participant Dictate as Sarvam Dictate (STT)
  participant LLM as Sarvam 105B
  actor P as Partner (Pro / Client)

  U->>UI: Record voice or upload audio (SCR-16)
  UI->>Dictate: Audio blob + selected language
  alt Transcription succeeds
    Dictate-->>UI: Timestamped transcript + confidence flags
    UI-->>U: Open Transcription Review (SCR-17)
    U->>UI: Edit mistakes & Confirm Transcript
  else Transcription fails
    Dictate-->>UI: Error
    UI-->>U: Preserve audio locally; offer Retry / Download / Type
  end

  U->>UI: Structure Brief (SCR-15 -> SCR-18)
  UI->>LLM: Text inputs + reviewed transcripts + reference metadata
  alt Structuring succeeds
    LLM-->>UI: Structured Draft v0.x (REQ-XX, source refs, ambiguities)
    UI-->>U: Display draft w/ "Advisory draft" banner & source pills
  else AI unavailable
    LLM-->>UI: Timeout / error
    UI-->>U: Keep inputs intact; offer Retry or manual brief editor
  end

  U->>P: Resolve clarifications (SCR-19) & Send for Approval (SCR-20)
  U->>UI: Approve Draft v0.x (1 of 2)
  P->>UI: Approve exact Draft v0.x (2 of 2)
  UI-->>U: Immutable Baseline v1.0 LOCKED + integrity hash
  UI-->>P: Immutable Baseline v1.0 LOCKED + integrity hash
```

### 5.2 Change Request → Sarvam 105B Comparison → Human Decision → Amendment

```mermaid
sequenceDiagram
  actor C as Client
  participant UI as ScopeLock UI (SCR-27..30)
  participant LLM as Sarvam 105B
  actor P as Professional

  C->>UI: Submit Change Request pinned to Baseline v1.x (SCR-27)
  UI->>LLM: Request text/transcript + Locked Baseline REQ-XX items
  alt AI analysis succeeds
    LLM-->>UI: 6-way classification + verbatim REQ-XX citations + rationale
    UI-->>P: Notify Pro: AI Assessment Ready (SCR-28)
  else AI unavailable
    LLM-->>UI: Error
    UI-->>P: Display Request vs. Baseline side-by-side for manual review
  end

  P->>UI: Confirm or override classification (reason required on override)
  UI-->>C: Share reviewed comparison & reasoning
  P->>UI: Record Pro decision (SCR-29)
  C->>UI: Record Client decision (SCR-29)

  alt Decisions conflict
    UI-->>P: Status "Needs Alignment" + clarification prompt
    UI-->>C: Status "Needs Alignment" + clarification prompt
  else Both approve as Included Revision / Correction
    UI-->>P: Route to Revision Tracker (SCR-26); Baseline unchanged
  else Both decline
    UI-->>C: Closed with reason; Baseline unchanged
  else Both approve as Scope Amendment
    UI-->>P: Preview diff v1.x -> v1.(x+1) (SCR-30)
    P->>UI: Confirm & Lock new Baseline
    C->>UI: Confirm & Lock new Baseline
    UI-->>C: Prior v1.x superseded; new v1.(x+1) ACTIVE & LOCKED
  end
```

---

## 6. Revision vs. Scope Change Decision Matrix (6 Required States)

A normal revision within agreed deliverables **never** automatically becomes additional scope.

| Classification | Typical Example | Baseline Citation Behavior | Consumes Revision Round? | Default Decision Path | AI Allowed? |
|---|---|---|---|---|---|
| **Correction** | Misspelled headline vs. approved copy; exported wrong color profile from brand guide | Cites the exact `REQ-XX` deliverable spec that was missed | **No** (0 rounds) | Pro fixes & uploads revised deliverable in `SCR-26` | Advisory suggestion only |
| **Included Revision** | "Can we try slightly warmer lighting on Hero Banner 2?" (within agreed 2 rounds) | Cites `REQ-XX` deliverable + `Revision Allowance` section | **Yes** (`+1` round; tracked in `SCR-26`) | Tracked normally until cap reached | Advisory suggestion only |
| **Potentially Additional Deliverable** | "Please also add 5 Instagram Reel cutdowns and a LinkedIn banner" | Explicitly notes **absence** in `Baseline v1.x` deliverables list | N/A — outside baseline | Pro reviews → Both decide (`Amendment`, `Decline`, or goodwill `Included`) | Advisory only — **no fee/price estimate** |
| **Timeline Change** | "We need final delivery 5 days earlier than agreed" | Cites `Timeline & Milestones` section of `Baseline v1.x` | N/A — schedule delta | Pro checks feasibility → Both decide (`Amendment` updating date or `Decline`) | Advisory only |
| **Format Change** | "Deliver the web banner as an animated MP4 and editable Figma file" (agreed: static PNG) | Cites `Format & Export Spec` of `REQ-XX` | Check baseline rules | Pro assesses effort → Either `Included` or `Amendment` (`SCR-30`) | Advisory only |
| **Unclear Request** | "Can you make it pop more and send the social stuff too?" | Flags ambiguous phrase(s) + lists missing info | Paused | Routed to clarification Q&A before any decision can be recorded | Flags ambiguity + questions |

---

## 7. Non-Negotiable AI Guardrail Contract

1. **Human Review Required:** Every Sarvam Dictate transcript passes through `SCR-17` review before structuring; every Sarvam 105B structured brief passes through `SCR-18` + `SCR-20` dual approval; every scope comparison passes through `SCR-28` + `SCR-29` human decisions.
2. **Evidence & Provenance:** AI outputs must cite specific source snippets (brief draft) or exact `REQ-XX` baseline IDs (scope comparison). Uncited claims are disallowed in UI templates.
3. **No Financial Decisions:** AI never quotes prices, hourly rates, late fees, refunds, or contract penalties.
4. **No Autonomous Mutations:** AI cannot approve deliverables, lock baselines, amend agreements, delete files, or send emails to clients on its own.
5. **No Chatbot Interface:** AI lives inside structured document & comparison workflows (`SCR-16`, `SCR-17`, `SCR-18`, `SCR-28`) — no floating chat widget or cartoon mascot.
6. **Graceful Degradation:** If Sarvam Dictate or Sarvam 105B is slow, down, or rate-limited, every core workflow still completes manually without data loss.
7. **Transparency Label:** Every AI-generated card visibly notes the model role (`Sarvam Dictate transcription` / `Sarvam 105B draft — advisory only`).
8. **Supportive, Non-Authoritative Tone:** AI copy reads like a thoughtful assistant offering observations (`"This looks like..."`, `"A couple of details could use a quick check..."`), never commanding verdicts, legal rulings, or robotic error strings.
