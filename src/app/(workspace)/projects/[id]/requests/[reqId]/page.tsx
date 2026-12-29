"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  RefreshCw,
  Scale,
  Sparkles,
} from "lucide-react";
import type { ScopeComparisonResult } from "@/lib/sarvam/schemas";
import { toast } from "sonner";
import { changeRequestService, IS_MOCK_MODE, projectService } from "@/services";
import { CLASSIFICATION_META, DECISION_LABELS } from "@/lib/constants";
import type { DecisionChoice, RequestClassification } from "@/types/domain";
import { useSession } from "@/providers/app-providers";
import { cn, formatDateTime, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import {
  ChangeStatusBadge,
  ClassificationBadge,
} from "@/components/shared/badges";
import { ConfirmDialog, EmptyState, NextStepBanner } from "@/components/shared/common";
import { AIAssessmentCard } from "@/components/workflow/ai-assessment-card";

export default function ChangeRequestDetailPage() {
  const { id, reqId } = useParams<{ id: string; reqId: string }>();
  const qc = useQueryClient();
  const { role } = useSession();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const request = ws?.changeRequests.find((c) => c.id === reqId);
  const baseline = ws?.briefVersions.find((v) => v.id === request?.pinnedBaselineVersionId);

  const [proClass, setProClass] = React.useState<RequestClassification>("additional_deliverable");
  const [overrideReason, setOverrideReason] = React.useState("");
  const [proNotes, setProNotes] = React.useState("");

  const [decision, setDecision] = React.useState<DecisionChoice>("approve_amendment");
  const [decisionNote, setDecisionNote] = React.useState("");
  const [lockOpen, setLockOpen] = React.useState(false);
  const [liveComparison, setLiveComparison] = React.useState<ScopeComparisonResult | null>(null);
  const [comparingLive, setComparingLive] = React.useState(false);
  const [copiedReply, setCopiedReply] = React.useState(false);

  React.useEffect(() => {
    if (request?.aiAssessment) {
      setProClass(request.aiAssessment.proClassification ?? request.aiAssessment.classification);
      setOverrideReason(request.aiAssessment.proOverrideReason ?? "");
      setProNotes(request.aiAssessment.proNotes ?? "");
    }
  }, [request?.id, request?.aiAssessment?.proReviewed]);

  const reviewMut = useMutation({
    mutationFn: () =>
      changeRequestService.submitProReview(reqId, {
        classification: proClass,
        overrideReason: overrideReason.trim() || undefined,
        proNotes: proNotes.trim() || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Classification review saved and shared for decision.");
    },
  });

  const decideMut = useMutation({
    mutationFn: () =>
      changeRequestService.recordDecision(reqId, {
        decision,
        note: decisionNote.trim(),
      }),
    onSuccess: (updated) => {
      setDecisionNote("");
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      if (updated.status === "needs_alignment") {
        toast.warning("Both decisions differ — let's align before locking.");
      } else if (updated.status === "amendment_pending") {
        toast.success("Agreed as an amendment! Preview and lock the new baseline below.");
      } else {
        toast.success("Your decision has been recorded.");
      }
    },
  });

  const lockMut = useMutation({
    mutationFn: () => changeRequestService.lockAmendment(reqId),
    onSuccess: ({ request: updated, newVersion }) => {
      setLockOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
      if (updated.status === "amendment_locked") {
        toast.success(`Baseline ${newVersion.versionLabel} is now locked!`);
      } else {
        toast.success("Amendment signature recorded. Waiting for the other party to lock.");
      }
    },
  });

  const rerunMut = useMutation({
    mutationFn: () => changeRequestService.rerunComparison(reqId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Refreshed simulated scope comparison.");
    },
  });

  const rerunLiveCompare = async () => {
    if (!ws || !request || !baseline) return;
    setComparingLive(true);
    try {
      const res = await fetch("/api/ai/scope/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: id,
          projectTitle: ws.project.title,
          baselineVersionLabel: baseline.versionLabel,
          baselineSummary: baseline.summary,
          baselineRequirements: baseline.requirements.map((r) => ({
            id: r.id,
            title: r.title,
            description: r.description,
            quantity: r.quantity,
            formatSpec: r.formatSpec,
          })),
          baselineExclusions: baseline.exclusions,
          includedRevisionRounds: baseline.includedRevisionRounds,
          requestCode: request.code,
          requestTitle: request.title,
          requestDescription: request.description,
          requestContext: request.contextNote,
          requestedDueDate: request.requestedDueDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Scope comparison failed.");
      setLiveComparison(json.assessment as ScopeComparisonResult);
      toast.success("Real Sarvam 105B scope assessment ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run Sarvam 105B comparison.");
    } finally {
      setComparingLive(false);
    }
  };

  if (!ws) return null;
  if (!request) {
    return (
      <EmptyState
        title="Change request not found"
        description="Return to Change Requests to pick an open or past request."
        action={<Button asChild><Link href={`/projects/${id}/requests/new`}>View Requests</Link></Button>}
      />
    );
  }

  const ai = request.aiAssessment;
  const effectiveClass = ai?.proClassification ?? ai?.classification ?? "unclear";
  const isOverriding = Boolean(ai && proClass !== ai.classification);
  const myDecision = request.decisions.find((d) => d.signerRole === role);
  const partnerDecision = request.decisions.find((d) => d.signerRole !== role);
  const canSeeAI = Boolean(ai && (role === "pro" || ai.proReviewed));

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        href={`/projects/${id}/requests/new`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        All Change Requests
      </Link>

      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded">
            {request.code}
          </span>
          <ChangeStatusBadge status={request.status} />
          {canSeeAI && <ClassificationBadge classification={effectiveClass} compact />}
        </div>
        <h2 className="font-serif text-[26px] sm:text-3xl font-medium text-navy leading-tight">
          {request.title}
        </h2>
        <p className="text-xs text-ink-muted">
          Submitted by {request.submittedByName} · {formatDateTime(request.createdAt)} · Compared against Baseline{" "}
          <span className="font-mono font-semibold">{request.pinnedBaselineLabel}</span>
        </p>
      </div>

      {request.status === "amendment_locked" && (
        <NextStepBanner
          tone="success"
          title={`Amended Baseline ${request.amendmentDraft?.newVersionLabel ?? ""} is locked`}
          description="Both sides confirmed the update. The earlier baseline remains archived for reference."
          ctaLabel="View Active Baseline"
          ctaHref={`/projects/${id}/scope`}
        />
      )}

      {request.status === "needs_alignment" && (
        <div className="rounded-2xl border border-[#f6cbcb] bg-danger-bg p-4 flex items-start gap-3 text-sm text-danger-ink">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Different decisions were recorded</p>
            <p className="mt-0.5">
              Neither choice overrides the other. Review each other&rsquo;s note below and update your decision once aligned.
            </p>
          </div>
        </div>
      )}

      {/* Side-by-side Request vs Baseline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-wide text-ink-muted">
              Requested Change ({request.code})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-ink leading-relaxed">{request.description}</p>
            {request.contextNote && (
              <p className="text-xs text-ink-secondary border-l-2 border-l-violet pl-3 italic">
                &ldquo;{request.contextNote}&rdquo;
              </p>
            )}
            {request.requestedDueDate && (
              <p className="text-xs text-ink-muted">
                Requested target date: <strong>{formatShortDate(request.requestedDueDate)}</strong>
              </p>
            )}
            {request.attachmentNames.length > 0 && (
              <p className="text-xs text-ink-muted">
                Attachments: {request.attachmentNames.join(", ")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-ivory-soft">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-wide text-ink-muted">
              Baseline Context ({request.pinnedBaselineLabel})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {baseline ? (
              <>
                {baseline.requirements
                  .filter(
                    (r) =>
                      request.affectedReqIds.includes(r.id) ||
                      (ai?.citedReqIds.includes(r.id) ?? false)
                  )
                  .map((r) => (
                    <div key={r.id} className="rounded-lg border border-border bg-surface p-3 space-y-1">
                      <span className="font-mono text-[11px] font-semibold text-violet-solid">{r.id}</span>
                      <p className="text-xs font-semibold text-ink">{r.title}</p>
                      <p className="text-xs text-ink-secondary">{r.description}</p>
                    </div>
                  ))}
                {baseline.exclusions.length > 0 && (
                  <p className="text-xs text-ink-muted pt-1">
                    <strong>Exclusions:</strong> {baseline.exclusions.join(" · ")}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-ink-muted">Baseline snapshot unavailable.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Assessment (Visible to Pro immediately, and to Client once Pro reviews) */}
      {canSeeAI && ai ? (
        <AIAssessmentCard
          assessment={ai}
          baselineRequirements={baseline?.requirements ?? []}
          projectId={id}
          baselineLabel={request.pinnedBaselineLabel}
        />
      ) : role === "client" && ai && !ai.proReviewed ? (
        <div className="rounded-2xl border border-border bg-ivory-soft p-5 text-sm text-ink-secondary">
          <p className="font-semibold text-ink">Under review by {ws.project.ownerProName}</p>
          <p className="mt-1">
            Your request is safely recorded. Once your creative professional reviews the baseline comparison, you&rsquo;ll see the full reasoning here and decide together.
          </p>
        </div>
      ) : null}

      {/* Live Sarvam 105B Scope Intelligence result */}
      {liveComparison && (
        <div className="rounded-2xl border border-[#dcd2fb] border-l-4 border-l-violet bg-violet-tint p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-hover">
              <Sparkles className="h-4 w-4" />
              Sarvam 105B Scope Intelligence (Live · Advisory Only)
            </span>
            <span className="rounded-full bg-surface border border-border px-2.5 py-0.5 text-xs font-semibold text-navy">
              {liveComparison.suggested_classification.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-sm text-ink leading-relaxed">{liveComparison.explanation}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="rounded-xl bg-surface border border-border p-3.5 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Matched Approved Requirements
              </p>
              <div className="flex flex-wrap gap-1.5">
                {liveComparison.matched_requirement_refs.map((ref) => (
                  <Link
                    key={ref}
                    href={`/projects/${id}/scope#${ref}`}
                    className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded hover:underline"
                  >
                    {ref}
                  </Link>
                ))}
              </div>
              {liveComparison.relevant_approved_requirements.map((item, i) => (
                <p key={i} className="text-ink-secondary">• {item}</p>
              ))}
            </div>
            <div className="rounded-xl bg-surface border border-border p-3.5 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Potential Impact &amp; Missing Info
              </p>
              {liveComparison.potential_impact_areas.map((item, i) => (
                <p key={i} className="text-ink-secondary">• {item}</p>
              ))}
              {liveComparison.missing_information.map((m, i) => (
                <p key={i} className="text-warning-ink">? {m}</p>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-surface border border-border p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Suggested Professional Response (editable draft)
              </p>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(liveComparison.suggested_professional_response);
                  setCopiedReply(true);
                  setTimeout(() => setCopiedReply(false), 1600);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-solid hover:underline cursor-pointer"
              >
                {copiedReply ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedReply ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {liveComparison.suggested_professional_response}
            </p>
          </div>
        </div>
      )}

      {/* Pro Classification Review Panel */}
      {role === "pro" && request.status !== "amendment_locked" && request.status !== "declined" && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between space-y-0 gap-2 pb-3">
            <CardTitle className="text-base">Professional Assessment Review</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => void rerunLiveCompare()} disabled={comparingLive}>
                <Sparkles className="h-3.5 w-3.5 text-violet-solid" />
                {comparingLive ? "Analyzing..." : "Compare with Sarvam 105B"}
              </Button>
              {IS_MOCK_MODE && (
                <Button variant="ghost" size="sm" onClick={() => rerunMut.mutate()} disabled={rerunMut.isPending}>
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh Preview
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pro-class">Classification</Label>
                <NativeSelect
                  id="pro-class"
                  className="mt-1.5"
                  value={proClass}
                  onChange={(e) => setProClass(e.target.value as RequestClassification)}
                >
                  {(Object.keys(CLASSIFICATION_META) as RequestClassification[]).map((k) => (
                    <option key={k} value={k}>
                      {CLASSIFICATION_META[k].label}
                    </option>
                  ))}
                </NativeSelect>
                <p className="text-[11px] text-ink-muted mt-1">{CLASSIFICATION_META[proClass].roundImpact}</p>
              </div>
              <div>
                <Label htmlFor="pro-notes">Notes for client (optional)</Label>
                <Input
                  id="pro-notes"
                  className="mt-1.5"
                  placeholder="Share timeline or effort context..."
                  value={proNotes}
                  onChange={(e) => setProNotes(e.target.value)}
                />
              </div>
            </div>
            {isOverriding && (
              <div>
                <Label htmlFor="pro-override">Reason for overriding AI suggestion *</Label>
                <Input
                  id="pro-override"
                  className="mt-1.5"
                  placeholder="e.g. Happy to include as a goodwill quick tweak"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                />
              </div>
            )}
            <Button
              onClick={() => {
                if (isOverriding && !overrideReason.trim()) {
                  toast.error("Please add a brief reason when overriding the suggestion.");
                  return;
                }
                reviewMut.mutate();
              }}
              disabled={reviewMut.isPending}
            >
              {ai?.proReviewed ? "Update Review" : "Confirm & Share for Decision"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Dual-Party Human Decision Recording */}
      {(ai?.proReviewed ||
        request.status === "awaiting_decisions" ||
        request.status === "needs_alignment" ||
        request.decisions.length > 0) &&
        request.status !== "amendment_locked" &&
        request.status !== "amendment_pending" && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Scale className="h-4 w-4 text-violet-solid" />
                Record Both Decisions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {request.decisions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {request.decisions.map((d) => (
                    <div key={d.signerRole} className="rounded-xl border border-border bg-ivory-soft p-3.5 text-xs space-y-1">
                      <p className="font-semibold text-ink">
                        {d.signerName} ({d.signerRole === "pro" ? "Pro" : "Client"})
                      </p>
                      <p className="text-violet-hover font-medium">
                        {d.decision ? DECISION_LABELS[d.decision].label : "Signed"}
                      </p>
                      {d.note && <p className="text-ink-secondary italic">&ldquo;{d.note}&rdquo;</p>}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-border">
                <Label>Your decision ({role === "pro" ? "Professional" : "Client"})</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(DECISION_LABELS) as DecisionChoice[]).map((key) => {
                    const active = decision === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDecision(key)}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                          active ? "border-violet bg-violet-tint" : "border-border bg-ivory-soft hover:border-border-strong"
                        )}
                      >
                        <p className="text-xs font-semibold text-ink">{DECISION_LABELS[key].label}</p>
                        <p className="text-[11px] text-ink-secondary mt-0.5">{DECISION_LABELS[key].description}</p>
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  placeholder="Optional short note explaining your decision..."
                  className="min-h-[72px]"
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-ink-muted">
                    {myDecision && !partnerDecision
                      ? "You've recorded your choice. Switch demo role at the top bar to record the other side."
                      : "Both parties must agree before anything changes."}
                  </span>
                  <Button onClick={() => decideMut.mutate()} disabled={decideMut.isPending}>
                    <CheckCircle2 className="h-4 w-4" />
                    {myDecision ? "Update My Decision" : "Record My Decision"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

      {/* Amendment Preview & Version Lock */}
      {request.status === "amendment_pending" && request.amendmentDraft && (
        <div className="rounded-2xl border border-[#dcd2fb] bg-violet-tint p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-hover">
              Ready to lock new baseline version
            </p>
            <h3 className="font-serif text-2xl font-medium text-navy">
              Preview Amendment {request.amendmentDraft.newVersionLabel}
            </h3>
            <p className="text-sm text-ink-secondary">
              Locking creates immutable Baseline <span className="font-mono font-semibold">{request.amendmentDraft.newVersionLabel}</span> while preserving <span className="font-mono">{request.pinnedBaselineLabel}</span> in history.
            </p>
          </div>
          <div className="rounded-xl border border-[#c6ebd8] bg-success-bg p-4 text-sm space-y-1">
            <p className="text-xs font-semibold text-success-ink">+ Added requirement</p>
            <p className="font-semibold text-ink">{request.title}</p>
            <p className="text-ink-secondary text-xs">{request.description}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-secondary">
              Signed: {request.amendmentDraft.signatures.length} / 2 parties
            </p>
            <Button onClick={() => setLockOpen(true)}>
              <Lock className="h-4 w-4" />
              Confirm &amp; Lock {request.amendmentDraft.newVersionLabel}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={lockOpen}
        onOpenChange={setLockOpen}
        title={`Lock Baseline ${request.amendmentDraft?.newVersionLabel ?? ""}?`}
        description="Once both parties sign this amendment, the updated scope becomes your new active locked reference."
        ackLabel={`I confirm the scope amendment from ${request.code} is accurate.`}
        confirmLabel="Confirm & Sign Amendment"
        loading={lockMut.isPending}
        onConfirm={() => lockMut.mutate()}
      />
    </div>
  );
}
