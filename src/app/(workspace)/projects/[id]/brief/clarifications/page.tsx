"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MessageSquareText, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { briefService, projectService } from "@/services";
import { formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { StatusPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/common";

export default function BriefClarificationsPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const [newQuestion, setNewQuestion] = React.useState("");
  const [newReqId, setNewReqId] = React.useState("");
  const [replyDrafts, setReplyDrafts] = React.useState<Record<string, string>>({});
  const [resDrafts, setResDrafts] = React.useState<Record<string, string>>({});

  const addMut = useMutation({
    mutationFn: () => briefService.addClarification(id, newQuestion.trim(), newReqId || undefined),
    onSuccess: () => {
      setNewQuestion("");
      setNewReqId("");
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Clarification added.");
    },
  });

  const replyMut = useMutation({
    mutationFn: ({ threadId, body }: { threadId: string; body: string }) =>
      briefService.replyClarification(threadId, body),
    onSuccess: (_, vars) => {
      setReplyDrafts((p) => ({ ...p, [vars.threadId]: "" }));
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
    },
  });

  const resolveMut = useMutation({
    mutationFn: ({ threadId, summary }: { threadId: string; summary: string }) =>
      briefService.resolveClarification(threadId, summary),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Marked resolved.");
    },
  });

  const reopenMut = useMutation({
    mutationFn: (threadId: string) => briefService.reopenClarification(threadId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["workspace", id] }),
  });

  if (!ws) return null;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-navy">Clarifications</h2>
          <p className="text-sm text-ink-secondary">
            A couple of quick checks now prevent misunderstandings later.
          </p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={`/projects/${id}/brief/approve`}>Go to Dual Approval</Link>
        </Button>
      </div>

      {/* Ask a new clarification */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newQuestion.trim().length < 6) {
            toast.error("Write a slightly clearer question first.");
            return;
          }
          addMut.mutate();
        }}
        className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
      >
        <Label htmlFor="clr-q">Ask a question about the brief</Label>
        <Textarea
          id="clr-q"
          className="min-h-[76px]"
          placeholder="e.g. Should captions be included in the 30-second video export?"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Input
            placeholder="Linked requirement ID (optional, e.g. REQ-01)"
            className="h-9 max-w-xs"
            value={newReqId}
            onChange={(e) => setNewReqId(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={addMut.isPending}>
            <MessageSquareText className="h-3.5 w-3.5" />
            Post Question
          </Button>
        </div>
      </form>

      {ws.clarifications.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" />}
          title="Everything looks clear"
          description="No open clarification questions on this brief."
        />
      ) : (
        <div className="space-y-4">
          {ws.clarifications.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={t.status === "resolved" ? "success" : "warning"}>
                      {t.status === "resolved" ? "Resolved" : "Open"}
                    </StatusPill>
                    {t.linkedReqId && (
                      <span className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded">
                        {t.linkedReqId}
                      </span>
                    )}
                    {t.source === "ai_flagged" && (
                      <span className="text-[11px] font-medium text-violet-hover">AI-flagged check</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-ink">{t.question}</p>
                  <p className="text-xs text-ink-muted">
                    Opened by {t.createdBy} · {formatRelativeTime(t.createdAt)}
                  </p>
                </div>
                {t.status === "resolved" && (
                  <Button variant="ghost" size="sm" onClick={() => reopenMut.mutate(t.id)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Reopen
                  </Button>
                )}
              </div>

              {t.messages.length > 0 && (
                <div className="space-y-2 pl-3 border-l-2 border-border">
                  {t.messages.map((m) => (
                    <div key={m.id} className="text-xs sm:text-sm">
                      <span className="font-semibold text-ink">{m.authorName}</span>{" "}
                      <span className="text-ink-muted text-[11px]">{formatRelativeTime(m.createdAt)}</span>
                      <p className="text-ink-secondary mt-0.5 leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {t.status === "resolved" && t.resolutionSummary ? (
                <div className="rounded-xl bg-success-bg border border-[#c6ebd8] p-3 text-xs sm:text-sm text-success-ink">
                  <strong>Decision summary:</strong> {t.resolutionSummary}
                </div>
              ) : (
                <div className="space-y-2.5 pt-2 border-t border-border">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Write a reply..."
                      className="h-9"
                      value={replyDrafts[t.id] ?? ""}
                      onChange={(e) => setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const body = (replyDrafts[t.id] ?? "").trim();
                        if (!body) return;
                        replyMut.mutate({ threadId: t.id, body });
                      }}
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      placeholder="Summary to mark resolved..."
                      className="h-9"
                      value={resDrafts[t.id] ?? ""}
                      onChange={(e) => setResDrafts((p) => ({ ...p, [t.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        const sum = (resDrafts[t.id] ?? "").trim() || "Agreed in thread.";
                        resolveMut.mutate({ threadId: t.id, summary: sum });
                      }}
                    >
                      Mark Resolved
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
