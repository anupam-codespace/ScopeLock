import { NextResponse } from "next/server";
import { guardSarvamRoute } from "@/lib/sarvam/route-guard";
import { SarvamApiError } from "@/lib/sarvam/client";
import {
  createDictateJob,
  DICTATE_CLIP_MAX_BYTES,
  DICTATE_CLIP_MAX_SECONDS,
  DICTATE_JOB_MAX_BYTES,
  DICTATE_JOB_MAX_SECONDS,
  transcribeDictateClip,
} from "@/lib/sarvam/dictate";

const ALLOWED_AUDIO_PREFIXES = [
  "audio/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/opus",
  "audio/flac",
  "audio/aac",
  "video/webm", // Chrome MediaRecorder sometimes tags audio-only webm as video/webm
];

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data upload." }, { status: 400 });
  }

  const projectId = String(formData.get("projectId") ?? "").trim() || undefined;
  const guard = await guardSarvamRoute(request, projectId, 10);
  if (!guard.ok) return guard.response;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Please provide a non-empty audio file." }, { status: 400 });
  }

  const mimeOk =
    !file.type ||
    ALLOWED_AUDIO_PREFIXES.some((prefix) => file.type.toLowerCase().startsWith(prefix));
  if (!mimeOk) {
    return NextResponse.json(
      { error: "Unsupported audio format. Use WebM, MP3, WAV, M4A, OGG, Opus, AAC, or FLAC." },
      { status: 400 }
    );
  }

  const durationSecRaw = Number(formData.get("durationSec") ?? "0");
  const durationSec = Number.isFinite(durationSecRaw) ? durationSecRaw : 0;
  const languageCode = String(formData.get("languageCode") ?? "").trim() || undefined;

  if (durationSec > DICTATE_JOB_MAX_SECONDS) {
    return NextResponse.json(
      { error: "Recordings longer than 1 hour cannot be processed. Please split into shorter parts." },
      { status: 400 }
    );
  }

  if (file.size > DICTATE_JOB_MAX_BYTES) {
    return NextResponse.json(
      { error: "Audio exceeds the 100 MB limit. Please record a shorter clip or compress the file." },
      { status: 400 }
    );
  }

  try {
    // Route <= 30s & <= 10 MB to synchronous clip endpoint; longer recordings use async jobs.
    const useClip =
      file.size <= DICTATE_CLIP_MAX_BYTES &&
      (durationSec === 0 || durationSec <= DICTATE_CLIP_MAX_SECONDS);

    if (useClip) {
      const result = await transcribeDictateClip(file, languageCode);
      return NextResponse.json({
        mode: "clip",
        transcript: result.transcript,
        text: result.text,
        model: result.model ?? "sarvam-dictate",
        degraded: Boolean(result.degraded),
        degradedReason: typeof result.degraded === "string" ? result.degraded : null,
      });
    }

    const job = await createDictateJob(file, languageCode);
    return NextResponse.json(
      {
        mode: "job",
        jobId: job.job_id,
        jobState: job.job_state,
        expiresAt: job.expires_at ?? null,
      },
      { status: 202 }
    );
  } catch (err) {
    if (err instanceof SarvamApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status >= 400 && err.status < 600 ? err.status : 502 });
    }
    return NextResponse.json({ error: "Transcription could not complete. Please retry." }, { status: 500 });
  }
}
