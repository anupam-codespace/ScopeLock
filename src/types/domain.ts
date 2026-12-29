export type UserRole = "pro" | "client";

export type ProjectStatus =
  | "draft"
  | "briefing"
  | "clarification_needed"
  | "pending_brief_approval"
  | "in_progress"
  | "in_review"
  | "revision_requested"
  | "final_review"
  | "completed"
  | "archived";

export type RequestClassification =
  | "correction"
  | "included_revision"
  | "additional_deliverable"
  | "timeline_change"
  | "format_change"
  | "unclear";

export type DeliverableStatus =
  | "pending_upload"
  | "in_review"
  | "correction_open"
  | "revision_open"
  | "approved";

export type BriefVersionState =
  | "draft"
  | "pending_approval"
  | "locked"
  | "superseded";

export type ChangeRequestStatus =
  | "submitted"
  | "ai_analyzing"
  | "pro_review"
  | "needs_clarification"
  | "awaiting_decisions"
  | "needs_alignment"
  | "approved_included"
  | "amendment_pending"
  | "amendment_locked"
  | "declined";

export type DecisionChoice =
  | "approve_included"
  | "approve_amendment"
  | "approve_modified"
  | "decline"
  | "defer_clarification";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  company: string;
  title: string;
  timezone: string;
  defaultVoiceLanguage: string;
  onboardingCompleted: boolean;
  emailNotifications: {
    briefUpdates: boolean;
    clarifications: boolean;
    deliverables: boolean;
    changeRequests: boolean;
    approvals: boolean;
    deadlineReminders: boolean;
  };
  avatarColor: string;
}

export interface ClientContact {
  id: string;
  name: string;
  email: string;
  company: string;
  avatarColor: string;
}

export interface ProjectInvitation {
  id: string;
  projectId: string;
  token: string;
  email: string;
  name: string;
  note?: string;
  firstStep: "submit_brief" | "review_brief";
  status: "pending" | "accepted" | "declined" | "revoked" | "expired";
  createdAt: string;
  expiresAt: string;
}

export interface BriefInputItem {
  id: string;
  projectId: string;
  kind: "text_section" | "voice_note" | "reference_file" | "reference_link";
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
  updatedAt: string;
  // Voice note fields
  durationSec?: number;
  language?: string;
  audioDataUrl?: string;
  transcriptStatus?: "none" | "processing" | "needs_review" | "reviewed" | "failed";
  transcriptSegments?: TranscriptSegment[];
  // File/link fields
  fileName?: string;
  fileSizeBytes?: number;
  fileType?: string;
  url?: string;
}

export interface TranscriptSegment {
  id: string;
  startSec: number;
  text: string;
  confidence: "high" | "verify";
}

export interface BriefRequirement {
  id: string; // e.g., REQ-01
  category: "deliverable" | "objective" | "style" | "constraint" | "timeline";
  title: string;
  description: string;
  quantity?: string;
  formatSpec?: string;
  acceptanceCriteria?: string;
  sourceLabel?: string;
  sourceExcerpt?: string;
}

export interface ApprovalSignature {
  signerId: string;
  signerName: string;
  signerRole: UserRole;
  decision?: DecisionChoice;
  note?: string;
  signedAt: string;
  versionRef: string;
}

export interface BriefVersion {
  id: string;
  projectId: string;
  versionLabel: string; // v0.1, v1.0, v1.1
  state: BriefVersionState;
  summary: string;
  requirements: BriefRequirement[];
  exclusions: string[];
  milestones: { label: string; dueDate: string }[];
  includedRevisionRounds: number;
  aiGenerated: boolean;
  aiNote?: string;
  parentVersionId?: string;
  linkedChangeRequestId?: string;
  contentHash?: string;
  signatures: ApprovalSignature[];
  createdAt: string;
  lockedAt?: string;
}

