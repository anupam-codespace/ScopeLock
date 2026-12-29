import type {
  AuthService,
  BriefService,
  ChangeRequestService,
  DeliverableService,
  NotificationService,
  ProjectService,
} from "@/services/types";
import type {
  BriefVersion,
  ChangeRequest,
  Deliverable,
  FeedbackItem,
  Project,
  ProjectInvitation,
  UserRole,
} from "@/types/domain";
import { appendAudit, delay, loadDb, pushNotification, saveDb } from "@/services/mock-store";
import { mockAiService } from "@/services/mock-ai-service";
import { getInitials, makeId, shortHash } from "@/lib/utils";
import { addDays } from "date-fns";

const COVER_TONES = ["#182B4D", "#554CE0", "#1B8F58", "#884905", "#435068", "#4B25AB"];

export const mockAuthService: AuthService = {
  async getCurrentUser() {
    await delay(60);
    const db = loadDb();
    return { ...db.users[db.currentUserRole] };
  },
  async switchDemoRole(role: UserRole) {
    await delay(80);
    const db = loadDb();
    db.currentUserRole = role;
    saveDb(db);
    return { ...db.users[role] };
  },
  async updateProfile(patch) {
    await delay(180);
    const db = loadDb();
    db.users[db.currentUserRole] = {
      ...db.users[db.currentUserRole],
      ...patch,
    };
    saveDb(db);
    return { ...db.users[db.currentUserRole] };
  },
};

