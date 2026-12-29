import type {
  BriefRequirement,
  BriefVersion,
  ChangeRequest,
  RequestClassification,
  TranscriptSegment,
} from "@/types/domain";
import type { AIService } from "@/services/types";
import { delay, loadDb, saveDb, appendAudit } from "@/services/mock-store";
import { makeId } from "@/lib/utils";

/**
 * Simulated Sarvam Dictate & Sarvam 105B adapter.
 * Every response explicitly carries `isMock: true` and a simulated label so the UI
 * never presents mock output as a live server-side AI inference.
 */
export const mockAiService: AIService = {
  async transcribeVoiceMock(inputId: string, language: string) {
    await delay(900);
    const db = loadDb();
    const note = db.briefInputs.find((i) => i.id === inputId);
    const segments: TranscriptSegment[] = [
      {
        id: makeId("seg"),
        startSec: 0,
        text: `Hi — sharing a quick ${language.toUpperCase()} walkthrough for the project. We want the creative direction to feel warm, clear, and unmistakably handcrafted.`,
        confidence: "high",
      },
      {
        id: makeId("seg"),
        startSec: 18,
        text: "Key deliverables should cover both web-ready assets and clean print exports where needed, with two friendly review rounds baked in.",
        confidence: "high",
      },
      {
        id: makeId("seg"),
        startSec: 42,
        text: "Let's double-check the exact final aspect ratios and launch date during our brief review before we lock everything in.",
        confidence: "verify",
      },
    ];
    if (note) {
      note.transcriptStatus = "needs_review";
      note.transcriptSegments = segments;
      note.updatedAt = new Date().toISOString();
      saveDb(db);
    }
    return {
      segments,
      modelLabel: "Sarvam Dictate (Simulated Preview)",
      isMock: true,
    };
  },

  async structureBriefMock(projectId: string): Promise<BriefVersion> {
    await delay(1000);
    const db = loadDb();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");

    const inputs = db.briefInputs.filter((i) => i.projectId === projectId);
    const existing = db.briefVersions.filter((v) => v.projectId === projectId && v.state !== "locked");
    const nextMinor = existing.length + 1;
    const versionLabel = `v0.${nextMinor}`;

    const requirements: BriefRequirement[] = [
      {
        id: "REQ-01",
        category: "objective",
        title: "Core Project Goal",
        description: project.description,
        sourceLabel: inputs[0]?.title ?? "Project Summary",
      },
      {
        id: "REQ-02",
        category: "deliverable",
        title: `${project.type} Primary Deliverable`,
        description:
          "Primary agreed creative asset set aligned with the tone, references, and goals captured in the brief builder.",
        quantity: "1 primary set",
        formatSpec: "Source + final web/print exports (confirm exact formats)",
        acceptanceCriteria: "Matches approved visual direction and reference links.",
        sourceLabel: inputs.find((i) => i.kind === "text_section")?.title ?? "Typed Brief Notes",
      },
      {
        id: "REQ-03",
        category: "constraint",
        title: "Revision Allowance & Defects",
        description: `Includes ${project.includedRevisionRounds} structured revision rounds. Corrections against agreed brief specs do not count toward this cap.`,
        sourceLabel: "Project Working Terms",
      },
    ];

    inputs
      .filter((i) => i.kind === "voice_note" && i.transcriptSegments?.length)
      .forEach((v, idx) => {
        const snippet = v.transcriptSegments?.[0]?.text ?? v.content;
        requirements.push({
          id: `REQ-0${4 + idx}`,
          category: "style",
          title: `Direction from ${v.title}`,
          description: "Captured from reviewed voice note walkthrough — verify quantities and exact specs before approval.",
          sourceLabel: v.title,
          sourceExcerpt: snippet,
        });
      });

    // Clear existing pending signatures if content regenerated
    db.briefVersions.forEach((v) => {
      if (v.projectId === projectId && (v.state === "draft" || v.state === "pending_approval")) {
        v.state = "superseded";
      }
    });

    const draft: BriefVersion = {
      id: makeId("bv"),
      projectId,
      versionLabel,
      state: "draft",
      summary: `Simulated structured brief for "${project.title}", compiled from ${inputs.length} input(s). Please review, refine, and clarify any flagged details together.`,
      requirements,
      exclusions: [
        "Net-new deliverables not explicitly listed above",
        "Third-party paid fonts, stock licenses, or printing vendor costs unless agreed",
      ],
      milestones: [{ label: "Final Delivery Target", dueDate: project.targetDueDate }],
      includedRevisionRounds: project.includedRevisionRounds,
      aiGenerated: true,
      aiNote: "Generated with simulated Sarvam 105B preview. Fully editable — nothing locks until both parties approve.",
      signatures: [],
      createdAt: new Date().toISOString(),
    };

    db.briefVersions.push(draft);
    if (project.status === "draft") project.status = "briefing";
    project.updatedAt = new Date().toISOString();

    const actor = db.users[db.currentUserRole];
    appendAudit(db, {
      projectId,
      projectTitle: project.title,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      eventType: "brief",
      summary: `Generated simulated structured brief draft ${versionLabel} for review.`,
      targetHref: `/projects/${projectId}/brief/review`,
    });
    saveDb(db);
    return draft;
  },

  async compareScopeMock(request: ChangeRequest, baseline: BriefVersion) {
    await delay(850);
    const text = `${request.title} ${request.description}`.toLowerCase();

    let classification: RequestClassification = "unclear";
    let confidence: "clear_match" | "needs_verification" | "insufficient_context" = "needs_verification";
    let summary =
      "A couple of details feel slightly open-ended, so a quick clarification will help you both decide fairly.";
    let whyBullets = [
      "The request references visual direction or assets without enough specificity to confirm whether it sits inside existing deliverables.",
    ];
    let deltaBullets = ["Specific quantity, export format, or affected deliverable not fully stated."];
    let missingInfo = ["Clarify which exact deliverable this applies to and the desired final format or count."];

    if (/(typo|misspell|broken|wrong size|bleed|missing export|error|bug|defect)/.test(text)) {
      classification = "correction";
      confidence = "clear_match";
      summary = "This sounds like a correction against the approved brief — fixing it should not consume a revision round.";
      whyBullets = [
        "Language points to a defect, typo, or spec mismatch compared to agreed requirements.",
        `Compared directly against Baseline ${baseline.versionLabel}.`,
      ];
      deltaBullets = ["No new deliverable or schedule shift requested."];
      missingInfo = [];
    } else if (/(earlier|faster|sooner|move up|deadline|rush|extend|delay|timeline|date)/.test(text) || request.requestedDueDate) {
      classification = "timeline_change";
      confidence = "needs_verification";
      summary = "This request asks to adjust the agreed timeline or delivery milestone.";
      whyBullets = [
        `Baseline ${baseline.versionLabel} sets specific milestone dates.`,
        "Changing turnaround windows can impact review cadence and workload.",
      ];
      deltaBullets = [
        request.requestedDueDate
          ? `Requested date: ${request.requestedDueDate}.`
          : "Requested turnaround change requires confirmation.",
      ];
      missingInfo = ["Confirm whether partial milestones shift along with final delivery."];
    } else if (/(format|mp4|vertical|9:16|figma|canva|svg|eps|psd|source file|animated|gif|resize)/.test(text)) {
      classification = "format_change";
      confidence = "needs_verification";
      summary = "This asks for a different file format, aspect ratio, or editable source deliverable than the locked specs.";
      whyBullets = [
        "Mentions format/export requirements that should be cross-checked against locked format specs.",
      ];
      deltaBullets = ["New export format or editable master format requested."];
      missingInfo = ["Confirm exact pixel dimensions, aspect ratios, or software version needed."];
    } else if (/(also add|new|additional|extra|carousel|reels?|templates?|banner|page|video|set of|\b\d+\s+(more|new|extra|social|instagram))/.test(text)) {
      classification = "additional_deliverable";
      confidence = "clear_match";
      summary = `This looks like a potentially additional deliverable beyond what was locked in Baseline ${baseline.versionLabel}.`;
      whyBullets = [
        "Request describes new asset(s) not listed among approved deliverables.",
        "Also check the Exclusions section of the locked baseline before deciding.",
      ];
      deltaBullets = ["Adds net-new deliverable item(s) outside the original approved scope."];
      missingInfo = [
        "Confirm final quantity and delivery format.",
        "Confirm whether existing brand assets/copy will be supplied.",
      ];
    } else if (/(tweak|warmer|slightly|color|spacing|font size|adjust|refine|polish|minor|tone)/.test(text)) {
      classification = "included_revision";
      confidence = "clear_match";
      summary = `This sounds like a normal refinement within the agreed deliverable scope (counts toward the ${baseline.includedRevisionRounds} included rounds).`;
      whyBullets = [
        "Describes a styling or refinement adjustment to an existing approved deliverable.",
      ];
      deltaBullets = ["No new deliverables, formats, or deadline changes detected."];
      missingInfo = [];
    }

    const citedIds =
      request.affectedReqIds.length > 0
        ? request.affectedReqIds
        : baseline.requirements.slice(0, 2).map((r) => r.id);

    return {
      id: makeId("ai"),
      modelLabel: "Sarvam 105B (Simulated Preview)",
      isMock: true as const,
      classification,
      confidence,
      summary,
      whyBullets,
      overlapBullets: [
        `Anchored to Baseline ${baseline.versionLabel} (${citedIds.join(", ") || "project objective"}).`,
        "Aligned with existing brand context and visual language.",
      ],
      deltaBullets,
      missingInfo,
      citedReqIds: citedIds,
      generatedAt: new Date().toISOString(),
      proReviewed: false,
    };
  },
};
