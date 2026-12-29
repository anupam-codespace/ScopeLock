"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Package, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { deliverableService, projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DeliverableStatusBadge } from "@/components/shared/badges";
import { EmptyState, FileDropzone } from "@/components/shared/common";

export default function DeliverablesPage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useSession();
  const qc = useQueryClient();

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [formatSpec, setFormatSpec] = React.useState("");
  const [note, setNote] = React.useState("");
  const [externalUrl, setExternalUrl] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | undefined>(undefined);

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const addMut = useMutation({
    mutationFn: () =>
      deliverableService.addDeliverable(id, {
        title: title.trim(),
        description: note.trim() || "Uploaded deliverable ready for review.",
        formatSpec: formatSpec.trim() || "Digital export",
        dueDate: ws?.project.targetDueDate ?? new Date().toISOString().slice(0, 10),
        fileName: file?.name ?? (externalUrl ? "External deliverable link" : "deliverable-preview.pdf"),
        fileType: file?.type ?? "application/octet-stream",
        fileSizeBytes: file?.size,
        externalUrl: externalUrl.trim() || undefined,
        previewDataUrl: previewUrl,
        note: note.trim() || "Initial upload for review.",
      }),
    onSuccess: () => {
      setOpen(false);
      setTitle("");
      setFormatSpec("");
      setNote("");
      setExternalUrl("");
      setFile(null);
      setPreviewUrl(undefined);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Deliverable uploaded for review (local preview).");
    },
  });

  if (!ws) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-navy">Deliverables</h2>
          <p className="text-sm text-ink-secondary">
            Every work-in-progress upload and approved file stays organized by version.
          </p>
        </div>
        {role === "pro" && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Upload Deliverable
          </Button>
        )}
      </div>

      {ws.deliverables.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="No deliverables uploaded yet"
          description={
            role === "pro"
              ? "Upload a draft file or share a preview link to kick off client review."
              : "Deliverables will appear here as soon as your creative professional shares them."
          }
          action={
            role === "pro" ? (
              <Button onClick={() => setOpen(true)}>
                <Upload className="h-4 w-4" /> Upload First Deliverable
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ws.deliverables.map((d) => {
            const latest = d.versions[d.versions.length - 1];
            const openFb = ws.feedback.filter((f) => f.deliverableId === d.id && f.status === "open").length;
            return (
              <Link
                key={d.id}
                href={`/projects/${id}/deliverables/${d.id}`}
                className="group rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] hover:border-border-strong transition-all flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {d.linkedReqId && (
                      <span className="font-mono text-[11px] font-semibold text-violet-solid">
                        {d.linkedReqId}
                      </span>
                    )}
                    <h3 className="text-[15px] font-semibold text-ink group-hover:text-violet-solid transition-colors">
                      {d.title}
                    </h3>
                  </div>
                  <DeliverableStatusBadge status={d.status} />
                </div>
                <p className="text-sm text-ink-secondary line-clamp-2">{d.description}</p>
                <div className="mt-auto pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>
                    {latest ? `v${latest.versionNumber} · ${d.formatSpec}` : `Awaiting upload · ${formatShortDate(d.dueDate)}`}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-violet-solid">
                    {openFb > 0 ? `${openFb} open note${openFb > 1 ? "s" : ""}` : "Open"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim().length < 2) {
                toast.error("Add a deliverable title first.");
                return;
              }
              addMut.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>Upload deliverable</DialogTitle>
              <DialogDescription>
                Files stay in your browser session for local preview. You can also paste an external Figma, Drive, or Frame link.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="dlv-title">Deliverable title</Label>
                <Input id="dlv-title" className="mt-1.5" placeholder="e.g. Hero Banner Concepts" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="dlv-fmt">Format spec</Label>
                <Input id="dlv-fmt" className="mt-1.5" placeholder="e.g. PNG 2x + Figma link" value={formatSpec} onChange={(e) => setFormatSpec(e.target.value)} />
              </div>
              <FileDropzone
                selectedFileName={file?.name}
                selectedFileSize={file?.size}
                onSelectFile={(f) => {
                  setFile(f);
                  if (f.type.startsWith("image/")) {
                    setPreviewUrl(URL.createObjectURL(f));
                  } else {
                    setPreviewUrl(undefined);
                  }
                }}
              />
              <div>
                <Label htmlFor="dlv-url">External preview link (optional)</Label>
                <Input id="dlv-url" type="url" className="mt-1.5" placeholder="https://..." value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="dlv-note">Version note</Label>
                <Textarea id="dlv-note" className="mt-1.5 min-h-[76px]" placeholder="What should your client look for in this version?" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={addMut.isPending}>
                {addMut.isPending ? "Uploading..." : "Upload for Review"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
