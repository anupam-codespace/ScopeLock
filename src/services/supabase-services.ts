import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AIService,
  BriefService,
  ChangeRequestService,
  DeliverableService,
  NotificationService,
  ProjectService,
} from "@/services/types";
import type {
  AppNotification,
  AuditEvent,
  BriefInputItem,
  BriefRequirement,
  BriefVersion,
  ChangeRequest,
  ClarificationThread,
  Deliverable,
  FeedbackItem,
  Project,
  ProjectInvitation,
  TranscriptSegment,
  UserRole,
} from "@/types/domain";
import type { Json } from "@/types/database.types";
import { getInitials } from "@/lib/utils";

/**
 * Real Supabase implementations for all Prompt 5 core product workflows.
 *
 * CRITICAL (Prompt 5 Section 10):
 * - NO fake AI classification, NO fabricated reasoning, NO mock confidence scores.
 * - Real Sarvam Dictate & Sarvam 105B belong to Prompt 6.
 */

function toUserRole(r: "owner_pro" | "client"): UserRole {
  return r === "owner_pro" ? "pro" : "client";
}

async function requireUserId() {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Please sign in to continue.");
  return { supabase, userId: user.id };
}

export const disabledSarvamAiService: AIService = {
  async transcribeVoiceMock() {
    throw new Error("Sarvam Dictate voice transcription is not connected yet (scheduled for Prompt 6).");
  },
  async structureBriefMock() {
    throw new Error("Sarvam 105B brief structuring is not connected yet (scheduled for Prompt 6). Create or edit requirements manually.");
  },
  async compareScopeMock() {
    throw new Error("Sarvam 105B scope comparison is not connected yet (scheduled for Prompt 6). Review requests manually below.");
  },
};

