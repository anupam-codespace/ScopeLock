"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, GitCompareArrows, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { deliverableService, projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/shared/badges";
import { EmptyState, NextStepBanner, RevisionRoundMeter } from "@/components/shared/common";

export default function RevisionsPage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useSession();
  const qc = useQueryClient();
  const [replyMap, setReplyMap] = React.useState<Record<string, string>>({});

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const updateMut = useMutation({
    mutationFn: ({ fbId, status, reply }: { fbId: string; status: "addressed" | "verified"; reply?: string }) =>
      deliverableService.updateFeedbackStatus(fbId, status, reply),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Revision status updated.");
    },
  });

  if (!ws) return null;

  const roundsUsed = ws.feedback.filter((f) => f.kind === "included_revision").length;
  const corrections = ws.feedback.filter((f) => f.kind === "correction").length;
  const total = ws.project.includedRevisionRounds;
  const maxed = roundsUsed >= total && total > 0;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-navy">Revision Rounds &amp; Corrections</h2>
          <p className="text-sm text-ink-secondary">
            Fixing errors against the agreed brief never consumes your included revision allowance.
          </p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={`/projects/${id}/requests/new`}>
            <GitCompareArrows className="h-3.5 w-3.5" />
            Submit Separate Request
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <RevisionRoundMeter used={roundsUsed} total={total} corrections={corrections} />
      </div>

      {maxed && (
        <NextStepBanner
          tone="warning"
          title="You've used all included revision rounds"
          description="Need another tweak or addition? Submit a request so you can agree on next steps together. Corrections for genuine defects are always still welcome here."
          ctaLabel="Submit Change Request"
          ctaHref={`/projects/${id}/requests/new`}
        />
      )}

      {ws.feedback.length === 0 ? (
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title="No revision items yet"
          description="Feedback left on uploaded deliverables will be tracked clearly here."
        />
      ) : (
        <div className="space-y-3">
          {ws.feedback.map((fb) => {
            const del = ws.deliverables.find((d) => d.id === fb.deliverableId);
            return (
              <div
                key={fb.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={fb.kind === "correction" ? "info" : "purple"}>
                      {fb.kind === "correction" ? "Correction (0 round)" : `Included Revision R${fb.roundNumber ?? 1}`}
                    </StatusPill>
                    <StatusPill
                      tone={fb.status === "verified" ? "success" : fb.status === "addressed" ? "info" : "warning"}
                    >
                      {fb.status === "verified" ? "Verified" : fb.status === "addressed" ? "Addressed" : "Open"}
                    </StatusPill>
                  </div>
                  <span className="text-xs text-ink-muted">{formatRelativeTime(fb.createdAt)}</span>
                </div>

                <div className="space-y-1">
                  {del && (
                    <Link
                      href={`/projects/${id}/deliverables/${del.id}`}
                      className="text-xs font-semibold text-violet-solid hover:underline"
                    >
                      {del.title} (v{fb.deliverableVersion})
                    </Link>
                  )}
                  <p className="text-sm text-ink leading-relaxed">{fb.body}</p>
                </div>

                {fb.proReply && (
                  <p className="text-xs sm:text-sm text-ink-secondary border-l-2 border-l-navy pl-3">
                    <strong>Response:</strong> {fb.proReply}
                  </p>
                )}

                {role === "pro" && fb.status === "open" && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                    <Input
                      placeholder="Short note about the fix..."
                      className="h-9"
                      value={replyMap[fb.id] ?? ""}
                      onChange={(e) => setReplyMap((p) => ({ ...p, [fb.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      onClick={() =>
                        updateMut.mutate({
                          fbId: fb.id,
                          status: "addressed",
                          reply: replyMap[fb.id]?.trim() || "Updated in latest deliverable version.",
                        })
                      }
                    >
                      Mark Addressed
                    </Button>
                  </div>
                )}

                {role === "client" && fb.status === "addressed" && (
                  <div className="pt-2 border-t border-border flex justify-end">
                    <Button
                      size="sm"
                      onClick={() => updateMut.mutate({ fbId: fb.id, status: "verified" })}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify Fixed
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
