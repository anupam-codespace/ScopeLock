"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { briefService, projectService } from "@/services";
import type { BriefRequirement } from "@/types/domain";
import type { RequirementCheckResult, StructuredBriefDraft } from "@/lib/sarvam/schemas";
import { makeId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import { BaselineStamp, StatusPill } from "@/components/shared/badges";
import { EmptyState, NextStepBanner } from "@/components/shared/common";

export default function BriefReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const activeDraft =
    ws?.briefVersions.find((v) => v.state === "draft" || v.state === "pending_approval") ??
    ws?.briefVersions.find((v) => v.state === "locked");

  const [summary, setSummary] = React.useState("");
  const [requirements, setRequirements] = React.useState<BriefRequirement[]>([]);
  const [exclusionsText, setExclusionsText] = React.useState("");
  const [rounds, setRounds] = React.useState(2);
  const [aiMissing, setAiMissing] = React.useState<string[]>([]);
  const [checkResult, setCheckResult] = React.useState<RequirementCheckResult | null>(null);
  const [aiBusy, setAiBusy] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (activeDraft) {
      setSummary(activeDraft.summary);
      setRequirements(activeDraft.requirements);
      setExclusionsText(activeDraft.exclusions.join("\n"));
      setRounds(activeDraft.includedRevisionRounds);
    }
  }, [activeDraft?.id]);

  const generateWithSarvam = async () => {
    if (!ws) return;
    setAiBusy("Structuring brief with Sarvam 105B...");
    try {
      const rawNotes = ws.briefInputs
        .filter((i) => i.kind === "text_section")
        .map((i) => `${i.title}: ${i.content.replace(/<[^>]+>/g, " ").trim()}`);
      const reviewedTranscripts = ws.briefInputs
        .filter((i) => i.kind === "voice_note" && i.transcriptSegments?.length)
        .map((i) => ({
          title: i.title,
          text: (i.transcriptSegments ?? []).map((s) => s.text).join(" "),
        }));
      const references = ws.briefInputs
        .filter((i) => i.kind === "reference_file" || i.kind === "reference_link")
        .map((i) => `${i.title}${i.url ? ` (${i.url})` : ""}`);

      const res = await fetch("/api/ai/brief/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: id,
          projectTitle: ws.project.title,
          projectType: ws.project.type,
          projectDescription: ws.project.description,
          targetDueDate: ws.project.targetDueDate || undefined,
          includedRevisionRounds: ws.project.includedRevisionRounds,
          rawNotes,
          reviewedTranscripts,
          references,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate brief.");
      const draft = json.draft as StructuredBriefDraft;
      setSummary(draft.summary);
      setRequirements(
        draft.deliverables.map((d) => ({
          id: d.id,
          category: "deliverable",
          title: d.title,
          description: d.description,
          quantity: d.quantity ?? undefined,
          formatSpec: d.file_formats ?? d.dimensions_or_specs ?? undefined,
          acceptanceCriteria: d.acceptance_criteria ?? undefined,
          sourceLabel: d.source_reference
            ? `${d.source_reference} (${d.origin.replace(/_/g, " ")})`
            : d.origin.replace(/_/g, " "),
        }))
      );
      setExclusionsText(draft.exclusions.join("\n"));
      setAiMissing([
        ...draft.missing_information,
        ...draft.ambiguities.map((a) => `Ambiguity: ${a}`),
        ...draft.contradictions.map((c) => `Contradiction: ${c}`),
      ]);
      toast.success("Sarvam 105B draft loaded — review and edit freely before saving.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sarvam 105B generation failed.");
    } finally {
      setAiBusy(null);
    }
  };

  const runChecker = async () => {
    if (!ws) return;
    setAiBusy("Checking requirements with Sarvam 105B...");
    try {
      const res = await fetch("/api/ai/brief/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: id,
          projectTitle: ws.project.title,
          summary,
          requirements: requirements.map((r) => ({
            id: r.id,
            category: r.category,
            title: r.title,
            description: r.description,
            quantity: r.quantity,
            formatSpec: r.formatSpec,
          })),
          exclusions: exclusionsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          targetDueDate: ws.project.targetDueDate || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Requirement check failed.");
      setCheckResult(json.check as RequirementCheckResult);
      toast.success("Requirement check complete.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not check requirements.");
    } finally {
      setAiBusy(null);
    }
  };

  const saveMut = useMutation({
    mutationFn: () =>
      briefService.saveBriefDraft(id, {
        summary,
        requirements,
        exclusions: exclusionsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        includedRevisionRounds: rounds,
        milestones: activeDraft?.milestones ?? [
          { label: "Final Delivery", dueDate: ws?.project.targetDueDate ?? "" },
        ],
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Draft updated. Pending signatures cleared so both sides sign the latest version.");
    },
  });

  const sendMut = useMutation({
    mutationFn: async () => {
      const saved = await briefService.saveBriefDraft(id, {
        summary,
        requirements,
        exclusions: exclusionsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        includedRevisionRounds: rounds,
        milestones: activeDraft?.milestones ?? [
          { label: "Final Delivery", dueDate: ws?.project.targetDueDate ?? "" },
        ],
      });
      return briefService.sendForApproval(id, saved.id);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Sent for dual-party approval.");
      router.push(`/projects/${id}/brief/approve`);
    },
  });

  const addClarificationMut = useMutation({
    mutationFn: ({ q, reqId }: { q: string; reqId?: string }) =>
      briefService.addClarification(id, q, reqId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Added to Clarifications.");
    },
  });

  if (!ws) return null;
  const isLocked = Boolean(ws.project.activeBaselineVersionId);

  if (!activeDraft && requirements.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles className="h-5 w-5" />}
        title="No structured brief draft yet"
        description="Generate a draft using Sarvam 105B from your Brief Builder inputs, or add requirements manually."
        action={
          <div className="flex flex-wrap gap-2 justify-center">
            <Button onClick={() => void generateWithSarvam()} disabled={Boolean(aiBusy)}>
              <Sparkles className="h-4 w-4" />
              {aiBusy ?? "Generate with Sarvam 105B"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSummary(ws.project.description);
                setRequirements([
                  {
                    id: "REQ-01",
                    category: "deliverable",
                    title: `${ws.project.type} Deliverable`,
                    description: "",
                  },
                ]);
              }}
            >
              Start Manually
            </Button>
          </div>
        }
      />
    );
  }

  const addReq = () => {
    const nextNum = requirements.length + 1;
    setRequirements((prev) => [
      ...prev,
      {
        id: `REQ-${String(nextNum).padStart(2, "0")}-${makeId("x").slice(-2).toUpperCase()}`,
        category: "deliverable",
        title: "New requirement",
        description: "",
        formatSpec: "",
      },
    ]);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {isLocked && (
        <NextStepBanner
          tone="success"
          title={`Baseline ${ws.project.activeBaselineLabel} is locked and read-only`}
          description="Approved baselines cannot be edited directly. Use a Change Request to propose additions."
          ctaLabel="View Scope"
          ctaHref={`/projects/${id}/scope`}
        />
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {activeDraft && (
              <BaselineStamp
                label={activeDraft.versionLabel}
                state={activeDraft.state}
                hash={activeDraft.contentHash}
              />
            )}
            <StatusPill tone="info">Sarvam 105B · Advisory Draft</StatusPill>
          </div>
          <h2 className="font-serif text-2xl font-medium text-navy">Structured Brief Review</h2>
          <p className="text-sm text-ink-secondary">
            Edit any field freely. Nothing locks until both sides approve the exact same version.
          </p>
        </div>

        {!isLocked && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={Boolean(aiBusy)}
              onClick={() => void generateWithSarvam()}
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-solid" />
              Generate Draft (105B)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={Boolean(aiBusy) || requirements.length === 0}
              onClick={() => void runChecker()}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-violet-solid" />
              Check Requirements
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/projects/${id}/brief/clarifications`}>
                <MessageSquareText className="h-4 w-4" />
                Clarifications ({ws.clarifications.filter((c) => c.status === "open").length})
              </Link>
            </Button>
          </div>
        )}
      </div>

      {aiBusy && (
        <div className="rounded-xl bg-violet-tint border border-[#dcd2fb] px-4 py-3 text-sm text-violet-hover font-medium">
          {aiBusy}
        </div>
      )}

      {aiMissing.length > 0 && (
        <div className="rounded-2xl bg-warning-bg border border-[#f6dfb5] p-4 space-y-1.5 text-xs sm:text-sm text-warning-ink">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4" />
            Missing details &amp; items worth confirming (not invented by AI):
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {aiMissing.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Requirement Checker Findings */}
      {checkResult && (
        <Card className="border-[#dcd2fb] bg-violet-tint">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-solid" />
              Sarvam 105B Requirement Check ({checkResult.findings.length} findings)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-ink-secondary">{checkResult.overall_note}</p>
            {checkResult.findings.map((f, i) => (
              <div key={i} className="rounded-xl border border-border bg-surface p-3.5 space-y-2 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusPill tone="warning" className="text-[11px]">
                      {f.finding_type.replace(/_/g, " ")}
                    </StatusPill>
                    {f.requirement_reference && (
                      <span className="font-mono text-xs font-semibold text-violet-solid">
                        {f.requirement_reference}
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      addClarificationMut.mutate({
                        q: f.suggested_question,
                        reqId: f.requirement_reference ?? undefined,
                      })
                    }
                  >
                    Add to Clarifications
                  </Button>
                </div>
                <p className="text-ink">{f.explanation}</p>
                <p className="text-ink-secondary italic">Suggested question: &ldquo;{f.suggested_question}&rdquo;</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Project Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={summary}
            readOnly={isLocked}
            onChange={(e) => setSummary(e.target.value)}
            className="min-h-[88px]"
          />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">
            Requirements &amp; Deliverables ({requirements.length})
          </h3>
          {!isLocked && (
            <Button variant="secondary" size="sm" onClick={addReq}>
              <Plus className="h-3.5 w-3.5" /> Add Requirement
            </Button>
          )}
        </div>

        {requirements.map((req, idx) => (
          <div
            key={req.id}
            className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded-md">
                  {req.id}
                </span>
                {req.sourceLabel && (
                  <span className="text-[11px] text-ink-muted">Source: {req.sourceLabel}</span>
                )}
              </div>
              {!isLocked && (
                <button
                  type="button"
                  aria-label={`Delete ${req.id}`}
                  onClick={() => setRequirements((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-ink-muted hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label>Title</Label>
                <Input
                  value={req.title}
                  readOnly={isLocked}
                  className="mt-1 h-10"
                  onChange={(e) => {
                    const v = e.target.value;
                    setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, title: v } : r)));
                  }}
                />
              </div>
              <div>
                <Label>Category</Label>
                <NativeSelect
                  value={req.category}
                  disabled={isLocked}
                  className="mt-1 h-10"
                  onChange={(e) => {
                    const v = e.target.value as BriefRequirement["category"];
                    setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, category: v } : r)));
                  }}
                >
                  <option value="deliverable">Deliverable</option>
                  <option value="objective">Objective</option>
                  <option value="style">Style / Direction</option>
                  <option value="constraint">Constraint / Rule</option>
                  <option value="timeline">Timeline</option>
                </NativeSelect>
              </div>
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={req.description}
                readOnly={isLocked}
                className="mt-1 min-h-[72px]"
                onChange={(e) => {
                  const v = e.target.value;
                  setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, description: v } : r)));
                }}
              />
            </div>

            {req.category === "deliverable" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Quantity</Label>
                  <Input
                    value={req.quantity ?? ""}
                    readOnly={isLocked}
                    placeholder="Not specified yet"
                    className="mt-1 h-10"
                    onChange={(e) => {
                      const v = e.target.value;
                      setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, quantity: v } : r)));
                    }}
                  />
                </div>
                <div>
                  <Label>Format / Export Spec</Label>
                  <Input
                    value={req.formatSpec ?? ""}
                    readOnly={isLocked}
                    placeholder="Not specified yet"
                    className="mt-1 h-10"
                    onChange={(e) => {
                      const v = e.target.value;
                      setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, formatSpec: v } : r)));
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Explicit Exclusions &amp; Revision Rounds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="rev-rounds">Included revision rounds</Label>
            <Input
              id="rev-rounds"
              type="number"
              min={0}
              max={10}
              readOnly={isLocked}
              value={rounds}
              onChange={(e) => setRounds(Number(e.target.value))}
              className="mt-1 max-w-[120px]"
            />
          </div>
          <div>
            <Label htmlFor="exclusions">Out of scope (one per line)</Label>
            <Textarea
              id="exclusions"
              readOnly={isLocked}
              value={exclusionsText}
              onChange={(e) => setExclusionsText(e.target.value)}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {!isLocked && (
        <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3 pt-2">
          <Button variant="secondary" onClick={() => saveMut.mutate()} disabled={saveMut.isPending}>
            {saveMut.isPending ? "Saving..." : "Save Draft Changes"}
          </Button>
          <Button onClick={() => sendMut.mutate()} disabled={sendMut.isPending || requirements.length === 0}>
            {sendMut.isPending ? "Sending..." : "Send for Dual Approval"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