export interface ClarificationMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface ClarificationThread {
  id: string;
  projectId: string;
  linkedReqId?: string;
  linkedChangeRequestId?: string;
  source: "human" | "ai_flagged";
  question: string;
  status: "open" | "resolved";
  resolutionSummary?: string;
  messages: ClarificationMessage[];
  createdBy: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface DeliverableVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  fileType: string;
  fileSizeBytes?: number;
  externalUrl?: string;
  previewDataUrl?: string;
  note: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface FeedbackItem {
  id: string;
  projectId: string;
  deliverableId: string;
  deliverableVersion: number;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  kind: "correction" | "included_revision";
  roundNumber?: number; // undefined for corrections
  body: string;
  status: "open" | "addressed" | "verified";
  proReply?: string;
  addressedInVersion?: number;
  linkedChangeRequestId?: string;
  createdAt: string;
}

export interface Deliverable {
  id: string;
  projectId: string;
  linkedReqId?: string;
  title: string;
  description: string;
  formatSpec: string;
  dueDate: string;
  status: DeliverableStatus;
  versions: DeliverableVersion[];
  createdAt: string;
}

export interface AIAssessment {
  id: string;
  modelLabel: string;
  isMock: true;
  classification: RequestClassification;
  confidence: "clear_match" | "needs_verification" | "insufficient_context";
  summary: string;
  whyBullets: string[];
  overlapBullets: string[];
  deltaBullets: string[];
  missingInfo: string[];
  citedReqIds: string[];
  generatedAt: string;
  proReviewed: boolean;
  proClassification?: RequestClassification;
  proOverrideReason?: string;
  proNotes?: string;
  proReviewedAt?: string;
}

export interface ChangeRequest {
  id: string;
  code: string; // CR-01
  projectId: string;
  pinnedBaselineVersionId: string;
  pinnedBaselineLabel: string;
  submittedById: string;
  submittedByName: string;
  submittedByRole: UserRole;
  loggedOnBehalf?: boolean;
  title: string;
  description: string;
  contextNote?: string;
  affectedReqIds: string[];
  requestedDueDate?: string;
  attachmentNames: string[];
  status: ChangeRequestStatus;
  aiAssessment?: AIAssessment;
  decisions: ApprovalSignature[];
  amendmentDraft?: {
    newVersionLabel: string;
    proposedSummary: string;
    addedRequirements: BriefRequirement[];
    updatedDueDate?: string;
    updatedRevisionRounds?: number;
    signatures: ApprovalSignature[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface FinalDelivery {
  projectId: string;
  baselineVersionLabel: string;
  handoverNotes: string;
  packageLinks: { label: string; url: string }[];
  submittedAt: string;
  submittedByName: string;
  acceptedAt?: string;
  acceptedByName?: string;
}

export interface Project {
  id: string;
  ownerProId: string;
  ownerProName: string;
  ownerProCompany: string;
  clientId?: string;
  clientName?: string;
  clientEmail?: string;
  clientCompany?: string;
  title: string;
  type: string;
  description: string;
  coverTone: string;
  coverInitials: string;
  status: ProjectStatus;
  briefOwner: "client" | "pro" | "collaborative";
  targetDueDate: string;
  includedRevisionRounds: number;
  activeBaselineVersionId?: string;
  activeBaselineLabel?: string;
  finalDelivery?: FinalDelivery;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface AuditEvent {
  id: string;
  projectId: string;
  projectTitle: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | "system";
  eventType:
    | "project"
    | "invite"
    | "brief"
    | "clarification"
    | "approval"
    | "deliverable"
    | "revision"
    | "change_request"
    | "delivery"
    | "system";
  summary: string;
  targetHref?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientRole: UserRole;
  projectId: string;
  projectTitle: string;
  category: "approvals" | "revisions" | "deliverables" | "briefs" | "invites";
  title: string;
  body: string;
  targetHref: string;
  read: boolean;
  createdAt: string;
}

export interface ScopeLockDatabase {
  currentUserRole: UserRole;
  users: Record<UserRole, UserProfile>;
  clients: ClientContact[];
  projects: Project[];
  invitations: ProjectInvitation[];
  briefInputs: BriefInputItem[];
  briefVersions: BriefVersion[];
  clarifications: ClarificationThread[];
  deliverables: Deliverable[];
  feedback: FeedbackItem[];
  changeRequests: ChangeRequest[];
  auditEvents: AuditEvent[];
  notifications: AppNotification[];
}
