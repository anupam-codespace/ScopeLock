"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Lock, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { briefService, projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { BaselineStamp } from "@/components/shared/badges";
import { ConfirmDialog, EmptyState } from "@/components/shared/common";
import { DualApprovalTracker } from "@/components/workflow/dual-approval-panel";
import { EditorialSpot } from "@/components/brand/scopelock-logo";

export default function BriefApprovePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();

  const [note, setNote] = React.useState("");
  const [approveOpen, setApproveOpen] = React.useState(false);
  const [returnOpen, setReturnOpen] = React.useState(false);
  const [returnReason, setReturnReason] = React.useState("");

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const version =
    ws?.briefVersions.find((v) => v.state === "pending_approval") ??
    ws?.briefVersions.find((v) => v.state === "draft") ??
    ws?.briefVersions.find((v) => v.state === "locked");

  const approveMut = useMutation({
    mutationFn: () => briefService.approveBriefVersion(id, version!.id, note.trim() || undefined),
    onSuccess: (updated) => {
      setApproveOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      if (updated.state === "locked") {
        toast.success("You're both aligned. Baseline v1.0 is now locked.");
      } else {
        toast.success("Your approval is recorded. Waiting for the other party to sign.");
      }
    },
  });

  const returnMut = useMutation({
    mutationFn: () =>
      briefService.requestBriefChanges(
        id,
        version!.id,
        returnReason.trim() || "Requested a quick review before locking."
      ),
    onSuccess: () => {
      setReturnOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.info("Brief returned for clarification. Pending sign-offs were cleared.");
      router.push(`/projects/${id}/brief/clarifications`);
    },
  });

  if (!ws) return null;
  if (!version) {
    return (
      <EmptyState
        title="No brief ready for approval yet"
        description="Build and structure the brief first before sending it for dual-party sign-off."
        action={
          <Button asChild>
            <Link href={`/projects/${id}/brief`}>Open Brief Builder</Link>
          </Button>
        }
      />
    );
  }

  const openClarifications = ws.clarifications.filter((c) => c.status === "open").length;
  const alreadySigned = version.signatures.some((s) => s.signerRole === role);
  const isLocked = version.state === "locked";

  return (
    <div className="max-w-3xl space-y-6">
      {isLocked ? (
        <div className="rounded-3xl border border-[#c6ebd8] bg-success-bg p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5">
          <EditorialSpot motif="baseline_seal" />
          <div className="space-y-2 text-center sm:text-left">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-navy">
              You&rsquo;re both aligned.
            </h2>
            <p className="text-sm text-success-ink leading-relaxed">
              Baseline <span className="font-mono font-semibold">{version.versionLabel}</span> is locked as your shared reference. Next, work moves into Deliverables, and any new ideas can be reviewed separately as Change Requests.
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pt-2">
              <Button asChild variant="navy" size="sm">
                <Link href={`/projects/${id}/scope`}>View Locked Baseline</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/projects/${id}/deliverables`}>Go to Deliverables</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <BaselineStamp label={version.versionLabel} state={version.state} />
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-navy">
            Review &amp; lock your shared brief
          </h2>
          <p className="text-sm text-ink-secondary">
            Both parties approve the exact same version ({version.versionLabel}). Once both sign, it becomes your immutable Baseline v1.0.
          </p>
        </div>
      )}

      <DualApprovalTracker
        versionLabel={version.versionLabel}
        signatures={version.signatures}
        proName={ws.project.ownerProName}
        clientName={ws.project.clientName}
        currentUserRole={role}
      />

      {openClarifications > 0 && !isLocked && (
        <div className="rounded-2xl border border-[#f6dfb5] bg-warning-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-warning-ink">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>{openClarifications} open clarification{openClarifications > 1 ? "s" : ""}</strong> — worth checking so there are no surprises later.
            </span>
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link href={`/projects/${id}/brief/clarifications`}>
              <MessageSquareText className="h-3.5 w-3.5" /> Review
            </Link>
          </Button>
        </div>
      )}

      {/* Read-only snapshot */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Snapshot being approved ({version.versionLabel})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-secondary leading-relaxed">{version.summary}</p>
          <div className="divide-y divide-border border-t border-border">
            {version.requirements.map((r) => (
              <div key={r.id} className="py-3 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-violet-solid">{r.id}</span>
                  <span className="text-sm font-semibold text-ink">{r.title}</span>
                </div>
                <p className="text-sm text-ink-secondary">{r.description}</p>
                {r.formatSpec && (
                  <p className="text-xs text-ink-muted">Format: {r.formatSpec}{r.quantity ? ` · Qty: ${r.quantity}` : ""}</p>
                )}
              </div>
            ))}
          </div>
          {version.exclusions.length > 0 && (
            <div className="rounded-xl bg-ivory-soft border border-border p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Out of scope
              </p>
              <ul className="list-disc pl-4 text-xs sm:text-sm text-ink-secondary space-y-1">
                {version.exclusions.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {!isLocked && (
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
          {alreadySigned ? (
            <div className="flex items-center gap-2.5 text-sm text-success-ink font-medium">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
              <span>
                Your approval is recorded for {version.versionLabel}. Switch demo role at the top bar to sign as the other party and watch Baseline v1.0 lock!
              </span>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="app-note" className="text-xs font-medium text-ink-secondary">
                  Approval note (optional)
                </label>
                <Textarea
                  id="app-note"
                  className="mt-1.5 min-h-[72px]"
                  placeholder="Anything helpful to note as you sign off..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5">
                <Button variant="secondary" onClick={() => setReturnOpen(true)}>
                  Request Changes
                </Button>
                <Button size="lg" onClick={() => setApproveOpen(true)}>
                  <Lock className="h-4 w-4" />
                  Approve Brief {version.versionLabel}
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        title={`Approve Brief ${version.versionLabel}?`}
        description="Once both parties sign this exact version, it freezes as an immutable baseline. Any later additions go through a calm, separate Change Request."
        ackLabel={`I have reviewed Brief ${version.versionLabel} and confirm it accurately reflects our agreed scope.`}
        confirmLabel="Confirm & Sign"
        loading={approveMut.isPending}
        onConfirm={() => approveMut.mutate()}
      />

      <ConfirmDialog
        open={returnOpen}
        onOpenChange={setReturnOpen}
        title="Return brief for changes?"
        description="Any pending sign-off on this draft will be cleared so both parties approve the updated version together."
        confirmLabel="Return to Clarifications"
        loading={returnMut.isPending}
        onConfirm={() => returnMut.mutate()}
      />
    </div>
  );
}