export const mockProjectService: ProjectService = {
  async listProjects(role) {
    await delay(120);
    const db = loadDb();
    if (role === "client") {
      const clientId = db.users.client.id;
      return db.projects
        .filter((p) => p.clientId === clientId && p.status !== "draft")
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return [...db.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getDashboardSummary(role) {
    await delay(100);
    const db = loadDb();
    const projects =
      role === "client"
        ? db.projects.filter((p) => p.clientId === db.users.client.id && p.status !== "draft")
        : db.projects;
    const visibleIds = new Set(projects.map((p) => p.id));

    const pendingBriefVersions = db.briefVersions.filter(
      (v) =>
        visibleIds.has(v.projectId) &&
        v.state === "pending_approval" &&
        !v.signatures.some((s) => s.signerRole === role)
    );
    const openRevisions = db.feedback.filter(
      (f) => visibleIds.has(f.projectId) && f.status === "open"
    ).length;
    const deliverablesToReview = db.deliverables.filter(
      (d) => visibleIds.has(d.projectId) && d.status === "in_review"
    ).length;
    const openChanges = db.changeRequests.filter(
      (c) =>
        visibleIds.has(c.projectId) &&
        !["approved_included", "amendment_locked", "declined"].includes(c.status)
    );
    const openChangeCountsByProject: Record<string, number> = {};
    for (const c of openChanges) {
      openChangeCountsByProject[c.projectId] = (openChangeCountsByProject[c.projectId] ?? 0) + 1;
    }

    const pendingChangeDecisions = openChanges.filter(
      (c) =>
        (role === "pro" && c.status === "pro_review") ||
        (c.status === "awaiting_decisions" && !c.decisions.some((d) => d.signerRole === role)) ||
        (c.status === "amendment_pending" &&
          !c.amendmentDraft?.signatures.some((s) => s.signerRole === role))
    ).length;

    const pendingFinal = projects.filter((p) => p.status === "final_review").length;

    const actionItems: { id: string; title: string; subtitle: string; href: string; cta: string }[] = [];
    for (const v of pendingBriefVersions) {
      const proj = projects.find((p) => p.id === v.projectId);
      if (proj) {
        actionItems.push({
          id: `act-${v.id}`,
          title: `Approve brief ${v.versionLabel} for ${proj.title}`,
          subtitle: "Review the structured scope together and add your sign-off.",
          href: `/projects/${proj.id}/brief/approve`,
          cta: "Review Brief",
        });
      }
    }
    if (role === "client") {
      for (const d of db.deliverables.filter((x) => visibleIds.has(x.projectId) && x.status === "in_review")) {
        const proj = projects.find((p) => p.id === d.projectId);
        if (proj) {
          actionItems.push({
            id: `act-${d.id}`,
            title: `Review deliverable: ${d.title}`,
            subtitle: proj.title,
            href: `/projects/${proj.id}/deliverables/${d.id}`,
            cta: "Review Work",
          });
        }
      }
      for (const proj of projects.filter((p) => p.status === "final_review")) {
        actionItems.push({
          id: `act-fin-${proj.id}`,
          title: `Accept final delivery: ${proj.title}`,
          subtitle: "Check the handover package to wrap up the project.",
          href: `/projects/${proj.id}/delivery`,
          cta: "Review Delivery",
        });
      }
    }
    for (const c of openChanges) {
      const proj = projects.find((p) => p.id === c.projectId);
      if (!proj) continue;
      if (role === "pro" && c.status === "pro_review") {
        actionItems.push({
          id: `act-${c.id}`,
          title: `Review ${c.code}: ${c.title}`,
          subtitle: `${proj.title} · Simulated comparison ready`,
          href: `/projects/${proj.id}/requests/${c.id}`,
          cta: "Inspect Scope",
        });
      }
      if (c.status === "awaiting_decisions" && !c.decisions.some((d) => d.signerRole === role)) {
        actionItems.push({
          id: `act-dec-${c.id}`,
          title: `Record decision on ${c.code}: ${c.title}`,
          subtitle: proj.title,
          href: `/projects/${proj.id}/requests/${c.id}`,
          cta: "Decide",
        });
      }
      if (
        c.status === "amendment_pending" &&
        !c.amendmentDraft?.signatures.some((s) => s.signerRole === role)
      ) {
        actionItems.push({
          id: `act-amd-${c.id}`,
          title: `Lock amendment ${c.amendmentDraft?.newVersionLabel ?? ""} (${c.code})`,
          subtitle: proj.title,
          href: `/projects/${proj.id}/requests/${c.id}`,
          cta: "Confirm Lock",
        });
      }
    }

    return {
      pendingBriefs: pendingBriefVersions.length,
      openRevisions,
      deliverablesToReview,
      openChangeCountsByProject,
      openChangesTotal: openChanges.length,
      pendingApprovals: pendingBriefVersions.length + pendingChangeDecisions + (role === "client" ? pendingFinal : 0),
      recentActivity: db.auditEvents.filter((a) => visibleIds.has(a.projectId)).slice(0, 5),
      actionItems,
    };
  },

  async getOpenChangeProjectIds(role) {
    await delay(80);
    const db = loadDb();
    const visibleIds = new Set(
      role === "client"
        ? db.projects.filter((p) => p.clientId === db.users.client.id && p.status !== "draft").map((p) => p.id)
        : db.projects.map((p) => p.id)
    );
    return Array.from(
      new Set(
        db.changeRequests
          .filter(
            (c) =>
              visibleIds.has(c.projectId) &&
              !["approved_included", "amendment_locked", "declined"].includes(c.status)
          )
          .map((c) => c.projectId)
      )
    );
  },

  async listClients() {
    await delay(100);
    return [...loadDb().clients];
  },

  async getWorkspace(projectId) {
    await delay(120);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    return {
      project: { ...project },
      invitations: db.invitations.filter((i) => i.projectId === projectId),
      briefInputs: db.briefInputs.filter((i) => i.projectId === projectId),
      briefVersions: db.briefVersions
        .filter((v) => v.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      clarifications: db.clarifications
        .filter((c) => c.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      deliverables: db.deliverables.filter((d) => d.projectId === projectId),
      feedback: db.feedback
        .filter((f) => f.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      changeRequests: db.changeRequests
        .filter((c) => c.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      auditEvents: db.auditEvents
        .filter((a) => a.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  },

  async createProject(input) {
    await delay(260);
    const db = loadDb();
    const pro = db.users.pro;
    const id = makeId("proj");
    const hasInvite = Boolean(input.clientEmail && input.clientName);

    const project: Project = {
      id,
      ownerProId: pro.id,
      ownerProName: pro.name,
      ownerProCompany: pro.company,
      title: input.title,
      type: input.type,
      description: input.description,
      coverTone: COVER_TONES[db.projects.length % COVER_TONES.length] ?? "#182B4D",
      coverInitials: getInitials(input.title),
      status: hasInvite ? "briefing" : "draft",
      briefOwner: input.briefOwner,
      targetDueDate: input.targetDueDate,
      includedRevisionRounds: input.includedRevisionRounds,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.projects.unshift(project);

    if (hasInvite && input.clientEmail && input.clientName) {
      db.invitations.unshift({
        id: makeId("inv"),
        projectId: id,
        token: makeId("join"),
        email: input.clientEmail,
        name: input.clientName,
        note: input.inviteNote,
        firstStep: input.briefOwner === "pro" ? "review_brief" : "submit_brief",
        status: "pending",
        createdAt: new Date().toISOString(),
        expiresAt: addDays(new Date(), 7).toISOString(),
      });
      if (!db.clients.some((c) => c.email.toLowerCase() === input.clientEmail?.toLowerCase())) {
        db.clients.push({
          id: makeId("client"),
          name: input.clientName,
          email: input.clientEmail,
          company: "Invited Client",
          avatarColor: "#6C63FF",
        });
      }
    }

    appendAudit(db, {
      projectId: id,
      projectTitle: project.title,
      actorId: pro.id,
      actorName: pro.name,
      actorRole: "pro",
      eventType: "project",
      summary: hasInvite
        ? `Created project and queued invitation for ${input.clientName}.`
        : "Created project draft.",
      targetHref: `/projects/${id}`,
    });

    saveDb(db);
    return project;
  },

  async archiveProject(projectId) {
    await delay(180);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    project.status = "archived";
    project.archivedAt = new Date().toISOString();
    project.updatedAt = new Date().toISOString();
    const actor = db.users[db.currentUserRole];
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "project",
      summary: "Archived project (full history remains read-only).",
    });
    saveDb(db);
    return project;
  },

  async createInvitation(projectId, payload) {
    await delay(220);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    // Revoke any old pending invite for same project
    db.invitations
      .filter((i) => i.projectId === projectId && i.status === "pending")
      .forEach((i) => {
        i.status = "revoked";
      });
    const invitation: ProjectInvitation = {
      id: makeId("inv"),
      projectId,
      token: makeId("join"),
      email: payload.email,
      name: payload.name,
      note: payload.note,
      firstStep: payload.firstStep,
      status: "pending",
      createdAt: new Date().toISOString(),
      expiresAt: addDays(new Date(), 7).toISOString(),
    };
    db.invitations.unshift(invitation);
    if (project.status === "draft") project.status = "briefing";
    project.updatedAt = new Date().toISOString();

    if (!db.clients.some((c) => c.email.toLowerCase() === payload.email.toLowerCase())) {
      db.clients.push({
        id: makeId("client"),
        name: payload.name,
        email: payload.email,
        company: "Invited Client",
        avatarColor: "#6C63FF",
      });
    }

    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: db.users.pro.id,
      actorName: db.users.pro.name,
      actorRole: "pro",
      eventType: "invite",
      summary: `Sent invitation to ${payload.name} (${payload.email}).`,
    });
    saveDb(db);
    return invitation;
  },

  async revokeInvitation(invitationId) {
    await delay(150);
    const db = loadDb();
    const inv = db.invitations.find((i) => i.id === invitationId);
    if (inv) inv.status = "revoked";
    saveDb(db);
  },

  async getInvitationByToken(token) {
    await delay(150);
    const db = loadDb();
    const invitation = db.invitations.find((i) => i.token === token);
    if (!invitation) return null;
    const project = db.projects.find((p) => p.id === invitation.projectId);
    if (!project) return null;
    return { invitation: { ...invitation }, project: { ...project } };
  },

  async acceptInvitation(token) {
    await delay(240);
    const db = loadDb();
    const invitation = db.invitations.find((i) => i.token === token);
    if (!invitation) throw new Error("Invitation not found.");
    if (invitation.status !== "pending") throw new Error(`Invitation is ${invitation.status}.`);
    const project = db.projects.find((p) => p.id === invitation.projectId);
    if (!project) throw new Error("Project not found.");

    const client = db.users.client;
    invitation.status = "accepted";
    project.clientId = client.id;
    project.clientName = client.name;
    project.clientEmail = client.email;
    project.clientCompany = client.company;
    if (project.status === "draft") project.status = "briefing";
    project.updatedAt = new Date().toISOString();
    db.currentUserRole = "client";

    appendAudit(db, {
      projectId: project.id,
      projectTitle: project.title,
      actorId: client.id,
      actorName: client.name,
      actorRole: "client",
      eventType: "invite",
      summary: `${client.name} accepted the invitation and joined the workspace.`,
      targetHref: `/projects/${project.id}/brief`,
    });
    pushNotification(db, {
      recipientRole: "pro",
      projectId: project.id,
      projectTitle: project.title,
      category: "invites",
      title: "Client joined your project",
      body: `${client.name} accepted the invitation to ${project.title}.`,
      targetHref: `/projects/${project.id}`,
    });
    saveDb(db);
    return project;
  },

  async declineInvitation(token) {
    await delay(180);
    const db = loadDb();
    const invitation = db.invitations.find((i) => i.token === token);
    if (!invitation) return;
    invitation.status = "declined";
    saveDb(db);
  },

  async submitFinalDelivery(projectId, payload) {
    await delay(240);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const pro = db.users.pro;
    project.finalDelivery = {
      projectId,
      baselineVersionLabel: project.activeBaselineLabel ?? "v1.0",
      handoverNotes: payload.handoverNotes,
      packageLinks: payload.packageLinks,
      submittedAt: new Date().toISOString(),
      submittedByName: pro.name,
    };
    project.status = "final_review";
    project.updatedAt = new Date().toISOString();
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: pro.id,
      actorName: pro.name,
      actorRole: "pro",
      eventType: "delivery",
      summary: "Submitted final delivery package for client acceptance.",
      targetHref: `/projects/${projectId}/delivery`,
    });
    pushNotification(db, {
      recipientRole: "client",
      projectId,
      projectTitle: project.title,
      category: "deliverables",
      title: "Final delivery is ready",
      body: `${pro.name} submitted the final delivery package for ${project.title}.`,
      targetHref: `/projects/${projectId}/delivery`,
    });
    saveDb(db);
    return project;
  },

  async acceptFinalDelivery(projectId) {
    await delay(260);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project || !project.finalDelivery) throw new Error("Final delivery not found.");
    const client = db.users.client;
    project.finalDelivery.acceptedAt = new Date().toISOString();
    project.finalDelivery.acceptedByName = client.name;
    project.status = "completed";
    project.updatedAt = new Date().toISOString();
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: client.id,
      actorName: client.name,
      actorRole: "client",
      eventType: "delivery",
      summary: "Accepted final delivery and marked the project completed.",
      targetHref: `/projects/${projectId}/summary`,
    });
    pushNotification(db, {
      recipientRole: "pro",
      projectId,
      projectTitle: project.title,
      category: "approvals",
      title: "Final delivery accepted",
      body: `${client.name} accepted final delivery for ${project.title}. The permanent record is saved.`,
      targetHref: `/projects/${projectId}/summary`,
    });
    saveDb(db);
    return project;
  },

  async requestFinalFix(projectId, note) {
    await delay(200);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const client = db.users.client;
    project.status = "revision_requested";
    project.updatedAt = new Date().toISOString();
    const firstDel = db.deliverables.find((d) => d.projectId === projectId);
    if (firstDel) {
      firstDel.status = "correction_open";
      db.feedback.unshift({
        id: makeId("fb"),
        projectId,
        deliverableId: firstDel.id,
        deliverableVersion: firstDel.versions[firstDel.versions.length - 1]?.versionNumber ?? 1,
        authorId: client.id,
        authorName: client.name,
        authorRole: "client",
        kind: "correction",
        body: `[Final Review] ${note}`,
        status: "open",
        createdAt: new Date().toISOString(),
      });
    }
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: client.id,
      actorName: client.name,
      actorRole: "client",
      eventType: "revision",
      summary: "Requested a final delivery fix before completion.",
      targetHref: `/projects/${projectId}/revisions`,
    });
    saveDb(db);
  },
};

