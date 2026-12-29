import type {
  AppNotification,
  AuditEvent,
  BriefInputItem,
  BriefRequirement,
  BriefVersion,
  ChangeRequest,
  ClarificationThread,
  ClientContact,
  DecisionChoice,
  Deliverable,
  FeedbackItem,
  Project,
  ProjectInvitation,
  RequestClassification,
  TranscriptSegment,
  UserProfile,
  UserRole,
} from "@/types/domain";

export interface CreateProjectInput {
  title: string;
  type: string;
  description: string;
  targetDueDate: string;
  includedRevisionRounds: number;
  briefOwner: "client" | "pro" | "collaborative";
  clientName?: string;
  clientEmail?: string;
  inviteNote?: string;
}

export interface ProjectWorkspaceSnapshot {
  project: Project;
  invitations: ProjectInvitation[];
  briefInputs: BriefInputItem[];
  briefVersions: BriefVersion[];
  clarifications: ClarificationThread[];
  deliverables: Deliverable[];
  feedback: FeedbackItem[];
  changeRequests: ChangeRequest[];
  auditEvents: AuditEvent[];
}

export interface AuthService {
  getCurrentUser(): Promise<UserProfile>;
  switchDemoRole(role: UserRole): Promise<UserProfile>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
}

export interface DashboardActionItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  cta: string;
}

export interface DashboardSummary {
  pendingBriefs: number;
  openRevisions: number;
  deliverablesToReview: number;
  openChangeCountsByProject: Record<string, number>;
  openChangesTotal: number;
  pendingApprovals: number;
  recentActivity: AuditEvent[];
  actionItems: DashboardActionItem[];
}

export interface ProjectService {
  listProjects(role: UserRole): Promise<Project[]>;
  getDashboardSummary(role: UserRole): Promise<DashboardSummary>;
  getOpenChangeProjectIds(role: UserRole): Promise<string[]>;
  listClients(): Promise<ClientContact[]>;
  getWorkspace(projectId: string): Promise<ProjectWorkspaceSnapshot>;
  createProject(input: CreateProjectInput): Promise<Project>;
  archiveProject(projectId: string): Promise<Project>;
  createInvitation(
    projectId: string,
    payload: { name: string; email: string; firstStep: "submit_brief" | "review_brief"; note?: string }
  ): Promise<ProjectInvitation>;
  revokeInvitation(invitationId: string): Promise<void>;
  getInvitationByToken(token: string): Promise<{ invitation: ProjectInvitation; project: Project } | null>;
  acceptInvitation(token: string): Promise<Project>;
  declineInvitation(token: string): Promise<void>;
  submitFinalDelivery(
    projectId: string,
    payload: { handoverNotes: string; packageLinks: { label: string; url: string }[] }
  ): Promise<Project>;
  acceptFinalDelivery(projectId: string): Promise<Project>;
  requestFinalFix(projectId: string, note: string): Promise<void>;
}

export interface BriefService {
  saveTextSection(projectId: string, title: string, content: string): Promise<BriefInputItem>;
  addReference(
    projectId: string,
    item: { kind: "reference_file" | "reference_link"; title: string; content: string; fileName?: string; fileSizeBytes?: number; fileType?: string; url?: string }
  ): Promise<BriefInputItem>;
  removeInput(inputId: string): Promise<void>;
  createVoiceNote(
    projectId: string,
    payload: { title: string; language: string; durationSec: number; audioDataUrl?: string }
  ): Promise<BriefInputItem>;
  updateTranscript(inputId: string, segments: TranscriptSegment[], markReviewed: boolean): Promise<BriefInputItem>;
  saveBriefDraft(
    projectId: string,
    patch: {
      summary: string;
      requirements: BriefRequirement[];
      exclusions: string[];
      includedRevisionRounds: number;
      milestones: { label: string; dueDate: string }[];
    }
  ): Promise<BriefVersion>;
  sendForApproval(projectId: string, versionId: string): Promise<BriefVersion>;
  approveBriefVersion(projectId: string, versionId: string, note?: string): Promise<BriefVersion>;
  requestBriefChanges(projectId: string, versionId: string, question: string, linkedReqId?: string): Promise<ClarificationThread>;
  addClarification(projectId: string, question: string, linkedReqId?: string, linkedChangeRequestId?: string): Promise<ClarificationThread>;
  replyClarification(threadId: string, body: string): Promise<ClarificationThread>;
  resolveClarification(threadId: string, summary: string): Promise<ClarificationThread>;
  reopenClarification(threadId: string): Promise<ClarificationThread>;
}

export interface DeliverableService {
  addDeliverable(
    projectId: string,
    payload: { title: string; description: string; formatSpec: string; dueDate: string; linkedReqId?: string; fileName: string; fileType: string; fileSizeBytes?: number; externalUrl?: string; previewDataUrl?: string; note: string }
  ): Promise<Deliverable>;
  uploadNewVersion(
    deliverableId: string,
    payload: { fileName: string; fileType: string; fileSizeBytes?: number; externalUrl?: string; previewDataUrl?: string; note: string }
  ): Promise<Deliverable>;
  approveDeliverable(deliverableId: string): Promise<Deliverable>;
  submitFeedback(
    deliverableId: string,
    payload: { kind: "correction" | "included_revision"; body: string }
  ): Promise<FeedbackItem>;
  updateFeedbackStatus(feedbackId: string, status: "open" | "addressed" | "verified", proReply?: string): Promise<FeedbackItem>;
}

export interface ChangeRequestService {
  createChangeRequest(
    projectId: string,
    payload: {
      title: string;
      description: string;
      contextNote?: string;
      affectedReqIds: string[];
      requestedDueDate?: string;
      attachmentNames: string[];
      loggedOnBehalf?: boolean;
    }
  ): Promise<ChangeRequest>;
  submitProReview(
    requestId: string,
    payload: {
      classification: RequestClassification;
      overrideReason?: string;
      proNotes?: string;
    }
  ): Promise<ChangeRequest>;
  recordDecision(
    requestId: string,
    payload: { decision: DecisionChoice; note: string }
  ): Promise<ChangeRequest>;
  lockAmendment(requestId: string): Promise<{ request: ChangeRequest; newVersion: BriefVersion }>;
  rerunComparison(requestId: string): Promise<ChangeRequest>;
}

export interface AIService {
  transcribeVoiceMock(
    inputId: string,
    language: string
  ): Promise<{ segments: TranscriptSegment[]; modelLabel: string; isMock: true }>;
  structureBriefMock(projectId: string): Promise<BriefVersion>;
  compareScopeMock(request: ChangeRequest, baseline: BriefVersion): Promise<ChangeRequest["aiAssessment"]>;
}

export interface NotificationService {
  list(role: UserRole): Promise<AppNotification[]>;
  markRead(id: string): Promise<void>;
  markAllRead(role: UserRole): Promise<void>;
}