export const supabaseProjectService: ProjectService = {
  async listProjects() {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) throw new Error("Could not load projects.");
    return (data ?? []).map((p) => ({
      id: p.id,
      ownerProId: p.owner_id,
      ownerProName: "Project Owner",
      ownerProCompany: "",
      title: p.title,
      type: p.project_type,
      description: p.description,
      coverTone: p.cover_tone,
      coverInitials: p.cover_initials,
      status: p.status,
      briefOwner: p.brief_owner as Project["briefOwner"],
      targetDueDate: p.target_due_date ?? "",
      includedRevisionRounds: p.included_revision_rounds,
      activeBaselineVersionId: p.active_baseline_version_id ?? undefined,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      archivedAt: p.archived_at ?? undefined,
    }));
  },

  async getDashboardSummary() {
    const { supabase, userId } = await requireUserId();
    const [{ data: projects }, { data: feedback }, { data: changes }, { data: audits }] =
      await Promise.all([
        supabase.from("projects").select("id, title, status, active_baseline_version_id"),
        supabase.from("feedback_items").select("project_id, status").eq("status", "open"),
        supabase.from("change_requests").select("id, code, title, project_id, status"),
        supabase
          .from("audit_events")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    const openChanges = (changes ?? []).filter(
      (c) => !["approved_included", "amendment_locked", "declined"].includes(c.status)
    );
    const openChangeCountsByProject: Record<string, number> = {};
    for (const c of openChanges) {
      openChangeCountsByProject[c.project_id] = (openChangeCountsByProject[c.project_id] ?? 0) + 1;
    }

    const projMap = new Map((projects ?? []).map((p) => [p.id, p.title]));
    const recentActivity: AuditEvent[] = (audits ?? []).map((a) => ({
      id: a.id,
      projectId: a.project_id,
      projectTitle: projMap.get(a.project_id) ?? "Project",
      actorId: a.actor_id ?? "system",
      actorName: a.actor_id === userId ? "You" : "Project Member",
      actorRole: "system",
      eventType: a.event_type as AuditEvent["eventType"],
      summary: a.summary,
      createdAt: a.created_at,
    }));

    return {
      pendingBriefs: (projects ?? []).filter((p) => p.status === "pending_brief_approval").length,
      openRevisions: (feedback ?? []).length,
      deliverablesToReview: 0,
      openChangeCountsByProject,
      openChangesTotal: openChanges.length,
      pendingApprovals: (projects ?? []).filter((p) =>
        ["pending_brief_approval", "final_review"].includes(p.status)
      ).length,
      recentActivity,
      actionItems: [],
    };
  },

  async getOpenChangeProjectIds() {
    const { supabase } = await requireUserId();
    const { data } = await supabase
      .from("change_requests")
      .select("project_id, status");
    return Array.from(
      new Set(
        (data ?? [])
          .filter((c) => !["approved_included", "amendment_locked", "declined"].includes(c.status))
          .map((c) => c.project_id)
      )
    );
  },

  async listClients() {
    const { supabase, userId } = await requireUserId();
    const { data: memberships } = await supabase
      .from("project_memberships")
      .select("user_id, role")
      .eq("role", "client")
      .eq("status", "active");
    const ids = Array.from(new Set((memberships ?? []).map((m) => m.user_id))).filter(
      (id) => id !== userId
    );
    if (ids.length === 0) return [];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email, company, avatar_color")
      .in("id", ids);
    return (profiles ?? []).map((p) => ({
      id: p.id,
      name: p.full_name || p.email,
      email: p.email,
      company: p.company,
      avatarColor: p.avatar_color,
    }));
  },

  async getWorkspace(projectId) {
    const { supabase } = await requireUserId();
    const { data: p, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .single();
    if (error || !p) throw new Error("Project not found or access denied.");

    const [
      membersRes,
      invRes,
      inpRes,
      bvRes,
      appRes,
      thrRes,
      msgRes,
      delRes,
      dvRes,
      fbRes,
      crRes,
      assessRes,
      decRes,
      audRes,
      fdRes,
    ] = await Promise.all([
      supabase.from("project_memberships").select("*").eq("project_id", projectId).eq("status", "active"),
      supabase.from("project_invitations").select("*").eq("project_id", projectId),
      supabase.from("brief_inputs").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("brief_versions").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("brief_approvals").select("*").eq("project_id", projectId).is("invalidated_at", null),
      supabase.from("clarification_threads").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("clarification_messages").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
      supabase.from("deliverables").select("*").eq("project_id", projectId),
      supabase.from("deliverable_versions").select("*").eq("project_id", projectId).order("version_number", { ascending: true }),
      supabase.from("feedback_items").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("change_requests").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("scope_assessments").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("scope_decisions").select("*").eq("project_id", projectId),
      supabase.from("audit_events").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("final_deliveries").select("*").eq("project_id", projectId).maybeSingle(),
    ]);

    const memberIds = Array.from(new Set((membersRes.data ?? []).map((m) => m.user_id)));
    const { data: profiles } = memberIds.length
      ? await supabase.from("profiles").select("id, full_name, email, company").in("id", memberIds)
      : { data: [] as { id: string; full_name: string; email: string; company: string }[] };
    const profileMap = new Map((profiles ?? []).map((pr) => [pr.id, pr]));

    const ownerProfile = profileMap.get(p.owner_id);
    const clientMember = (membersRes.data ?? []).find((m) => m.role === "client");
    const clientProfile = clientMember ? profileMap.get(clientMember.user_id) : undefined;

    const briefVersions: BriefVersion[] = (bvRes.data ?? []).map((v) => ({
      id: v.id,
      projectId: v.project_id,
      versionLabel: v.version_label,
      state: v.state,
      summary: v.summary,
      requirements: (v.requirements ?? []) as unknown as BriefRequirement[],
      exclusions: (v.exclusions ?? []) as unknown as string[],
      milestones: (v.milestones ?? []) as unknown as { label: string; dueDate: string }[],
      includedRevisionRounds: v.included_revision_rounds,
      aiGenerated: v.ai_generated,
      aiNote: v.ai_model_label ?? undefined,
      parentVersionId: v.parent_version_id ?? undefined,
      linkedChangeRequestId: v.linked_change_request_id ?? undefined,
      contentHash: v.content_hash ?? undefined,
      signatures: (appRes.data ?? [])
        .filter((a) => a.brief_version_id === v.id)
        .map((a) => ({
          signerId: a.approver_id,
          signerName: profileMap.get(a.approver_id)?.full_name ?? "Member",
          signerRole: toUserRole(a.approver_role),
          note: a.note ?? undefined,
          signedAt: a.signed_at,
          versionRef: v.version_label,
        })),
      createdAt: v.created_at,
      lockedAt: v.locked_at ?? undefined,
    }));

    const activeBaseline = briefVersions.find((v) => v.id === p.active_baseline_version_id);

    const project: Project = {
      id: p.id,
      ownerProId: p.owner_id,
      ownerProName: ownerProfile?.full_name || ownerProfile?.email || "Project Owner",
      ownerProCompany: ownerProfile?.company || "",
      clientId: clientMember?.user_id,
      clientName: clientProfile?.full_name || clientProfile?.email,
      clientEmail: clientProfile?.email,
      clientCompany: clientProfile?.company,
      title: p.title,
      type: p.project_type,
      description: p.description,
      coverTone: p.cover_tone,
      coverInitials: p.cover_initials,
      status: p.status,
      briefOwner: p.brief_owner as Project["briefOwner"],
      targetDueDate: p.target_due_date ?? "",
      includedRevisionRounds: p.included_revision_rounds,
      activeBaselineVersionId: p.active_baseline_version_id ?? undefined,
      activeBaselineLabel: activeBaseline?.versionLabel,
      finalDelivery: fdRes.data
        ? {
            projectId,
            baselineVersionLabel: activeBaseline?.versionLabel ?? "v1.0",
            handoverNotes: fdRes.data.handover_notes,
            packageLinks: (fdRes.data.package_links ?? []) as unknown as { label: string; url: string }[],
            submittedAt: fdRes.data.submitted_at,
            submittedByName: profileMap.get(fdRes.data.submitted_by)?.full_name ?? "Owner",
            acceptedAt: fdRes.data.accepted_at ?? undefined,
            acceptedByName: fdRes.data.accepted_by
              ? profileMap.get(fdRes.data.accepted_by)?.full_name ?? "Client"
              : undefined,
          }
        : undefined,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      archivedAt: p.archived_at ?? undefined,
    };

    const invitations: ProjectInvitation[] = (invRes.data ?? []).map((i) => ({
      id: i.id,
      projectId: i.project_id,
      token: i.token_hash,
      email: i.invited_email,
      name: i.invited_name,
      note: i.note ?? undefined,
      firstStep: i.first_step as ProjectInvitation["firstStep"],
      status: i.status,
      createdAt: i.created_at,
      expiresAt: i.expires_at,
    }));

    const briefInputs: BriefInputItem[] = (inpRes.data ?? []).map((i) => ({
      id: i.id,
      projectId: i.project_id,
      kind: i.kind,
      title: i.title,
      content: i.content,
      authorId: i.author_id,
      authorName: profileMap.get(i.author_id)?.full_name ?? "Member",
      authorRole: i.author_id === p.owner_id ? "pro" : "client",
      createdAt: i.created_at,
      updatedAt: i.updated_at,
      durationSec: i.duration_sec ?? undefined,
      language: i.language ?? undefined,
      transcriptStatus: i.transcript_status,
      transcriptSegments: (i.transcript_segments ?? []) as unknown as TranscriptSegment[],
      fileName: i.file_name ?? undefined,
      fileSizeBytes: i.file_size_bytes ?? undefined,
      fileType: i.file_type ?? undefined,
      url: i.external_url ?? undefined,
    }));

    const clarifications: ClarificationThread[] = (thrRes.data ?? []).map((t) => ({
      id: t.id,
      projectId: t.project_id,
      linkedReqId: t.linked_req_id ?? undefined,
      linkedChangeRequestId: t.linked_change_request_id ?? undefined,
      source: t.source as ClarificationThread["source"],
      question: t.question,
      status: t.status,
      resolutionSummary: t.resolution_summary ?? undefined,
      messages: (msgRes.data ?? [])
        .filter((m) => m.thread_id === t.id)
        .map((m) => ({
          id: m.id,
          authorId: m.author_id,
          authorName: profileMap.get(m.author_id)?.full_name ?? "Member",
          authorRole: m.author_id === p.owner_id ? "pro" : "client",
          body: m.body,
          createdAt: m.created_at,
        })),
      createdBy: profileMap.get(t.created_by)?.full_name ?? "Member",
      createdAt: t.created_at,
      resolvedAt: t.resolved_at ?? undefined,
    }));

    const deliverables: Deliverable[] = (delRes.data ?? []).map((d) => ({
      id: d.id,
      projectId: d.project_id,
      linkedReqId: d.linked_req_id ?? undefined,
      title: d.title,
      description: d.description,
      formatSpec: d.format_spec,
      dueDate: d.due_date ?? p.target_due_date ?? "",
      status: d.status,
      versions: (dvRes.data ?? [])
        .filter((dv) => dv.deliverable_id === d.id)
        .map((dv) => ({
          id: dv.id,
          versionNumber: dv.version_number,
          fileName: dv.file_name,
          fileType: dv.file_type,
          fileSizeBytes: dv.file_size_bytes ?? undefined,
          externalUrl: dv.external_url ?? undefined,
          note: dv.note,
          uploadedBy: profileMap.get(dv.uploaded_by)?.full_name ?? "Owner",
          uploadedAt: dv.uploaded_at,
        })),
      createdAt: d.created_at,
    }));

    const feedback: FeedbackItem[] = (fbRes.data ?? []).map((f) => ({
      id: f.id,
      projectId: f.project_id,
      deliverableId: f.deliverable_id,
      deliverableVersion: f.deliverable_version_number,
      authorId: f.author_id,
      authorName: profileMap.get(f.author_id)?.full_name ?? "Member",
      authorRole: f.author_id === p.owner_id ? "pro" : "client",
      kind: f.kind,
      roundNumber: f.round_number ?? undefined,
      body: f.body,
      status: f.status,
      proReply: f.pro_reply ?? undefined,
      addressedInVersion: f.addressed_in_version ?? undefined,
      linkedChangeRequestId: f.linked_change_request_id ?? undefined,
      createdAt: f.created_at,
    }));

    const changeRequests: ChangeRequest[] = (crRes.data ?? []).map((c) => {
      const pinned = briefVersions.find((v) => v.id === c.pinned_baseline_version_id);
      const assess = (assessRes.data ?? []).find((a) => a.change_request_id === c.id);
      return {
        id: c.id,
        code: c.code,
        projectId: c.project_id,
        pinnedBaselineVersionId: c.pinned_baseline_version_id,
        pinnedBaselineLabel: pinned?.versionLabel ?? "v1.0",
        submittedById: c.submitted_by,
        submittedByName: profileMap.get(c.submitted_by)?.full_name ?? "Member",
        submittedByRole: c.submitted_by === p.owner_id ? "pro" : "client",
        loggedOnBehalf: c.logged_on_behalf,
        title: c.title,
        description: c.description,
        contextNote: c.context_note ?? undefined,
        affectedReqIds: c.affected_req_ids,
        requestedDueDate: c.requested_due_date ?? undefined,
        attachmentNames: c.attachment_paths,
        status: c.status,
        aiAssessment: assess
          ? {
              id: assess.id,
              modelLabel: assess.model_label,
              isMock: assess.is_mock as true,
              classification: assess.classification,
              confidence: assess.confidence as "clear_match" | "needs_verification" | "insufficient_context",
              summary: assess.summary,
              whyBullets: (assess.why_bullets ?? []) as unknown as string[],
              overlapBullets: (assess.overlap_bullets ?? []) as unknown as string[],
              deltaBullets: (assess.delta_bullets ?? []) as unknown as string[],
              missingInfo: (assess.missing_info ?? []) as unknown as string[],
              citedReqIds: assess.cited_req_ids,
              generatedAt: assess.created_at,
              proReviewed: Boolean(assess.pro_reviewed_at),
              proClassification: assess.pro_classification ?? undefined,
              proOverrideReason: assess.pro_override_reason ?? undefined,
              proNotes: assess.pro_notes ?? undefined,
              proReviewedAt: assess.pro_reviewed_at ?? undefined,
            }
          : undefined,
        decisions: (decRes.data ?? [])
          .filter((d) => d.change_request_id === c.id)
          .map((d) => ({
            signerId: d.decider_id,
            signerName: profileMap.get(d.decider_id)?.full_name ?? "Member",
            signerRole: toUserRole(d.decider_role),
            decision: d.decision,
            note: d.note ?? undefined,
            signedAt: d.decided_at,
            versionRef: pinned?.versionLabel ?? "v1.0",
          })),
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      };
    });

    const auditEvents: AuditEvent[] = (audRes.data ?? []).map((a) => ({
      id: a.id,
      projectId: a.project_id,
      projectTitle: p.title,
      actorId: a.actor_id ?? "system",
      actorName: a.actor_id ? profileMap.get(a.actor_id)?.full_name ?? "Member" : "System",
      actorRole: a.actor_id === p.owner_id ? "pro" : a.actor_id ? "client" : "system",
      eventType: a.event_type as AuditEvent["eventType"],
      summary: a.summary,
      createdAt: a.created_at,
    }));

    return {
      project,
      invitations,
      briefInputs,
      briefVersions,
      clarifications,
      deliverables,
      feedback,
      changeRequests,
      auditEvents,
    };
  },

  async createProject(input) {
    const { supabase, userId } = await requireUserId();
    const { data, error } = await supabase
      .from("projects")
      .insert({
        owner_id: userId,
        title: input.title,
        project_type: input.type,
        description: input.description,
        cover_initials: getInitials(input.title),
        target_due_date: input.targetDueDate || null,
        included_revision_rounds: input.includedRevisionRounds,
        brief_owner: input.briefOwner,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not create project.");

    if (input.clientEmail && input.clientName) {
      await supabase.rpc("create_project_invitation", {
        p_project_id: data.id,
        p_email: input.clientEmail,
        p_name: input.clientName,
        p_first_step: input.briefOwner === "pro" ? "review_brief" : "submit_brief",
        p_note: input.inviteNote || undefined,
      });
    }

    return {
      id: data.id,
      ownerProId: data.owner_id,
      ownerProName: "You",
      ownerProCompany: "",
      title: data.title,
      type: data.project_type,
      description: data.description,
      coverTone: data.cover_tone,
      coverInitials: data.cover_initials,
      status: data.status,
      briefOwner: data.brief_owner as Project["briefOwner"],
      targetDueDate: data.target_due_date ?? "",
      includedRevisionRounds: data.included_revision_rounds,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async archiveProject(projectId) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("projects")
      .update({ status: "archived", archived_at: new Date().toISOString() })
      .eq("id", projectId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not archive project.");
    return {
      id: data.id,
      ownerProId: data.owner_id,
      ownerProName: "You",
      ownerProCompany: "",
      title: data.title,
      type: data.project_type,
      description: data.description,
      coverTone: data.cover_tone,
      coverInitials: data.cover_initials,
      status: data.status,
      briefOwner: data.brief_owner as Project["briefOwner"],
      targetDueDate: data.target_due_date ?? "",
      includedRevisionRounds: data.included_revision_rounds,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      archivedAt: data.archived_at ?? undefined,
    };
  },

  async createInvitation(projectId, payload) {
    const res = await fetch("/api/invitations/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, ...payload }),
    });
    if (!res.ok) throw new Error("Unable to create invitation.");
    const json = (await res.json()) as {
      invitationId: string;
      rawToken: string;
      expiresAt: string;
    };
    return {
      id: json.invitationId,
      projectId,
      token: json.rawToken,
      email: payload.email,
      name: payload.name,
      note: payload.note,
      firstStep: payload.firstStep,
      status: "pending",
      createdAt: new Date().toISOString(),
      expiresAt: json.expiresAt,
    };
  },

  async revokeInvitation(invitationId) {
    const { supabase } = await requireUserId();
    const { error } = await supabase
      .from("project_invitations")
      .update({ status: "revoked" })
      .eq("id", invitationId);
    if (error) throw new Error("Unable to revoke invitation.");
  },

  async getInvitationByToken() {
    // Pending invitation preview must run via a dedicated signed server endpoint (no public table read).
    return null;
  },

  async acceptInvitation(token) {
    const res = await fetch("/api/invitations/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) throw new Error("Could not accept invitation.");
    const { projectId } = (await res.json()) as { projectId: string };
    const ws = await supabaseProjectService.getWorkspace(projectId);
    return ws.project;
  },

  async declineInvitation() {
    throw new Error("Declining via anonymous link requires the signed server endpoint.");
  },

  async submitFinalDelivery(projectId, payload) {
    const { supabase, userId } = await requireUserId();
    const ws = await supabaseProjectService.getWorkspace(projectId);
    if (!ws.project.activeBaselineVersionId) {
      throw new Error("Lock a brief baseline before submitting final delivery.");
    }
    const { error } = await supabase.from("final_deliveries").upsert({
      project_id: projectId,
      baseline_version_id: ws.project.activeBaselineVersionId,
      handover_notes: payload.handoverNotes,
      package_links: payload.packageLinks as unknown as NonNullable<Json>,
      submitted_by: userId,
    });
    if (error) throw new Error("Could not submit final delivery.");
    await supabase.from("projects").update({ status: "final_review" }).eq("id", projectId);
    return (await supabaseProjectService.getWorkspace(projectId)).project;
  },

  async acceptFinalDelivery(projectId) {
    const { supabase } = await requireUserId();
    const { error } = await supabase.rpc("accept_final_delivery", { p_project_id: projectId });
    if (error) throw new Error("Could not accept final delivery.");
    return (await supabaseProjectService.getWorkspace(projectId)).project;
  },

  async requestFinalFix(projectId, note) {
    const { supabase, userId } = await requireUserId();
    await supabase.from("projects").update({ status: "revision_requested" }).eq("id", projectId);
    const { data: del } = await supabase
      .from("deliverables")
      .select("id")
      .eq("project_id", projectId)
      .limit(1)
      .maybeSingle();
    if (del) {
      await supabase.from("feedback_items").insert({
        project_id: projectId,
        deliverable_id: del.id,
        deliverable_version_number: 1,
        author_id: userId,
        kind: "correction",
        body: `[Final Review] ${note}`,
      });
    }
  },
};

export const supabaseBriefService: BriefService = {
  async saveTextSection(projectId, title, content) {
    const { supabase, userId } = await requireUserId();
    const { data: existing } = await supabase
      .from("brief_inputs")
      .select("id")
      .eq("project_id", projectId)
      .eq("kind", "text_section")
      .eq("title", title)
      .maybeSingle();

    const result = existing
      ? await supabase.from("brief_inputs").update({ content }).eq("id", existing.id).select("*").single()
      : await supabase
          .from("brief_inputs")
          .insert({ project_id: projectId, author_id: userId, kind: "text_section", title, content })
          .select("*")
          .single();

    if (result.error || !result.data) throw new Error("Could not save brief notes.");
    const i = result.data;
    return {
      id: i.id,
      projectId: i.project_id,
      kind: i.kind,
      title: i.title,
      content: i.content,
      authorId: i.author_id,
      authorName: "You",
      authorRole: "pro",
      createdAt: i.created_at,
      updatedAt: i.updated_at,
    };
  },

  async addReference(projectId, item) {
    const { supabase, userId } = await requireUserId();
    const { data, error } = await supabase
      .from("brief_inputs")
      .insert({
        project_id: projectId,
        author_id: userId,
        kind: item.kind,
        title: item.title,
        content: item.content,
        file_name: item.fileName ?? null,
        file_size_bytes: item.fileSizeBytes ?? null,
        file_type: item.fileType ?? null,
        external_url: item.url ?? null,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not save reference.");
    return {
      id: data.id,
      projectId: data.project_id,
      kind: data.kind,
      title: data.title,
      content: data.content,
      authorId: data.author_id,
      authorName: "You",
      authorRole: "pro",
      fileName: data.file_name ?? undefined,
      fileSizeBytes: data.file_size_bytes ?? undefined,
      fileType: data.file_type ?? undefined,
      url: data.external_url ?? undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async removeInput(inputId) {
    const { supabase } = await requireUserId();
    const { error } = await supabase.from("brief_inputs").delete().eq("id", inputId);
    if (error) throw new Error("Could not remove input.");
  },

  async createVoiceNote(projectId, payload) {
    const { supabase, userId } = await requireUserId();
    const { data, error } = await supabase
      .from("brief_inputs")
      .insert({
        project_id: projectId,
        author_id: userId,
        kind: "voice_note",
        title: payload.title,
        content: "Voice note uploaded (Sarvam Dictate connects in Prompt 6).",
        language: payload.language,
        duration_sec: payload.durationSec,
        transcript_status: "none",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not save voice note metadata.");
    return {
      id: data.id,
      projectId: data.project_id,
      kind: "voice_note",
      title: data.title,
      content: data.content,
      authorId: data.author_id,
      authorName: "You",
      authorRole: "pro",
      language: data.language ?? undefined,
      durationSec: data.duration_sec ?? undefined,
      transcriptStatus: "none",
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async updateTranscript(inputId, segments, markReviewed) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("brief_inputs")
      .update({
        transcript_segments: segments as unknown as NonNullable<Json>,
        transcript_status: markReviewed ? "reviewed" : "needs_review",
        reviewed_at: markReviewed ? new Date().toISOString() : null,
      })
      .eq("id", inputId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not update transcript.");
    return {
      id: data.id,
      projectId: data.project_id,
      kind: data.kind,
      title: data.title,
      content: data.content,
      authorId: data.author_id,
      authorName: "You",
      authorRole: "pro",
      transcriptStatus: data.transcript_status,
      transcriptSegments: segments,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async saveBriefDraft(projectId, patch) {
    const { supabase, userId } = await requireUserId();
    const { data: existing } = await supabase
      .from("brief_versions")
      .select("id, version_label")
      .eq("project_id", projectId)
      .in("state", ["draft", "pending_approval"])
      .maybeSingle();

    const payload = {
      summary: patch.summary,
      requirements: patch.requirements as unknown as NonNullable<Json>,
      exclusions: patch.exclusions as unknown as NonNullable<Json>,
      milestones: patch.milestones as unknown as NonNullable<Json>,
      included_revision_rounds: patch.includedRevisionRounds,
    };

    const res = existing
      ? await supabase.from("brief_versions").update(payload).eq("id", existing.id).select("*").single()
      : await supabase
          .from("brief_versions")
          .insert({
            project_id: projectId,
            created_by: userId,
            version_label: "v0.1",
            state: "draft",
            ...payload,
          })
          .select("*")
          .single();

    if (res.error || !res.data) throw new Error("Could not save brief draft.");
    const v = res.data;
    return {
      id: v.id,
      projectId: v.project_id,
      versionLabel: v.version_label,
      state: v.state,
      summary: v.summary,
      requirements: patch.requirements,
      exclusions: patch.exclusions,
      milestones: patch.milestones,
      includedRevisionRounds: v.included_revision_rounds,
      aiGenerated: v.ai_generated,
      signatures: [],
      createdAt: v.created_at,
    };
  },

  async sendForApproval(projectId, versionId) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("brief_versions")
      .update({ state: "pending_approval" })
      .eq("id", versionId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not send brief for approval.");
    await supabase.from("projects").update({ status: "pending_brief_approval" }).eq("id", projectId);
    return {
      id: data.id,
      projectId: data.project_id,
      versionLabel: data.version_label,
      state: data.state,
      summary: data.summary,
      requirements: (data.requirements ?? []) as unknown as BriefRequirement[],
      exclusions: (data.exclusions ?? []) as unknown as string[],
      milestones: (data.milestones ?? []) as unknown as { label: string; dueDate: string }[],
      includedRevisionRounds: data.included_revision_rounds,
      aiGenerated: data.ai_generated,
      signatures: [],
      createdAt: data.created_at,
    };
  },

  async approveBriefVersion(projectId, versionId, note) {
    const { supabase } = await requireUserId();
    const { error } = await supabase.rpc("approve_brief_version", {
      p_brief_version_id: versionId,
      p_note: note || undefined,
    });
    if (error) throw new Error("Could not record approval.");
    const ws = await supabaseProjectService.getWorkspace(projectId);
    const updated = ws.briefVersions.find((v) => v.id === versionId);
    if (!updated) throw new Error("Approved version unavailable.");
    return updated;
  },

  async requestBriefChanges(projectId, versionId, question, linkedReqId) {
    const { supabase } = await requireUserId();
    await supabase.from("brief_versions").update({ state: "draft" }).eq("id", versionId);
    await supabase.from("projects").update({ status: "clarification_needed" }).eq("id", projectId);
    return supabaseBriefService.addClarification(projectId, question, linkedReqId);
  },

  async addClarification(projectId, question, linkedReqId, linkedChangeRequestId) {
    const { supabase, userId } = await requireUserId();
    const { data, error } = await supabase
      .from("clarification_threads")
      .insert({
        project_id: projectId,
        created_by: userId,
        question,
        linked_req_id: linkedReqId ?? null,
        linked_change_request_id: linkedChangeRequestId ?? null,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not post clarification.");
    return {
      id: data.id,
      projectId: data.project_id,
      linkedReqId: data.linked_req_id ?? undefined,
      source: data.source as ClarificationThread["source"],
      question: data.question,
      status: data.status,
      messages: [],
      createdBy: "You",
      createdAt: data.created_at,
    };
  },

  async replyClarification(threadId, body) {
    const { supabase, userId } = await requireUserId();
    const { data: thread } = await supabase
      .from("clarification_threads")
      .select("*")
      .eq("id", threadId)
      .single();
    if (!thread) throw new Error("Thread not found.");
    const { error } = await supabase.from("clarification_messages").insert({
      thread_id: threadId,
      project_id: thread.project_id,
      author_id: userId,
      body,
    });
    if (error) throw new Error("Could not post reply.");
    const ws = await supabaseProjectService.getWorkspace(thread.project_id);
    const updated = ws.clarifications.find((c) => c.id === threadId);
    if (!updated) throw new Error("Thread missing.");
    return updated;
  },

  async resolveClarification(threadId, summary) {
    const { supabase, userId } = await requireUserId();
    const { data, error } = await supabase
      .from("clarification_threads")
      .update({
        status: "resolved",
        resolution_summary: summary,
        resolved_by: userId,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", threadId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not resolve thread.");
    return {
      id: data.id,
      projectId: data.project_id,
      source: data.source as ClarificationThread["source"],
      question: data.question,
      status: data.status,
      resolutionSummary: data.resolution_summary ?? undefined,
      messages: [],
      createdBy: "Member",
      createdAt: data.created_at,
      resolvedAt: data.resolved_at ?? undefined,
    };
  },

  async reopenClarification(threadId) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("clarification_threads")
      .update({ status: "open", resolved_at: null })
      .eq("id", threadId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not reopen thread.");
    return {
      id: data.id,
      projectId: data.project_id,
      source: data.source as ClarificationThread["source"],
      question: data.question,
      status: data.status,
      messages: [],
      createdBy: "Member",
      createdAt: data.created_at,
    };
  },
};

export const supabaseDeliverableService: DeliverableService = {
  async addDeliverable(projectId, payload) {
    const { supabase, userId } = await requireUserId();
    const { data: del, error } = await supabase
      .from("deliverables")
      .insert({
        project_id: projectId,
        linked_req_id: payload.linkedReqId ?? null,
        title: payload.title,
        description: payload.description,
        format_spec: payload.formatSpec,
        due_date: payload.dueDate || null,
        status: "in_review",
        created_by: userId,
      })
      .select("*")
      .single();
    if (error || !del) throw new Error("Could not create deliverable.");
    await supabase.from("deliverable_versions").insert({
      deliverable_id: del.id,
      project_id: projectId,
      version_number: 1,
      file_name: payload.fileName,
      file_type: payload.fileType,
      file_size_bytes: payload.fileSizeBytes ?? null,
      external_url: payload.externalUrl ?? null,
      note: payload.note,
      uploaded_by: userId,
    });
    const ws = await supabaseProjectService.getWorkspace(projectId);
    return ws.deliverables.find((d) => d.id === del.id)!;
  },

  async uploadNewVersion(deliverableId, payload) {
    const { supabase, userId } = await requireUserId();
    const { data: del } = await supabase.from("deliverables").select("*").eq("id", deliverableId).single();
    if (!del) throw new Error("Deliverable not found.");
    const { data: existing } = await supabase
      .from("deliverable_versions")
      .select("version_number")
      .eq("deliverable_id", deliverableId)
      .order("version_number", { ascending: false })
      .limit(1);
    const nextNum = (existing?.[0]?.version_number ?? 0) + 1;
    const { error } = await supabase.from("deliverable_versions").insert({
      deliverable_id: deliverableId,
      project_id: del.project_id,
      version_number: nextNum,
      file_name: payload.fileName,
      file_type: payload.fileType,
      file_size_bytes: payload.fileSizeBytes ?? null,
      external_url: payload.externalUrl ?? null,
      note: payload.note,
      uploaded_by: userId,
    });
    if (error) throw new Error("Could not upload version.");
    await supabase.from("deliverables").update({ status: "in_review" }).eq("id", deliverableId);
    const ws = await supabaseProjectService.getWorkspace(del.project_id);
    return ws.deliverables.find((d) => d.id === deliverableId)!;
  },

  async approveDeliverable(deliverableId) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("deliverables")
      .update({ status: "approved" })
      .eq("id", deliverableId)
      .select("project_id")
      .single();
    if (error || !data) throw new Error("Could not approve deliverable.");
    const ws = await supabaseProjectService.getWorkspace(data.project_id);
    return ws.deliverables.find((d) => d.id === deliverableId)!;
  },

  async submitFeedback(deliverableId, payload) {
    const { supabase, userId } = await requireUserId();
    const { data: del } = await supabase.from("deliverables").select("project_id").eq("id", deliverableId).single();
    if (!del) throw new Error("Deliverable not found.");
    const [{ data: latestVer }, { data: rounds }] = await Promise.all([
      supabase
        .from("deliverable_versions")
        .select("version_number")
        .eq("deliverable_id", deliverableId)
        .order("version_number", { ascending: false })
        .limit(1),
      supabase
        .from("feedback_items")
        .select("round_number")
        .eq("project_id", del.project_id)
        .eq("kind", "included_revision"),
    ]);
    const latestVersionNumber = latestVer?.[0]?.version_number ?? 1;
    const nextRound = (rounds ?? []).reduce((m, r) => Math.max(m, r.round_number ?? 0), 0) + 1;

    const { data, error } = await supabase
      .from("feedback_items")
      .insert({
        project_id: del.project_id,
        deliverable_id: deliverableId,
        deliverable_version_number: latestVersionNumber,
        author_id: userId,
        kind: payload.kind,
        round_number: payload.kind === "included_revision" ? nextRound : null,
        body: payload.body,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not submit feedback.");
    await supabase
      .from("deliverables")
      .update({ status: payload.kind === "correction" ? "correction_open" : "revision_open" })
      .eq("id", deliverableId);
    return {
      id: data.id,
      projectId: data.project_id,
      deliverableId: data.deliverable_id,
      deliverableVersion: data.deliverable_version_number,
      authorId: data.author_id,
      authorName: "You",
      authorRole: "client",
      kind: data.kind,
      roundNumber: data.round_number ?? undefined,
      body: data.body,
      status: data.status,
      createdAt: data.created_at,
    };
  },

  async updateFeedbackStatus(feedbackId, status, proReply) {
    const { supabase } = await requireUserId();
    const { data, error } = await supabase
      .from("feedback_items")
      .update({ status, pro_reply: proReply ?? null })
      .eq("id", feedbackId)
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not update feedback.");
    return {
      id: data.id,
      projectId: data.project_id,
      deliverableId: data.deliverable_id,
      deliverableVersion: data.deliverable_version_number,
      authorId: data.author_id,
      authorName: "Member",
      authorRole: "client",
      kind: data.kind,
      roundNumber: data.round_number ?? undefined,
      body: data.body,
      status: data.status,
      proReply: data.pro_reply ?? undefined,
      createdAt: data.created_at,
    };
  },
};

export const supabaseChangeRequestService: ChangeRequestService = {
  async createChangeRequest(projectId, payload) {
    const { supabase, userId } = await requireUserId();
    const ws = await supabaseProjectService.getWorkspace(projectId);
    if (!ws.project.activeBaselineVersionId) {
      throw new Error("Lock a brief baseline before submitting change requests.");
    }
    const code = `CR-${String(ws.changeRequests.length + 1).padStart(2, "0")}`;
    // Real Prompt 5 mode: status starts at `pro_review` (manual human review — NO fake AI!).
    const { data, error } = await supabase
      .from("change_requests")
      .insert({
        project_id: projectId,
        code,
        pinned_baseline_version_id: ws.project.activeBaselineVersionId,
        submitted_by: userId,
        logged_on_behalf: payload.loggedOnBehalf ?? false,
        title: payload.title,
        description: payload.description,
        context_note: payload.contextNote ?? null,
        affected_req_ids: payload.affectedReqIds,
        requested_due_date: payload.requestedDueDate || null,
        attachment_paths: payload.attachmentNames,
        status: "pro_review",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Could not submit change request.");
    const fresh = await supabaseProjectService.getWorkspace(projectId);
    return fresh.changeRequests.find((c) => c.id === data.id)!;
  },

  async submitProReview(requestId, payload) {
    const { supabase, userId } = await requireUserId();
    const { data: cr } = await supabase
      .from("change_requests")
      .select("project_id, pinned_baseline_version_id")
      .eq("id", requestId)
      .single();
    if (!cr) throw new Error("Change request not found.");
    await supabase.from("scope_assessments").insert({
      project_id: cr.project_id,
      change_request_id: requestId,
      baseline_version_id: cr.pinned_baseline_version_id,
      model_label: "Human Review (Prompt 5 — no AI)",
      is_mock: false,
      classification: payload.classification,
      confidence: "clear_match",
      summary: payload.proNotes || "Reviewed manually against the approved baseline.",
      pro_reviewed_by: userId,
      pro_classification: payload.classification,
      pro_override_reason: payload.overrideReason ?? null,
      pro_notes: payload.proNotes ?? null,
      pro_reviewed_at: new Date().toISOString(),
    });
    await supabase
      .from("change_requests")
      .update({
        status: payload.classification === "unclear" ? "needs_clarification" : "awaiting_decisions",
      })
      .eq("id", requestId);
    const fresh = await supabaseProjectService.getWorkspace(cr.project_id);
    return fresh.changeRequests.find((c) => c.id === requestId)!;
  },

  async recordDecision(requestId, payload) {
    const { supabase } = await requireUserId();
    const { error } = await supabase.rpc("record_scope_decision", {
      p_change_request_id: requestId,
      p_decision: payload.decision,
      p_note: payload.note || undefined,
    });
    if (error) throw new Error("Could not record decision.");
    const { data: cr } = await supabase.from("change_requests").select("project_id").eq("id", requestId).single();
    const fresh = await supabaseProjectService.getWorkspace(cr!.project_id);
    return fresh.changeRequests.find((c) => c.id === requestId)!;
  },

  async lockAmendment(requestId) {
    const { supabase } = await requireUserId();
    const { data: newVersionId, error } = await supabase.rpc("lock_scope_amendment", {
      p_change_request_id: requestId,
    });
    if (error || !newVersionId) throw new Error("Could not lock scope amendment.");
    const { data: cr } = await supabase.from("change_requests").select("project_id").eq("id", requestId).single();
    const fresh = await supabaseProjectService.getWorkspace(cr!.project_id);
    return {
      request: fresh.changeRequests.find((c) => c.id === requestId)!,
      newVersion: fresh.briefVersions.find((v) => v.id === newVersionId)!,
    };
  },

  async rerunComparison() {
    throw new Error("AI scope comparison connects in Prompt 6 (Sarvam 105B).");
  },
};

export const supabaseNotificationService: NotificationService = {
  async list() {
    const { supabase, userId } = await requireUserId();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((n): AppNotification => ({
      id: n.id,
      recipientRole: "pro",
      projectId: n.project_id ?? "",
      projectTitle: "Project",
      category: n.category as AppNotification["category"],
      title: n.title,
      body: n.body,
      targetHref: n.target_href,
      read: Boolean(n.read_at),
      createdAt: n.created_at,
    }));
  },

  async markRead(id) {
    const { supabase } = await requireUserId();
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  },

  async markAllRead() {
    const { supabase, userId } = await requireUserId();
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("recipient_id", userId)
      .is("read_at", null);
  },
};
