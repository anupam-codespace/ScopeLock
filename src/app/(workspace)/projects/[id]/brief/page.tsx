"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Link2,
  Mic,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { briefService, IS_MOCK_MODE, projectService } from "@/services";
import { formatDuration, formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { SimulatedAIBadge, StatusPill } from "@/components/shared/badges";
import { ConfirmDialog, FileDropzone, NextStepBanner } from "@/components/shared/common";
import { TiptapBriefEditor } from "@/components/brief/tiptap-editor";

export default function BriefBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const existingSection = ws?.briefInputs.find((i) => i.kind === "text_section");
  const [editorHtml, setEditorHtml] = React.useState(existingSection?.content ?? "");
  const [linkTitle, setLinkTitle] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [removeId, setRemoveId] = React.useState<string | null>(null);
  const [lastSaved, setLastSaved] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (existingSection && !editorHtml) {
      setEditorHtml(existingSection.content);
    }
  }, [existingSection, editorHtml]);

  const saveTextMut = useMutation({
    mutationFn: () =>
      briefService.saveTextSection(id, "Project Requirements & Goals", editorHtml),
    onSuccess: () => {
      setLastSaved(new Date().toISOString());
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Brief notes saved.");
    },
  });

  const addRefMut = useMutation({
    mutationFn: (payload: Parameters<typeof briefService.addReference>[1]) =>
      briefService.addReference(id, payload),
    onSuccess: () => {
      setLinkTitle("");
      setLinkUrl("");
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Reference added to brief.");
    },
  });

  const removeMut = useMutation({
    mutationFn: (inputId: string) => briefService.removeInput(inputId),
    onSuccess: () => {
      setRemoveId(null);
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.info("Input removed.");
    },
  });

  const structureMut = useMutation({
    mutationFn: async () => {
      if (editorHtml.trim()) {
        await briefService.saveTextSection(id, "Project Requirements & Goals", editorHtml);
      }
      return true;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success(
        IS_MOCK_MODE
          ? "Saved notes — open Structured Brief to generate with Sarvam 105B."
          : "Notes saved. Ready to structure with Sarvam 105B."
      );
      router.push(`/projects/${id}/brief/review`);
    },
    onError: () => toast.error("Could not save brief notes. Your text is still here."),
  });

  if (!ws) return null;

  const isLocked = Boolean(ws.project.activeBaselineVersionId);
  const voiceNotes = ws.briefInputs.filter((i) => i.kind === "voice_note");
  const refs = ws.briefInputs.filter((i) => i.kind === "reference_file" || i.kind === "reference_link");
  const unreviewedVoice = voiceNotes.filter((v) => v.transcriptStatus !== "reviewed").length;

  return (
    <div className="space-y-6">
      {isLocked && (
        <NextStepBanner
          tone="success"
          title={`Baseline ${ws.project.activeBaselineLabel} is already locked`}
          description="Approved baselines stay read-only to protect both sides. To add or change requirements, submit a separate Change Request."
          ctaLabel="View Locked Baseline"
          ctaHref={`/projects/${id}/scope`}
        />
      )}

      {/* Brief sub-steps strip */}
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill tone="info">1. Gather Inputs</StatusPill>
        <Link href={`/projects/${id}/brief/record`}>
          <StatusPill tone="neutral" className="hover:border-violet">2. Voice Studio</StatusPill>
        </Link>
        <Link href={`/projects/${id}/brief/review`}>
          <StatusPill tone="neutral" className="hover:border-violet">3. Structured Draft</StatusPill>
        </Link>
        <Link href={`/projects/${id}/brief/clarifications`}>
          <StatusPill tone="neutral" className="hover:border-violet">4. Clarifications</StatusPill>
        </Link>
        <Link href={`/projects/${id}/brief/approve`}>
          <StatusPill tone="neutral" className="hover:border-violet">5. Dual Approval</StatusPill>
        </Link>
      </div>

      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-medium text-navy">
          Share the idea your way.
        </h2>
        <p className="text-sm text-ink-secondary">
          Write it out, record a quick voice note, or drop in a few references. Everything feeds into one reviewable brief.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Rich Tiptap Editor */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-[18px] w-[18px] text-violet-solid" />
                Written requirements
              </CardTitle>
              {lastSaved && (
                <span className="text-[11px] text-success-ink font-medium">
                  Saved {formatRelativeTime(lastSaved)}
                </span>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <TiptapBriefEditor
                initialContent={existingSection?.content ?? ""}
                onChange={setEditorHtml}
                readOnly={isLocked}
              />
              {!isLocked && (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => saveTextMut.mutate()}
                    disabled={saveTextMut.isPending}
                  >
                    {saveTextMut.isPending ? "Saving..." : "Save Draft Notes"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* References */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-[18px] w-[18px] text-violet-solid" />
                References &amp; Inspiration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isLocked && (
                <>
                  <FileDropzone
                    helperText="PDF, image, or brand kit (stored as local preview reference)"
                    onSelectFile={(file) =>
                      addRefMut.mutate({
                        kind: "reference_file",
                        title: file.name,
                        content: "Uploaded reference file",
                        fileName: file.name,
                        fileSizeBytes: file.size,
                        fileType: file.type,
                      })
                    }
                  />
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!linkTitle.trim() || !linkUrl.trim()) {
                        toast.error("Enter both a title and URL for the reference link.");
                        return;
                      }
                      addRefMut.mutate({
                        kind: "reference_link",
                        title: linkTitle.trim(),
                        content: linkUrl.trim(),
                        url: linkUrl.trim(),
                      });
                    }}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                  >
                    <div className="sm:col-span-5">
                      <Label htmlFor="ref-title">Link title</Label>
                      <Input
                        id="ref-title"
                        className="mt-1 h-10"
                        placeholder="e.g. Brand moodboard"
                        value={linkTitle}
                        onChange={(e) => setLinkTitle(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <Label htmlFor="ref-url">URL</Label>
                      <Input
                        id="ref-url"
                        type="url"
                        className="mt-1 h-10"
                        placeholder="https://..."
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Button type="submit" variant="secondary" className="w-full h-10">
                        Add
                      </Button>
                    </div>
                  </form>
                </>
              )}

              {refs.length === 0 ? (
                <p className="text-xs text-ink-muted">No reference files or links added yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {refs.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{r.title}</p>
                        <p className="text-xs text-ink-muted truncate">
                          {r.kind === "reference_link" ? r.url : r.fileName} · Added by {r.authorName}
                        </p>
                      </div>
                      {!isLocked && (
                        <button
                          type="button"
                          aria-label={`Remove ${r.title}`}
                          onClick={() => setRemoveId(r.id)}
                          className="p-1.5 text-ink-muted hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Voice Notes + Structure CTA */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[#dcd2fb] bg-violet-tint p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-solid text-white">
                  <Mic className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-ink">Voice Notes</h3>
                  <p className="text-xs text-ink-secondary">Sarvam Dictate (preview)</p>
                </div>
              </div>
              {!isLocked && (
                <Button asChild size="sm">
                  <Link href={`/projects/${id}/brief/record`}>Record</Link>
                </Button>
              )}
            </div>

            {voiceNotes.length === 0 ? (
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                Speak naturally about what you want to create. You&rsquo;ll review and edit every line of the transcript before it joins the brief.
              </p>
            ) : (
              <div className="space-y-2.5">
                {voiceNotes.map((v) => (
                  <Link
                    key={v.id}
                    href={`/projects/${id}/brief/transcript/${v.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 hover:border-violet transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{v.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                        {formatDuration(v.durationSec)} · {v.language ?? "en-IN"}
                      </p>
                    </div>
                    <StatusPill
                      tone={v.transcriptStatus === "reviewed" ? "success" : "warning"}
                      className="text-[11px]"
                    >
                      {v.transcriptStatus === "reviewed" ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Reviewed
                        </>
                      ) : (
                        "Needs review"
                      )}
                    </StatusPill>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {!isLocked && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-violet-solid" />
                    Structure Brief
                  </CardTitle>
                  <SimulatedAIBadge label="Sarvam 105B (Mock)" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Turn your notes, references, and reviewed transcripts into a clean, numbered brief draft. Every line stays editable until both parties approve.
                </p>
                {unreviewedVoice > 0 && (
                  <p className="text-xs text-warning-ink bg-warning-bg border border-[#f6dfb5] rounded-lg px-3 py-2">
                    Heads up: {unreviewedVoice} voice transcript{unreviewedVoice > 1 ? "s are" : " is"} still waiting for review.
                  </p>
                )}
                <Button
                  className="w-full"
                  onClick={() => structureMut.mutate()}
                  disabled={structureMut.isPending}
                >
                  {structureMut.isPending
                    ? "Structuring draft (simulated)..."
                    : "Generate Structured Brief Draft"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button asChild variant="ghost" size="sm" className="w-full">
                  <Link href={`/projects/${id}/brief/review`}>
                    Skip straight to current draft
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(removeId)}
        onOpenChange={(v) => !v && setRemoveId(null)}
        title="Remove this input from the brief?"
        description="You can always add it again before locking the baseline."
        confirmLabel="Remove"
        destructive
        onConfirm={() => removeId && removeMut.mutate(removeId)}
      />
    </div>
  );
}
