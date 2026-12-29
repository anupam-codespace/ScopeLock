"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  GitCompareArrows,
  RefreshCw,
  Upload,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { deliverableService, projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn, formatBytes, formatDateTime, safeHttpUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { DeliverableStatusBadge, StatusPill } from "@/components/shared/badges";
import { ConfirmDialog, EmptyState, FileDropzone } from "@/components/shared/common";

export default function DeliverableDetailPage() {
  const { id, delivId } = useParams<{ id: string; delivId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const deliverable = ws?.deliverables.find((d) => d.id === delivId);
  const [selectedVer, setSelectedVer] = React.useState<number | null>(null);
  const [fbKind, setFbKind] = React.useState<"correction" | "included_revision">("included_revision");
  const [fbBody, setFbBody] = React.useState("");
  const [approveOpen, setApproveOpen] = React.useState(false);

  const [newVerNote, setNewVerNote] = React.useState("");
  const [newVerFile, setNewVerFile] = React.useState<File | null>(null);
  const [newVerUrl, setNewVerUrl] = React.useState("");

  const approveMut = useMutation({
    mutationFn: () => deliverableService.approveDeliverable(delivId),
    onSuccess: () => {
      setApproveOpen(false);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Deliverable approved!");
    },
  });

  const fbMut = useMutation({
    mutationFn: () => deliverableService.submitFeedback(delivId, { kind: fbKind, body: fbBody.trim() }),
    onSuccess: () => {
      setFbBody("");
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success(
        fbKind === "correction"
          ? "Correction logged (does not use a revision round)."
          : "Included revision feedback sent."
      );
    },
  });

  const verMut = useMutation({
    mutationFn: () =>
      deliverableService.uploadNewVersion(delivId, {
        fileName: newVerFile?.name ?? (newVerUrl ? "External link" : `deliverable-v${(deliverable?.versions.length ?? 1) + 1}.pdf`),
        fileType: newVerFile?.type ?? "application/pdf",
        fileSizeBytes: newVerFile?.size,
        externalUrl: newVerUrl.trim() || undefined,
        previewDataUrl: newVerFile?.type.startsWith("image/") ? URL.createObjectURL(newVerFile) : undefined,
        note: newVerNote.trim() || "Updated version ready for review.",
      }),
    onSuccess: () => {
      setNewVerNote("");
      setNewVerFile(null);
      setNewVerUrl("");
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("New version uploaded for review.");
    },
  });

  if (!ws) return null;
  if (!deliverable) {
    return (
      <EmptyState
        title="Deliverable not found"
        description="Return to the Deliverables tab to choose another item."
        action={<Button asChild><Link href={`/projects/${id}/deliverables`}>Back to Deliverables</Link></Button>}
      />
    );
  }

  const versions = deliverable.versions;
  const activeVersion =
    versions.find((v) => v.versionNumber === selectedVer) ?? versions[versions.length - 1];
  const fbItems = ws.feedback.filter((f) => f.deliverableId === delivId);

  return (
    <div className="space-y-5">
      <Link
        href={`/projects/${id}/deliverables`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Deliverables
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {deliverable.linkedReqId && (
              <Link
                href={`/projects/${id}/scope#${deliverable.linkedReqId}`}
                className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded hover:underline"
              >
                {deliverable.linkedReqId}
              </Link>
            )}
            <DeliverableStatusBadge status={deliverable.status} />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-navy">{deliverable.title}</h2>
          <p className="text-sm text-ink-secondary">{deliverable.description}</p>
        </div>
        {role === "client" && deliverable.status !== "approved" && versions.length > 0 && (
          <Button onClick={() => setApproveOpen(true)}>
            <CheckCircle2 className="h-4 w-4" /> Approve Deliverable
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Preview Pane */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base">Preview</CardTitle>
              {versions.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {versions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVer(v.versionNumber)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer",
                        activeVersion?.versionNumber === v.versionNumber
                          ? "bg-navy text-white"
                          : "bg-surface-subtle text-ink-secondary hover:text-ink"
                      )}
                    >
                      v{v.versionNumber}
                    </button>
                  ))}
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {!activeVersion ? (
                <p className="text-sm text-ink-muted py-12 text-center bg-ivory-soft rounded-xl border border-dashed border-border-strong">
                  No file uploaded yet.
                </p>
              ) : (
                <>
                  {activeVersion.previewDataUrl ? (
                    <img
                      src={activeVersion.previewDataUrl}
                      alt={activeVersion.fileName}
                      className="w-full max-h-[420px] object-contain rounded-xl border border-border bg-ivory-soft"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-ivory-soft py-12 px-6 text-center gap-2">
                      <FileText className="h-9 w-9 text-violet-solid" />
                      <p className="text-sm font-semibold text-ink break-all">{activeVersion.fileName}</p>
                      <p className="text-xs text-ink-muted">
                        {activeVersion.fileType} {formatBytes(activeVersion.fileSizeBytes)} · Local preview placeholder
                      </p>
                      {safeHttpUrl(activeVersion.externalUrl) && (
                        <Button asChild size="sm" variant="secondary" className="mt-2">
                          <a href={safeHttpUrl(activeVersion.externalUrl)!} target="_blank" rel="noopener noreferrer">
                            Open external link <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  )}
                  <div className="rounded-xl bg-ivory-soft border border-border p-3.5 text-xs sm:text-sm space-y-1">
                    <p className="font-semibold text-ink">
                      v{activeVersion.versionNumber} note from {activeVersion.uploadedBy}
                    </p>
                    <p className="text-ink-secondary">{activeVersion.note}</p>
                    <p className="text-[11px] text-ink-muted">{formatDateTime(activeVersion.uploadedAt)}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Pro upload new version */}
          {role === "pro" && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="h-4 w-4 text-violet-solid" />
                  Upload New Version
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <FileDropzone
                  selectedFileName={newVerFile?.name}
                  selectedFileSize={newVerFile?.size}
                  onSelectFile={setNewVerFile}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="nv-url">Or link URL</Label>
                    <Input id="nv-url" type="url" className="mt-1 h-10" placeholder="https://..." value={newVerUrl} onChange={(e) => setNewVerUrl(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="nv-note">What changed?</Label>
                    <Input id="nv-note" className="mt-1 h-10" placeholder="Addressed round 1 notes..." value={newVerNote} onChange={(e) => setNewVerNote(e.target.value)} />
                  </div>
                </div>
                <Button size="sm" onClick={() => verMut.mutate()} disabled={verMut.isPending}>
                  {verMut.isPending ? "Uploading..." : "Upload Next Version"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Feedback Column */}
        <div className="lg:col-span-5 space-y-4">
          {role === "client" && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Leave Feedback</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setFbKind("correction")}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      fbKind === "correction" ? "border-info bg-info-bg" : "border-border bg-ivory-soft"
                    )}
                  >
                    <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-info" /> Fix an error / correction
                    </p>
                    <p className="text-[11px] text-ink-secondary mt-0.5">
                      Never uses your included revision rounds.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFbKind("included_revision")}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      fbKind === "included_revision" ? "border-violet bg-violet-tint" : "border-border bg-ivory-soft"
                    )}
                  >
                    <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5 text-violet-solid" /> Included revision
                    </p>
                    <p className="text-[11px] text-ink-secondary mt-0.5">
                      Refinement inside the agreed deliverable scope.
                    </p>
                  </button>
                </div>

                <Textarea
                  value={fbBody}
                  onChange={(e) => setFbBody(e.target.value)}
                  placeholder="Share clear, specific feedback..."
                  className="min-h-[88px]"
                />
                <Button
                  className="w-full"
                  disabled={fbBody.trim().length < 6 || fbMut.isPending}
                  onClick={() => fbMut.mutate()}
                >
                  Submit Feedback
                </Button>

                <div className="pt-2 border-t border-border text-xs text-ink-secondary flex items-center justify-between gap-2">
                  <span>Asking for something brand new?</span>
                  <Link
                    href={`/projects/${id}/requests/new`}
                    className="font-semibold text-violet-solid hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" /> Change Request
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Feedback History ({fbItems.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {fbItems.length === 0 ? (
                <p className="text-xs text-ink-muted">No feedback items yet on this deliverable.</p>
              ) : (
                fbItems.map((fb) => (
                  <div key={fb.id} className="rounded-xl border border-border bg-ivory-soft p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusPill tone={fb.kind === "correction" ? "info" : "purple"} className="text-[11px]">
                        {fb.kind === "correction" ? "Correction" : `Revision R${fb.roundNumber ?? 1}`}
                      </StatusPill>
                      <span className="text-[11px] font-medium capitalize text-ink-muted">{fb.status}</span>
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{fb.body}</p>
                    {fb.proReply && (
                      <p className="text-xs text-ink-secondary border-l-2 border-l-navy pl-2.5">
                        {fb.proReply}
                      </p>
                    )}
                    {role === "pro" && (
                      <button
                        type="button"
                        onClick={() => {
                          const params = new URLSearchParams({
                            title: `Follow-up on ${deliverable.title}`,
                            desc: fb.body,
                          });
                          if (deliverable.linkedReqId) params.set("reqId", deliverable.linkedReqId);
                          router.push(`/projects/${id}/requests/new?${params.toString()}`);
                        }}
                        className="text-[11px] font-medium text-violet-solid hover:underline cursor-pointer"
                      >
                        Flag as potential scope change →
                      </button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        title={`Approve "${deliverable.title}"?`}
        description="This marks the current version ready for final delivery handover."
        confirmLabel="Approve Deliverable"
        onConfirm={() => approveMut.mutate()}
      />
    </div>
  );
}
