import type {
  ProjectStatus,
  DeliverableStatus,
  RequestClassification,
  ChangeRequestStatus,
  DecisionChoice,
} from "@/types/domain";

export type BadgeTone = "success" | "info" | "warning" | "purple" | "danger" | "neutral";

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; tone: BadgeTone; phase: number }
> = {
  draft: { label: "Draft", tone: "neutral", phase: 1 },
  briefing: { label: "Briefing", tone: "info", phase: 2 },
  clarification_needed: { label: "Clarification Needed", tone: "warning", phase: 2 },
  pending_brief_approval: { label: "Pending Approval", tone: "warning", phase: 2 },
  in_progress: { label: "In Progress", tone: "info", phase: 3 },
  in_review: { label: "In Review", tone: "purple", phase: 4 },
  revision_requested: { label: "Revision Requested", tone: "purple", phase: 4 },
  final_review: { label: "Final Review", tone: "warning", phase: 4 },
  completed: { label: "Completed", tone: "success", phase: 5 },
  archived: { label: "Archived", tone: "neutral", phase: 5 },
};

export const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; tone: BadgeTone }
> = {
  pending_upload: { label: "Awaiting Upload", tone: "neutral" },
  in_review: { label: "In Review", tone: "warning" },
  correction_open: { label: "Correction Open", tone: "info" },
  revision_open: { label: "Revision Requested", tone: "purple" },
  approved: { label: "Approved", tone: "success" },
};

export const CLASSIFICATION_META: Record<
  RequestClassification,
  { label: string; shortLabel: string; tone: BadgeTone; roundImpact: string; helper: string }
> = {
  correction: {
    label: "Correction",
    shortLabel: "Correction",
    tone: "info",
    roundImpact: "Does not use a revision round",
    helper: "Fixes an error or mismatch against the approved brief.",
  },
  included_revision: {
    label: "Included Revision",
    shortLabel: "Included Revision",
    tone: "success",
    roundImpact: "Uses 1 included revision round",
    helper: "Refinement within the agreed deliverable and revision cap.",
  },
  additional_deliverable: {
    label: "Potentially Additional Deliverable",
    shortLabel: "Additional Deliverable",
    tone: "danger",
    roundImpact: "Outside baseline scope",
    helper: "Adds a new asset or item not listed in the locked brief.",
  },
  timeline_change: {
    label: "Timeline Change",
    shortLabel: "Timeline Change",
    tone: "warning",
    roundImpact: "Schedule impact",
    helper: "Adjusts delivery dates, milestones, or turnaround window.",
  },
  format_change: {
    label: "Format Change",
    shortLabel: "Format Change",
    tone: "purple",
    roundImpact: "Check baseline format specs",
    helper: "Requests a new export type, aspect ratio, or source format.",
  },
  unclear: {
    label: "Unclear Request",
    shortLabel: "Needs Clarity",
    tone: "warning",
    roundImpact: "Paused pending clarification",
    helper: "Needs a little more detail before both sides can decide.",
  },
};

export const CHANGE_STATUS_META: Record<
  ChangeRequestStatus,
  { label: string; tone: BadgeTone }
> = {
  submitted: { label: "Submitted", tone: "info" },
  ai_analyzing: { label: "Comparing Scope", tone: "purple" },
  pro_review: { label: "Awaiting Pro Review", tone: "warning" },
  needs_clarification: { label: "Needs Clarification", tone: "warning" },
  awaiting_decisions: { label: "Awaiting Both Decisions", tone: "warning" },
  needs_alignment: { label: "Needs Alignment", tone: "danger" },
  approved_included: { label: "Included in Scope", tone: "success" },
  amendment_pending: { label: "Amendment Pending Lock", tone: "purple" },
  amendment_locked: { label: "Amended & Locked", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
};

export const DECISION_LABELS: Record<
  DecisionChoice,
  { label: string; description: string }
> = {
  approve_included: {
    label: "Approve as Included Revision / Correction",
    description: "No change to the locked baseline. Tracked in Revisions.",
  },
  approve_amendment: {
    label: "Approve as Scope Amendment",
    description: "Creates a new locked baseline version reflecting this change.",
  },
  approve_modified: {
    label: "Approve with Adjustments",
    description: "Creates a new baseline version with modified scope or dates.",
  },
  decline: {
    label: "Decline Request",
    description: "Work continues under the current unchanged baseline.",
  },
  defer_clarification: {
    label: "Pause for Clarification",
    description: "Keep the request open until more context is shared.",
  },
};

export const PROJECT_TYPES = [
  "Brand Identity",
  "Promotional Video",
  "Web & UI Design",
  "Product Photography",
  "Illustration Pack",
  "Social Media Campaign",
  "Copywriting & Content",
  "Packaging Design",
  "Other",
] as const;

export const VOICE_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "en-US", label: "English (Global)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "bn-IN", label: "Bengali" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "mr-IN", label: "Marathi" },
  { code: "gu-IN", label: "Gujarati" },
] as const;