export const mockBriefService: BriefService = {
  async saveTextSection(projectId, title, content) {
    await delay(150);
    const db = loadDb();
    const actor = db.users[db.currentUserRole];
    let existing = db.briefInputs.find(
      (i) => i.projectId === projectId && i.kind === "text_section" && i.title === title
    );
    if (existing) {
      existing.content = content;
      existing.updatedAt = new Date().toISOString();
    } else {
      existing = {
        id: makeId("inp"),
        projectId,
        kind: "text_section",
        title,
        content,
        authorId: actor.id,
        authorName: actor.name,
        authorRole: actor.role,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.briefInputs.unshift(existing);
    }
    const project = db.projects.find((p) => p.id === projectId);
    if (project) project.updatedAt = new Date().toISOString();
    saveDb(db);
    return existing;
  },

  async addReference(projectId, item) {
    await delay(160);
    const db = loadDb();
    const actor = db.users[db.currentUserRole];
    const created = {
      id: makeId("inp"),
      projectId,
      ...item,
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.briefInputs.unshift(created);
    saveDb(db);
    return created;
  },

  async removeInput(inputId) {
    await delay(120);
    const db = loadDb();
    db.briefInputs = db.briefInputs.filter((i) => i.id !== inputId);
    saveDb(db);
  },

  async createVoiceNote(projectId, payload) {
    await delay(180);
    const db = loadDb();
    const actor = db.users[db.currentUserRole];
    const note = {
      id: makeId("inp"),
      projectId,
      kind: "voice_note" as const,
      title: payload.title,
      content: "Recorded voice brief note.",
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      durationSec: payload.durationSec,
      language: payload.language,
      audioDataUrl: payload.audioDataUrl,
      transcriptStatus: "none" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.briefInputs.unshift(note);
    saveDb(db);
    return note;
  },

  async updateTranscript(inputId, segments, markReviewed) {
    await delay(160);
    const db = loadDb();
    const item = db.briefInputs.find((i) => i.id === inputId);
    if (!item) throw new Error("Voice note not found.");
    item.transcriptSegments = segments;
    item.transcriptStatus = markReviewed ? "reviewed" : "needs_review";
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return item;
  },

  async saveBriefDraft(projectId, patch) {
    await delay(200);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const draft = db.briefVersions.find(
      (v) => v.projectId === projectId && (v.state === "draft" || v.state === "pending_approval")
    );
    const bumpedLabel = draft
      ? `v0.${(parseInt(draft.versionLabel.split(".")[1] ?? "1", 10) || 1) + 1}`
      : "v0.1";

    if (draft) {
      draft.summary = patch.summary;
      draft.requirements = patch.requirements;
      draft.exclusions = patch.exclusions;
      draft.includedRevisionRounds = patch.includedRevisionRounds;
      draft.milestones = patch.milestones;
      draft.versionLabel = bumpedLabel;
      // Editing invalidates any stale pending approval signatures!
      draft.signatures = [];
      draft.state = "draft";
      project.includedRevisionRounds = patch.includedRevisionRounds;
      if (project.status === "pending_brief_approval") project.status = "briefing";
      project.updatedAt = new Date().toISOString();
      saveDb(db);
      return draft;
    }

    const created: BriefVersion = {
      id: makeId("bv"),
      projectId,
      versionLabel: "v0.1",
      state: "draft",
      summary: patch.summary,
      requirements: patch.requirements,
      exclusions: patch.exclusions,
      milestones: patch.milestones,
      includedRevisionRounds: patch.includedRevisionRounds,
      aiGenerated: false,
      signatures: [],
      createdAt: new Date().toISOString(),
    };
    db.briefVersions.push(created);
    saveDb(db);
    return created;
  },

  async sendForApproval(projectId, versionId) {
    await delay(200);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    const version = db.briefVersions.find((v) => v.id === versionId);
    if (!project || !version) throw new Error("Brief version not found.");
    version.state = "pending_approval";
    project.status = "pending_brief_approval";
    project.updatedAt = new Date().toISOString();
    const actor = db.users[db.currentUserRole];
    const otherRole: UserRole = actor.role === "pro" ? "client" : "pro";
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "approval",
      summary: `Sent brief ${version.versionLabel} for dual-party approval.`,
      targetHref: `/projects/${projectId}/brief/approve`,
    });
    pushNotification(db, {
      recipientRole: otherRole,
      projectId,
      projectTitle: project.title,
      category: "approvals",
      title: `Brief ${version.versionLabel} is ready for approval`,
      body: `${actor.name} shared brief ${version.versionLabel} for sign-off.`,
      targetHref: `/projects/${projectId}/brief/approve`,
    });
    saveDb(db);
    return version;
  },

  async approveBriefVersion(projectId, versionId, note) {
    await delay(250);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    const version = db.briefVersions.find((v) => v.id === versionId);
    if (!project || !version) throw new Error("Brief version not found.");

    const actor = db.users[db.currentUserRole];
    if (!version.signatures.some((s) => s.signerRole === actor.role)) {
      version.signatures.push({
        signerId: actor.id,
        signerName: actor.name,
        signerRole: actor.role,
        note,
        signedAt: new Date().toISOString(),
        versionRef: version.versionLabel,
      });
    }

    const hasPro = version.signatures.some((s) => s.signerRole === "pro");
    const hasClient = version.signatures.some((s) => s.signerRole === "client");
    const otherRole: UserRole = actor.role === "pro" ? "client" : "pro";

    if (hasPro && hasClient) {
      version.state = "locked";
      version.versionLabel = "v1.0";
      version.lockedAt = new Date().toISOString();
      version.contentHash = shortHash(JSON.stringify(version.requirements) + version.summary);
      project.activeBaselineVersionId = version.id;
      project.activeBaselineLabel = "v1.0";
      project.status = "in_progress";
      project.updatedAt = new Date().toISOString();

      // Seed deliverable placeholders from baseline deliverables if none exist
      if (!db.deliverables.some((d) => d.projectId === projectId)) {
        version.requirements
          .filter((r) => r.category === "deliverable")
          .forEach((r) => {
            db.deliverables.push({
              id: makeId("del"),
              projectId,
              linkedReqId: r.id,
              title: r.title,
              description: r.description,
              formatSpec: r.formatSpec ?? "As specified in baseline",
              dueDate: project.targetDueDate,
              status: "pending_upload",
              versions: [],
              createdAt: new Date().toISOString(),
            });
          });
      }

      appendAudit(db, {
        projectId,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "approval",
        summary: `Both parties approved! Immutable Baseline v1.0 is now locked (${version.contentHash}).`,
        targetHref: `/projects/${projectId}/scope`,
      });
      pushNotification(db, {
        recipientRole: otherRole,
        projectId,
        projectTitle: project.title,
        category: "approvals",
        title: "Baseline v1.0 is now locked",
        body: `Both approvals are recorded for ${project.title}. Work can move ahead with shared clarity.`,
        targetHref: `/projects/${projectId}/scope`,
      });
    } else {
      version.state = "pending_approval";
      project.status = "pending_brief_approval";
      appendAudit(db, {
        projectId,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "approval",
        summary: `${actor.name} approved brief ${version.versionLabel} (1 of 2 signatures).`,
        targetHref: `/projects/${projectId}/brief/approve`,
      });
      pushNotification(db, {
        recipientRole: otherRole,
        projectId,
        projectTitle: project.title,
        category: "approvals",
        title: "Your approval is needed",
        body: `${actor.name} approved brief ${version.versionLabel}. Add your sign-off to lock Baseline v1.0.`,
        targetHref: `/projects/${projectId}/brief/approve`,
      });
    }
    saveDb(db);
    return version;
  },

  async requestBriefChanges(projectId, versionId, question, linkedReqId) {
    await delay(200);
    const db = loadDb();
    const version = db.briefVersions.find((v) => v.id === versionId);
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    if (version) {
      version.signatures = [];
      version.state = "draft";
    }
    project.status = "clarification_needed";
    project.updatedAt = new Date().toISOString();
    const actor = db.users[db.currentUserRole];
    const thread = {
      id: makeId("clr"),
      projectId,
      linkedReqId,
      source: "human" as const,
      question,
      status: "open" as const,
      messages: [],
      createdBy: actor.name,
      createdAt: new Date().toISOString(),
    };
    db.clarifications.unshift(thread);
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "clarification",
      summary: `Returned brief for clarification: "${question.slice(0, 70)}"`,
      targetHref: `/projects/${projectId}/brief/clarifications`,
    });
    saveDb(db);
    return thread;
  },

  async addClarification(projectId, question, linkedReqId, linkedChangeRequestId) {
    await delay(160);
    const db = loadDb();
    const actor = db.users[db.currentUserRole];
    const thread = {
      id: makeId("clr"),
      projectId,
      linkedReqId,
      linkedChangeRequestId,
      source: "human" as const,
      question,
      status: "open" as const,
      messages: [],
      createdBy: actor.name,
      createdAt: new Date().toISOString(),
    };
    db.clarifications.unshift(thread);
    saveDb(db);
    return thread;
  },

  async replyClarification(threadId, body) {
    await delay(140);
    const db = loadDb();
    const thread = db.clarifications.find((c) => c.id === threadId);
    if (!thread) throw new Error("Clarification thread not found.");
    const actor = db.users[db.currentUserRole];
    thread.messages.push({
      id: makeId("msg"),
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      body,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    return thread;
  },

  async resolveClarification(threadId, summary) {
    await delay(160);
    const db = loadDb();
    const thread = db.clarifications.find((c) => c.id === threadId);
    if (!thread) throw new Error("Thread not found.");
    thread.status = "resolved";
    thread.resolutionSummary = summary;
    thread.resolvedAt = new Date().toISOString();
    saveDb(db);
    return thread;
  },

  async reopenClarification(threadId) {
    await delay(140);
    const db = loadDb();
    const thread = db.clarifications.find((c) => c.id === threadId);
    if (!thread) throw new Error("Thread not found.");
    thread.status = "open";
    saveDb(db);
    return thread;
  },
};

export const mockDeliverableService: DeliverableService = {
  async addDeliverable(projectId, payload) {
    await delay(220);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const actor = db.users[db.currentUserRole];
    const del: Deliverable = {
      id: makeId("del"),
      projectId,
      linkedReqId: payload.linkedReqId,
      title: payload.title,
      description: payload.description,
      formatSpec: payload.formatSpec,
      dueDate: payload.dueDate,
      status: "in_review",
      versions: [
        {
          id: makeId("dv"),
          versionNumber: 1,
          fileName: payload.fileName,
          fileType: payload.fileType,
          fileSizeBytes: payload.fileSizeBytes,
          externalUrl: payload.externalUrl,
          previewDataUrl: payload.previewDataUrl,
          note: payload.note,
          uploadedBy: actor.name,
          uploadedAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };
    db.deliverables.unshift(del);
    if (project.status === "in_progress") project.status = "in_review";
    project.updatedAt = new Date().toISOString();
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "deliverable",
      summary: `Uploaded deliverable "${del.title}" (v1) for review.`,
      targetHref: `/projects/${projectId}/deliverables/${del.id}`,
    });
    pushNotification(db, {
      recipientRole: "client",
      projectId,
      projectTitle: project.title,
      category: "deliverables",
      title: "New deliverable ready to review",
      body: `${del.title} (v1) was uploaded for ${project.title}.`,
      targetHref: `/projects/${projectId}/deliverables/${del.id}`,
    });
    saveDb(db);
    return del;
  },

  async uploadNewVersion(deliverableId, payload) {
    await delay(200);
    const db = loadDb();
    const del = db.deliverables.find((d) => d.id === deliverableId);
    if (!del) throw new Error("Deliverable not found.");
    const nextNum = (del.versions[del.versions.length - 1]?.versionNumber ?? 0) + 1;
    const actor = db.users[db.currentUserRole];
    del.versions.push({
      id: makeId("dv"),
      versionNumber: nextNum,
      fileName: payload.fileName,
      fileType: payload.fileType,
      fileSizeBytes: payload.fileSizeBytes,
      externalUrl: payload.externalUrl,
      previewDataUrl: payload.previewDataUrl,
      note: payload.note,
      uploadedBy: actor.name,
      uploadedAt: new Date().toISOString(),
    });
    del.status = "in_review";
    const project = db.projects.find((p) => p.id === del.projectId);
    if (project) {
      project.status = "in_review";
      project.updatedAt = new Date().toISOString();
      appendAudit(db, {
        projectId: project.id,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "deliverable",
        summary: `Uploaded v${nextNum} of "${del.title}".`,
        targetHref: `/projects/${project.id}/deliverables/${del.id}`,
      });
    }
    saveDb(db);
    return del;
  },

  async approveDeliverable(deliverableId) {
    await delay(180);
    const db = loadDb();
    const del = db.deliverables.find((d) => d.id === deliverableId);
    if (!del) throw new Error("Deliverable not found.");
    del.status = "approved";
    const project = db.projects.find((p) => p.id === del.projectId);
    if (project) {
      project.updatedAt = new Date().toISOString();
      const actor = db.users[db.currentUserRole];
      appendAudit(db, {
        projectId: project.id,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "approval",
        summary: `Approved deliverable "${del.title}".`,
        targetHref: `/projects/${project.id}/deliverables/${del.id}`,
      });
    }
    saveDb(db);
    return del;
  },

  async submitFeedback(deliverableId, payload) {
    await delay(200);
    const db = loadDb();
    const del = db.deliverables.find((d) => d.id === deliverableId);
    if (!del) throw new Error("Deliverable not found.");
    const actor = db.users[db.currentUserRole];

    const existingRounds = db.feedback.filter(
      (f) => f.projectId === del.projectId && f.kind === "included_revision" && f.roundNumber
    );
    const maxRound = existingRounds.reduce((m, f) => Math.max(m, f.roundNumber ?? 0), 0);

    const item: FeedbackItem = {
      id: makeId("fb"),
      projectId: del.projectId,
      deliverableId,
      deliverableVersion: del.versions[del.versions.length - 1]?.versionNumber ?? 1,
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      kind: payload.kind,
      roundNumber: payload.kind === "included_revision" ? maxRound + 1 : undefined,
      body: payload.body,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    db.feedback.unshift(item);
    del.status = payload.kind === "correction" ? "correction_open" : "revision_open";

    const project = db.projects.find((p) => p.id === del.projectId);
    if (project) {
      project.status = "revision_requested";
      project.updatedAt = new Date().toISOString();
      appendAudit(db, {
        projectId: project.id,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "revision",
        summary:
          payload.kind === "correction"
            ? `Logged a correction on "${del.title}" (no revision round used).`
            : `Requested included revision round ${item.roundNumber} on "${del.title}".`,
        targetHref: `/projects/${project.id}/revisions`,
      });
      pushNotification(db, {
        recipientRole: "pro",
        projectId: project.id,
        projectTitle: project.title,
        category: "revisions",
        title: payload.kind === "correction" ? "Correction logged" : "Revision requested",
        body: `${actor.name} left feedback on "${del.title}".`,
        targetHref: `/projects/${project.id}/revisions`,
      });
    }
    saveDb(db);
    return item;
  },

  async updateFeedbackStatus(feedbackId, status, proReply) {
    await delay(140);
    const db = loadDb();
    const item = db.feedback.find((f) => f.id === feedbackId);
    if (!item) throw new Error("Feedback item not found.");
    item.status = status;
    if (proReply) item.proReply = proReply;
    saveDb(db);
    return item;
  },
};

export const mockChangeRequestService: ChangeRequestService = {
  async createChangeRequest(projectId, payload) {
    await delay(240);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const baseline =
      db.briefVersions.find((v) => v.id === project.activeBaselineVersionId) ??
      db.briefVersions.find((v) => v.projectId === projectId && v.state === "locked");
    if (!baseline) throw new Error("Lock a baseline brief before submitting change requests.");

    const actor = db.users[db.currentUserRole];
    const count = db.changeRequests.filter((c) => c.projectId === projectId).length + 1;

    const req: ChangeRequest = {
      id: makeId("cr"),
      code: `CR-${String(count).padStart(2, "0")}`,
      projectId,
      pinnedBaselineVersionId: baseline.id,
      pinnedBaselineLabel: baseline.versionLabel,
      submittedById: actor.id,
      submittedByName: actor.name,
      submittedByRole: actor.role,
      loggedOnBehalf: payload.loggedOnBehalf,
      title: payload.title,
      description: payload.description,
      contextNote: payload.contextNote,
      affectedReqIds: payload.affectedReqIds,
      requestedDueDate: payload.requestedDueDate,
      attachmentNames: payload.attachmentNames,
      status: "ai_analyzing",
      decisions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.changeRequests.unshift(req);
    saveDb(db);

    // Run clearly labelled mock comparison
    const assessment = await mockAiService.compareScopeMock(req, baseline);
    const freshDb = loadDb();
    const stored = freshDb.changeRequests.find((c) => c.id === req.id);
    if (stored) {
      stored.aiAssessment = assessment;
      stored.status = "pro_review";
      stored.updatedAt = new Date().toISOString();
      appendAudit(freshDb, {
        projectId,
        projectTitle: project.title,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        eventType: "change_request",
        summary: `Submitted ${stored.code}: ${stored.title}. Simulated comparison ready for review.`,
        targetHref: `/projects/${projectId}/requests/${stored.id}`,
      });
      pushNotification(freshDb, {
        recipientRole: "pro",
        projectId,
        projectTitle: project.title,
        category: "revisions",
        title: `New request ${stored.code} ready to review`,
        body: `${actor.name} submitted "${stored.title}" against Baseline ${baseline.versionLabel}.`,
        targetHref: `/projects/${projectId}/requests/${stored.id}`,
      });
      saveDb(freshDb);
      return stored;
    }
    return req;
  },

  async submitProReview(requestId, payload) {
    await delay(200);
    const db = loadDb();
    const req = db.changeRequests.find((c) => c.id === requestId);
    if (!req) throw new Error("Change request not found.");
    if (req.aiAssessment) {
      req.aiAssessment.proReviewed = true;
      req.aiAssessment.proClassification = payload.classification;
      req.aiAssessment.proOverrideReason = payload.overrideReason;
      req.aiAssessment.proNotes = payload.proNotes;
      req.aiAssessment.proReviewedAt = new Date().toISOString();
    }
    req.status = payload.classification === "unclear" ? "needs_clarification" : "awaiting_decisions";
    req.updatedAt = new Date().toISOString();
    const project = db.projects.find((p) => p.id === req.projectId);
    if (project) {
      pushNotification(db, {
        recipientRole: "client",
        projectId: project.id,
        projectTitle: project.title,
        category: "approvals",
        title: `${req.code} reviewed — decision ready`,
        body: `${db.users.pro.name} reviewed "${req.title}". Review and record your decision together.`,
        targetHref: `/projects/${project.id}/requests/${req.id}`,
      });
    }
    saveDb(db);
    return req;
  },

  async recordDecision(requestId, payload) {
    await delay(220);
    const db = loadDb();
    const req = db.changeRequests.find((c) => c.id === requestId);
    if (!req) throw new Error("Change request not found.");
    const actor = db.users[db.currentUserRole];
    req.decisions = req.decisions.filter((d) => d.signerRole !== actor.role);
    req.decisions.push({
      signerId: actor.id,
      signerName: actor.name,
      signerRole: actor.role,
      decision: payload.decision,
      note: payload.note,
      signedAt: new Date().toISOString(),
      versionRef: req.pinnedBaselineLabel,
    });

    const proDec = req.decisions.find((d) => d.signerRole === "pro")?.decision;
    const cliDec = req.decisions.find((d) => d.signerRole === "client")?.decision;
    const project = db.projects.find((p) => p.id === req.projectId);

    if (proDec && cliDec) {
      if (proDec !== cliDec) {
        req.status = "needs_alignment";
      } else if (proDec === "approve_included") {
        req.status = "approved_included";
      } else if (proDec === "decline") {
        req.status = "declined";
      } else if (proDec === "defer_clarification") {
        req.status = "needs_clarification";
      } else {
        // approve_amendment or approve_modified
        const baseParts = req.pinnedBaselineLabel.replace("v", "").split(".");
        const nextLabel = `v${baseParts[0] ?? "1"}.${(parseInt(baseParts[1] ?? "0", 10) || 0) + 1}`;
        req.status = "amendment_pending";
        req.amendmentDraft = {
          newVersionLabel: nextLabel,
          proposedSummary: `Amendment from ${req.code}: ${req.title}`,
          addedRequirements: [
            {
              id: `REQ-${req.code}`,
              category: "deliverable",
              title: req.title,
              description: req.description,
              sourceLabel: `${req.code} Approved Amendment`,
            },
          ],
          updatedDueDate: req.requestedDueDate,
          signatures: [],
        };
      }
      if (project) {
        appendAudit(db, {
          projectId: project.id,
          projectTitle: project.title,
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          eventType: "change_request",
          summary: `${req.code} reached status: ${req.status.replace(/_/g, " ")}.`,
          targetHref: `/projects/${project.id}/requests/${req.id}`,
        });
      }
    } else {
      req.status = "awaiting_decisions";
    }

    req.updatedAt = new Date().toISOString();
    saveDb(db);
    return req;
  },

  async lockAmendment(requestId) {
    await delay(260);
    const db = loadDb();
    const req = db.changeRequests.find((c) => c.id === requestId);
    if (!req || !req.amendmentDraft) throw new Error("No amendment ready to lock.");
    const project = db.projects.find((p) => p.id === req.projectId);
    const oldBaseline = db.briefVersions.find((v) => v.id === req.pinnedBaselineVersionId);
    if (!project || !oldBaseline) throw new Error("Baseline not found.");

    const actor = db.users[db.currentUserRole];
    if (!req.amendmentDraft.signatures.some((s) => s.signerRole === actor.role)) {
      req.amendmentDraft.signatures.push({
        signerId: actor.id,
        signerName: actor.name,
        signerRole: actor.role,
        signedAt: new Date().toISOString(),
        versionRef: req.amendmentDraft.newVersionLabel,
      });
    }

    const bothSigned =
      req.amendmentDraft.signatures.some((s) => s.signerRole === "pro") &&
      req.amendmentDraft.signatures.some((s) => s.signerRole === "client");

    if (!bothSigned) {
      saveDb(db);
      return { request: req, newVersion: oldBaseline };
    }

    oldBaseline.state = "superseded";
    const newVersion: BriefVersion = {
      id: makeId("bv"),
      projectId: project.id,
      versionLabel: req.amendmentDraft.newVersionLabel,
      state: "locked",
      summary: `${oldBaseline.summary} Amended via ${req.code}: ${req.title}.`,
      requirements: [...oldBaseline.requirements, ...req.amendmentDraft.addedRequirements],
      exclusions: [...oldBaseline.exclusions],
      milestones: req.amendmentDraft.updatedDueDate
        ? [...oldBaseline.milestones, { label: `Amended Target (${req.code})`, dueDate: req.amendmentDraft.updatedDueDate }]
        : [...oldBaseline.milestones],
      includedRevisionRounds: oldBaseline.includedRevisionRounds,
      aiGenerated: false,
      parentVersionId: oldBaseline.id,
      linkedChangeRequestId: req.id,
      contentHash: shortHash(req.amendmentDraft.newVersionLabel + req.title),
      signatures: [...req.amendmentDraft.signatures],
      createdAt: new Date().toISOString(),
      lockedAt: new Date().toISOString(),
    };

    db.briefVersions.push(newVersion);
    project.activeBaselineVersionId = newVersion.id;
    project.activeBaselineLabel = newVersion.versionLabel;
    if (req.amendmentDraft.updatedDueDate) project.targetDueDate = req.amendmentDraft.updatedDueDate;
    project.updatedAt = new Date().toISOString();
    req.status = "amendment_locked";
    req.updatedAt = new Date().toISOString();

    db.deliverables.push({
      id: makeId("del"),
      projectId: project.id,
      linkedReqId: `REQ-${req.code}`,
      title: req.title,
      description: req.description,
      formatSpec: "Per approved amendment",
      dueDate: req.amendmentDraft.updatedDueDate ?? project.targetDueDate,
      status: "pending_upload",
      versions: [],
      createdAt: new Date().toISOString(),
    });

    appendAudit(db, {
      projectId: project.id,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "approval",
      summary: `Locked amended Baseline ${newVersion.versionLabel} from ${req.code}.`,
      targetHref: `/projects/${project.id}/scope`,
    });

    saveDb(db);
    return { request: req, newVersion };
  },

  async rerunComparison(requestId) {
    await delay(200);
    const db = loadDb();
    const req = db.changeRequests.find((c) => c.id === requestId);
    if (!req) throw new Error("Request not found.");
    const baseline = db.briefVersions.find((v) => v.id === req.pinnedBaselineVersionId);
    if (!baseline) throw new Error("Baseline not found.");
    const assessment = await mockAiService.compareScopeMock(req, baseline);
    req.aiAssessment = assessment;
    req.status = "pro_review";
    req.updatedAt = new Date().toISOString();
    saveDb(db);
    return req;
  },
};

export const mockNotificationService: NotificationService = {
  async list(role) {
    await delay(80);
    return loadDb()
      .notifications.filter((n) => n.recipientRole === role)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async markRead(id) {
    const db = loadDb();
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read = true;
    saveDb(db);
  },
  async markAllRead(role) {
    const db = loadDb();
    db.notifications.forEach((n) => {
      if (n.recipientRole === role) n.read = true;
    });
    saveDb(db);
  },
};
