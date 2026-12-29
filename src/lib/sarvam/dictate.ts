import { sarvamFetch, SarvamApiError } from "@/lib/sarvam/client";
import {
  DictateJobResponseSchema,
  DictateResultSchema,
  type DictateJobResponse,
  type DictateResult,
} from "@/lib/sarvam/schemas";

/**
 * Official Sarvam Dictate v2 limits (per docs.sarvam.ai):
 * - Clip route (`POST /v2/dictate`, NO trailing slash): <= 30 seconds, <= 10,000,000 bytes
 * - Job route (`POST /v2/dictate/jobs`): <= 1 hour (3600s), ~100 MB upload guidance
 * - Job retention: 7 days; explicitly DELETE once retrieved for privacy.
 */
export const DICTATE_CLIP_MAX_BYTES = 10_000_000;
export const DICTATE_CLIP_MAX_SECONDS = 30;
export const DICTATE_JOB_MAX_BYTES = 100 * 1024 * 1024;
export const DICTATE_JOB_MAX_SECONDS = 3600;

function buildDictateFormData(file: File, languageCode?: string): FormData {
  const form = new FormData();
  form.append("file", file, file.name || "recording.webm");
  // Official docs: never pass empty string for language_code (returns 400).
  const trimmedLang = languageCode?.trim();
  if (trimmedLang && trimmedLang !== "auto") {
    form.append("language_code", trimmedLang);
  }
  return form;
}

export async function transcribeDictateClip(
  file: File,
  languageCode?: string
): Promise<DictateResult> {
  if (file.size > DICTATE_CLIP_MAX_BYTES) {
    throw new SarvamApiError(
      400,
      "Clip exceeds 10 MB limit for instant transcription. Use a shorter clip or job processing."
    );
  }
  const response = await sarvamFetch(
    "/v2/dictate",
    {
      method: "POST",
      body: buildDictateFormData(file, languageCode),
    },
    { timeoutMs: 45_000, maxRetries: 1 }
  );
  const raw = await response.json();
  const parsed = DictateResultSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SarvamApiError(502, "Unexpected response format from Sarvam Dictate.");
  }
  return parsed.data;
}

export async function createDictateJob(
  file: File,
  languageCode?: string
): Promise<DictateJobResponse> {
  if (file.size > DICTATE_JOB_MAX_BYTES) {
    throw new SarvamApiError(
      400,
      "Audio file exceeds the 100 MB upload limit. Please compress or split the recording."
    );
  }
  const response = await sarvamFetch(
    "/v2/dictate/jobs",
    {
      method: "POST",
      body: buildDictateFormData(file, languageCode),
    },
    { timeoutMs: 60_000, maxRetries: 1 }
  );
  const raw = await response.json();
  const parsed = DictateJobResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SarvamApiError(502, "Unexpected job response from Sarvam Dictate.");
  }
  return parsed.data;
}

export async function getDictateJob(jobId: string): Promise<DictateJobResponse> {
  if (!/^[A-Za-z0-9_-]{4,128}$/.test(jobId)) {
    throw new SarvamApiError(400, "Invalid Dictate job ID.");
  }
  const response = await sarvamFetch(
    `/v2/dictate/jobs/${encodeURIComponent(jobId)}`,
    { method: "GET" },
    { timeoutMs: 20_000, maxRetries: 1 }
  );
  const raw = await response.json();
  const parsed = DictateJobResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SarvamApiError(502, "Unexpected job status format from Sarvam Dictate.");
  }
  return parsed.data;
}

export async function deleteDictateJob(jobId: string): Promise<void> {
  if (!/^[A-Za-z0-9_-]{4,128}$/.test(jobId)) return;
  try {
    await sarvamFetch(
      `/v2/dictate/jobs/${encodeURIComponent(jobId)}`,
      { method: "DELETE" },
      { timeoutMs: 15_000, maxRetries: 0 }
    );
  } catch {
    // Best-effort privacy cleanup; 7-day automatic retention still applies on Sarvam side.
  }
}
