"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, PackageCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { formatDateTime, safeHttpUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { DeliverableStatusBadge } from "@/components/shared/badges";
import { ConfirmDialog, NextStepBanner } from "@/components/shared/common";

export default function FinalDeliveryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const [notes, setNotes] = React.useState("");
  const [links, setLinks] = React.useState<{ label: string; url: string }[]>([
    { label: "Final Asset Bundle", url: "" },
  ]);
  const [acceptOpen, setAcceptOpen] = React.useState(false);
  const [fixOpen, setFixOpen] = React.useState(false);
  const [fixNote, setFixNote] = React.useState("");

  const submitMut = useMutation({
    mutationFn: () =>
      projectService.submitFinalDelivery(id, {
        handoverNotes: notes.trim() || "All agreed deliverables are ready for handover.",
        packageLinks: links.filter((l) => l.label.trim() && l.url.trim()),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Final delivery submitted for client acceptance.");
    },
  });

  const acceptMut = useMutation({
    mutationFn: () => projectService.acceptFinalDelivery(id),
    onSuccess: () => {
      setAcceptOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("That's a wrap! Project marked completed.");
      router.push(`/projects/${id}/summary`);
    },
  });

  const fixMut = useMutation({
    mutationFn: () => projectService.requestFinalFix(id, fixNote.trim() || "Needs one final check before acceptance."),
    onSuccess: () => {
      setFixOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.info("Final issue note sent to your creative professional.");
    },
  });

  if (!ws) return null;
  const { project, deliverables } = ws;
  const fd = project.finalDelivery;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl sm:text-3xl font-medium text-navy">Final Delivery</h2>
        <p className="text-sm text-ink-secondary">
          Verify every agreed item against your locked baseline before wrapping up the project together.
        </p>
      </div>

      {project.status === "completed" && (
        <NextStepBanner
          tone="success"
          title="Final delivery has been accepted"
          description="Open the completion summary for permanent archive links and exports."
          ctaLabel="View Summary"
          ctaHref={`/projects/${id}/summary`}
        />
      )}

      {/* Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <PackageCheck className="h-4 w-4 text-violet-solid" />
            Deliverables Checklist
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {deliverables.length === 0 ? (
            <p className="text-sm text-ink-muted py-2">No deliverables tracked on this project yet.</p>
          ) : (
            deliverables.map((d) => (
              <Link
                key={d.id}
                href={`/projects/${id}/deliverables/${d.id}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:text-violet-solid"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{d.title}</p>
                  <p className="text-xs text-ink-muted">{d.formatSpec}</p>
                </div>
                <DeliverableStatusBadge status={d.status} />
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      {/* Submitted package view */}
      {fd ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Handover Package</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-ink leading-relaxed">{fd.handoverNotes}</p>
            {fd.packageLinks.length > 0 && (
              <div className="space-y-2">
                {fd.packageLinks.map((l, i) => {
                  const safe = safeHttpUrl(l.url);
                  if (!safe) return null;
                  return (
                    <a
                      key={i}
                      href={safe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-border bg-ivory-soft px-4 py-3 hover:border-violet transition-colors"
                    >
                      <span className="font-medium text-ink">{l.label}</span>
                      <ExternalLink className="h-4 w-4 text-violet-solid" />
                    </a>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-ink-muted">
              Submitted by {fd.submittedByName} · {formatDateTime(fd.submittedAt)}
              {fd.acceptedAt && ` · Accepted by ${fd.acceptedByName} on ${formatDateTime(fd.acceptedAt)}`}
            </p>

            {role === "client" && project.status === "final_review" && (
              <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-3 border-t border-border">
                <Button variant="secondary" onClick={() => setFixOpen(true)}>
                  Request Final Fix
                </Button>
                <Button size="lg" onClick={() => setAcceptOpen(true)}>
                  <CheckCircle2 className="h-4 w-4" />
                  Accept Final Delivery
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : role === "pro" ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Prepare Handover</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="fd-notes">Handover notes</Label>
              <Textarea
                id="fd-notes"
                className="mt-1.5"
                placeholder="Include file notes, color profiles, font notes, or helpful next steps..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="space-y-2.5">
              <Label>Final package links (optional)</Label>
              {links.map((l, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="Label (e.g. Print PDFs ZIP)"
                    className="h-10"
                    value={l.label}
                    onChange={(e) =>
                      setLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                    }
                  />
                  <Input
                    type="url"
                    placeholder="https://..."
                    className="h-10"
                    value={l.url}
                    onChange={(e) =>
                      setLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                    }
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setLinks((p) => [...p, { label: "", url: "" }])}
              >
                <Plus className="h-3.5 w-3.5" /> Add another link
              </Button>
            </div>
            <Button size="lg" onClick={() => submitMut.mutate()} disabled={submitMut.isPending}>
              {submitMut.isPending ? "Submitting..." : "Submit Final Delivery for Acceptance"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-2xl border border-border bg-ivory-soft p-6 text-sm text-ink-secondary">
          Your creative professional hasn&rsquo;t submitted the final handover package yet.
        </div>
      )}

      <ConfirmDialog
        open={acceptOpen}
        onOpenChange={setAcceptOpen}
        title="Accept final delivery?"
        description="This marks the project completed and preserves the final baseline, deliverables, and decision history."
        ackLabel="All agreed deliverables in the active baseline have been received."
        confirmLabel="Accept & Complete Project"
        loading={acceptMut.isPending}
        onConfirm={() => acceptMut.mutate()}
      />

      <ConfirmDialog
        open={fixOpen}
        onOpenChange={setFixOpen}
        title="Request a final issue fix"
        description="Share what needs attention so your creative professional can wrap it up cleanly."
        confirmLabel="Send Issue Note"
        loading={fixMut.isPending}
        onConfirm={() => fixMut.mutate()}
      />
    </div>
  );
}
