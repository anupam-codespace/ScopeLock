"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, AlertCircle, CheckCircle2, Play } from "lucide-react";
import { toast } from "sonner";
import { briefService, projectService } from "@/services";
import type { TranscriptSegment } from "@/types/domain";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { SimulatedAIBadge, StatusPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/common";

export default function TranscriptReviewPage() {
  const { id, noteId } = useParams<{ id: string; noteId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const note = ws?.briefInputs.find((i) => i.id === noteId);
  const [segments, setSegments] = React.useState<TranscriptSegment[]>([]);

  React.useEffect(() => {
    if (note?.transcriptSegments) {
      setSegments(note.transcriptSegments);
    }
  }, [note]);

  const saveMut = useMutation({
    mutationFn: (markReviewed: boolean) =>
      briefService.updateTranscript(noteId, segments, markReviewed),
    onSuccess: (_, markReviewed) => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      if (markReviewed) {
        toast.success("Transcript confirmed and ready to include in your brief.");
        router.push(`/projects/${id}/brief`);
      } else {
        toast.success("Edits saved.");
      }
    },
  });

  if (!ws) return null;
  if (!note) {
    return (
      <EmptyState
        title="Voice note not found"
        description="Return to the Brief Builder to record or pick a voice note."
        action={<Button asChild><Link href={`/projects/${id}/brief`}>Back to Brief</Link></Button>}
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href={`/projects/${id}/brief`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Brief Builder
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <SimulatedAIBadge label="Sarvam Dictate (Simulated Preview)" />
            <StatusPill tone={note.transcriptStatus === "reviewed" ? "success" : "warning"}>
              {note.transcriptStatus === "reviewed" ? "Reviewed" : "Needs your check"}
            </StatusPill>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-navy">{note.title}</h2>
          <p className="text-xs text-ink-muted tabular-nums">
            Duration {formatDuration(note.durationSec)} · Language {note.language ?? "en-IN"}
          </p>
        </div>
      </div>

      {note.audioDataUrl ? (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <audio controls src={note.audioDataUrl} className="w-full" />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-ivory-soft p-4 flex items-center gap-3 text-xs text-ink-secondary">
          <Play className="h-4 w-4 text-violet-solid shrink-0" />
          Demo voice clip preview (audio playback appears here when recorded via microphone or uploaded).
        </div>
      )}

      <div className="space-y-3">
        {segments.map((seg, idx) => (
          <div
            key={seg.id}
            className={cn(
              "rounded-2xl border p-4 bg-surface space-y-2",
              seg.confidence === "verify" ? "border-[#f6dfb5] bg-warning-bg/30" : "border-border"
            )}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-violet-solid tabular-nums">
                {formatDuration(seg.startSec)}
              </span>
              {seg.confidence === "verify" && (
                <span className="inline-flex items-center gap-1 text-warning-ink font-medium">
                  <AlertCircle className="h-3.5 w-3.5" /> Double-check this phrase
                </span>
              )}
            </div>
            <Textarea
              value={seg.text}
              onChange={(e) => {
                const val = e.target.value;
                setSegments((prev) =>
                  prev.map((s, i) => (i === idx ? { ...s, text: val, confidence: "high" } : s))
                );
              }}
              className="min-h-[76px]"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={() => saveMut.mutate(false)} disabled={saveMut.isPending}>
          Save Edits
        </Button>
        <Button onClick={() => saveMut.mutate(true)} disabled={saveMut.isPending}>
          <CheckCircle2 className="h-4 w-4" />
          Confirm Transcript &amp; Return to Brief
        </Button>
      </div>
    </div>
  );
}
