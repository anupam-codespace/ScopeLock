"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Mic,
  Pause,
  RotateCcw,
  ShieldCheck,
  Square,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { VOICE_LANGUAGES } from "@/lib/constants";
import { briefService } from "@/services";
import { cn, formatDuration, makeId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import { StatusPill } from "@/components/shared/badges";

type RecordState = "idle" | "recording" | "paused" | "recorded" | "permission_denied" | "error";

interface DictateOutput {
  transcript: string;
  text: string;
  model: string;
  degraded: boolean;
  degradedReason: string | null;
}

export default function VoiceRecordPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const [state, setState] = React.useState<RecordState>("idle");
  const [title, setTitle] = React.useState("Voice Walkthrough Note");
  const [language, setLanguage] = React.useState("auto");
  const [seconds, setSeconds] = React.useState(0);
  const [audioFile, setAudioFile] = React.useState<File | null>(null);
  const [audioUrl, setAudioUrl] = React.useState<string | undefined>(undefined);
  const [busyMsg, setBusyMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [output, setOutput] = React.useState<DictateOutput | null>(null);
  const [editedText, setEditedText] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const mediaRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  React.useEffect(() => () => clearTimer(), []);

  React.useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setErrorMsg(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("permission_denied");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const ext = (recorder.mimeType || "").includes("mp4") ? "m4a" : "webm";
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, {
          type: blob.type || "audio/webm",
        });
        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRef.current = recorder;
      setSeconds(0);
      setOutput(null);
      setState("recording");
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setState("permission_denied");
    }
  };

  const pauseOrResume = () => {
    const rec = mediaRef.current;
    if (!rec) return;
    if (state === "recording") {
      rec.pause();
      clearTimer();
      setState("paused");
    } else if (state === "paused") {
      rec.resume();
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setState("recording");
    }
  };

  const stopRecording = () => {
    clearTimer();
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
    }
    setState("recorded");
  };

  const handleUpload = (file: File) => {
    setErrorMsg(null);
    setOutput(null);
    if (file.size > 100 * 1024 * 1024) {
      setErrorMsg("Audio file exceeds the 100 MB limit. Please upload a shorter or compressed file.");
      setState("error");
      return;
    }
    setTitle(file.name.replace(/\.[^/.]+$/, ""));
    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
    // Attempt to read duration so >1h recordings are never silently truncated
    const probe = document.createElement("audio");
    probe.src = URL.createObjectURL(file);
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration)) {
        const dur = Math.ceil(probe.duration);
        if (dur > 3600) {
          setErrorMsg("This recording is longer than 1 hour. Please split it before transcribing.");
          setState("error");
          setAudioFile(null);
          return;
        }
        setSeconds(dur);
      }
    };
    setState("recorded");
  };

  const runDictate = async () => {
    if (!audioFile) return;
    setErrorMsg(null);
    setBusyMsg(
      seconds > 30 || audioFile.size > 10_000_000
        ? "Uploading longer recording to Sarvam Dictate jobs..."
        : "Transcribing with Sarvam Dictate..."
    );

    try {
      const fd = new FormData();
      fd.append("file", audioFile);
      fd.append("projectId", id);
      fd.append("durationSec", String(seconds));
      if (language && language !== "auto") fd.append("languageCode", language);

      const res = await fetch("/api/ai/dictate", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Transcription failed.");
      }

      if (data.mode === "clip") {
        setOutput({
          transcript: data.transcript,
          text: data.text,
          model: data.model,
          degraded: Boolean(data.degraded),
          degradedReason: data.degradedReason ?? null,
        });
        setEditedText(data.text || data.transcript);
        setBusyMsg(null);
        toast.success(
          data.degraded
            ? "Raw transcript ready (refinement fell back — please review)."
            : "Sarvam Dictate transcript ready for your review."
        );
        return;
      }

      // Async job polling (>= 5s interval per official Sarvam guidance)
      const jobId = data.jobId as string;
      setBusyMsg("Processing longer audio with Sarvam Dictate (checking every 5s)...");
      for (let attempt = 0; attempt < 60; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const pollRes = await fetch(
          `/api/ai/dictate/jobs/${encodeURIComponent(jobId)}?projectId=${encodeURIComponent(id)}`
        );
        const pollData = await pollRes.json();
        if (!pollRes.ok) throw new Error(pollData.error || "Job polling failed.");
        if (pollData.jobState === "Completed") {
          setOutput({
            transcript: pollData.transcript,
            text: pollData.text,
            model: pollData.model,
            degraded: Boolean(pollData.degraded),
            degradedReason: pollData.degradedReason ?? null,
          });
          setEditedText(pollData.text || pollData.transcript);
          setBusyMsg(null);
          toast.success("Transcription completed and temporary job cleaned up.");
          return;
        }
        if (pollData.jobState === "Failed") {
          throw new Error(pollData.error || "Sarvam Dictate job failed.");
        }
      }
      throw new Error("Transcription is taking longer than expected. Please retry.");
    } catch (err) {
      setBusyMsg(null);
      setErrorMsg(err instanceof Error ? err.message : "Could not transcribe audio.");
      setState("error");
    }
  };

  const acceptMut = useMutation({
    mutationFn: async () => {
      const note = await briefService.createVoiceNote(id, {
        title: title.trim() || "Voice Note",
        language: language === "auto" ? "auto" : language,
        durationSec: seconds || 15,
      });
      await briefService.updateTranscript(
        note.id,
        [
          {
            id: makeId("seg"),
            startSec: 0,
            text: editedText.trim(),
            confidence: output?.degraded ? "verify" : "high",
          },
        ],
        true
      );
      return note;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.success("Reviewed voice requirement saved to your Brief Builder.");
      router.push(`/projects/${id}/brief`);
    },
  });

  const resetAll = () => {
    clearTimer();
    setState("idle");
    setSeconds(0);
    setAudioFile(null);
    setAudioUrl(undefined);
    setOutput(null);
    setEditedText("");
    setErrorMsg(null);
    setBusyMsg(null);
  };

  const copyText = async () => {
    await navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href={`/projects/${id}/brief`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Brief Builder
      </Link>

      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-6">
        <div className="text-center space-y-2">
          <StatusPill tone="info">Sarvam Dictate · Live API</StatusPill>
          <h2 className="font-serif text-[26px] sm:text-3xl font-medium text-navy">
            Talk through your idea.
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            Clips up to 30 seconds transcribe instantly (max 10 MB). Longer recordings up to 1 hour run safely via background jobs.
          </p>
        </div>

        <div className="rounded-xl bg-ivory-soft border border-border p-3 text-xs text-ink-secondary flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-success shrink-0 mt-0.5" />
          <p>
            Voice recordings are sent through ScopeLock&rsquo;s server to <strong>Sarvam Dictate</strong> for transcription and refinement. Completed jobs are deleted after retrieval, and your transcript stays editable before saving.
          </p>
        </div>

        {!output ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="vox-title">Note title</Label>
                <Input
                  id="vox-title"
                  className="mt-1.5"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="vox-lang">Spoken language</Label>
                <NativeSelect
                  id="vox-lang"
                  className="mt-1.5"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="auto">Auto-detect language</option>
                  {VOICE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="rounded-2xl bg-violet-tint border border-[#dcd2fb] p-6 sm:p-8 flex flex-col items-center gap-5">
              <div className="flex items-center gap-1.5 h-12" aria-hidden="true">
                {[16, 26, 20, 38, 28, 44, 24, 36, 18, 42, 30, 38, 22, 28, 16].map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-1.5 rounded-full transition-all duration-300",
                      state === "recording" ? "bg-violet animate-pulse" : "bg-violet/35"
                    )}
                    style={{ height: state === "recording" ? `${h}px` : `${Math.max(8, h * 0.45)}px` }}
                  />
                ))}
              </div>

              <p className="font-mono text-2xl font-semibold text-navy tabular-nums">
                {formatDuration(seconds)}
              </p>

              <div className="flex items-center justify-center gap-3">
                {state === "idle" && (
                  <button
                    type="button"
                    aria-label="Start recording"
                    onClick={() => void startRecording()}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-violet-solid text-white shadow-md hover:bg-violet-hover transition-colors cursor-pointer"
                  >
                    <Mic className="h-7 w-7" />
                  </button>
                )}

                {(state === "recording" || state === "paused") && (
                  <>
                    <Button variant="secondary" size="icon" onClick={pauseOrResume} aria-label={state === "recording" ? "Pause" : "Resume"}>
                      {state === "recording" ? <Pause className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                    </Button>
                    <button
                      type="button"
                      aria-label="Stop recording"
                      onClick={stopRecording}
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-danger text-white shadow-md hover:bg-[#b91c1c] cursor-pointer"
                    >
                      <Square className="h-6 w-6 fill-current" />
                    </button>
                  </>
                )}

                {(state === "recorded" || state === "error") && (
                  <Button variant="secondary" size="sm" onClick={resetAll}>
                    <RotateCcw className="h-4 w-4" /> Re-record / Reset
                  </Button>
                )}
              </div>

              {audioUrl && <audio controls src={audioUrl} className="w-full max-w-sm" />}

              {state === "permission_denied" && (
                <div className="w-full rounded-xl bg-warning-bg border border-[#f6dfb5] p-3.5 text-xs text-warning-ink flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    Microphone access wasn&rsquo;t granted. Enable mic access in your browser settings or upload an audio file below.
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="w-full rounded-xl bg-danger-bg border border-[#f6cbcb] p-3.5 text-xs text-danger-ink">
                  {errorMsg}
                </div>
              )}

              {(state === "idle" || state === "permission_denied") && (
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-solid hover:underline cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload audio file (WebM, MP3, WAV, M4A, OGG, FLAC)
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f);
                    }}
                  />
                </label>
              )}
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={!audioFile || Boolean(busyMsg)}
              onClick={() => void runDictate()}
            >
              {busyMsg ?? "Transcribe with Sarvam Dictate"}
            </Button>
          </>
        ) : (
          /* Both Dictate outputs shown distinctly: raw transcript vs refined text */
          <div className="space-y-5">
            {output.degraded && (
              <div className="rounded-xl bg-warning-bg border border-[#f6dfb5] p-3.5 text-xs text-warning-ink flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Refinement fallback ({output.degradedReason ?? "degraded"}):</strong> Showing the raw speech transcript — please double-check punctuation and terminology before accepting.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Original raw transcript</Label>
              <div className="rounded-xl border border-border bg-ivory-soft p-3.5 text-sm text-ink-secondary leading-relaxed">
                {output.transcript || "—"}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="refined-edit">
                  {output.degraded ? "Editable transcript (fallback)" : "Finished text (editable)"}
                </Label>
                <button
                  type="button"
                  onClick={() => void copyText()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-violet-solid hover:underline cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <Textarea
                id="refined-edit"
                className="min-h-[130px]"
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
              />
              <p className="text-[11px] text-ink-muted">
                Model: {output.model}. Edit names or project terms before adding to your brief.
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5">
              <Button variant="secondary" onClick={resetAll}>
                Discard &amp; Re-record
              </Button>
              <Button
                onClick={() => acceptMut.mutate()}
                disabled={!editedText.trim() || acceptMut.isPending}
              >
                <CheckCircle2 className="h-4 w-4" />
                Accept &amp; Add to Brief
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
