import { NextResponse } from "next/server";
import { guardSarvamRoute } from "@/lib/sarvam/route-guard";
import { SarvamApiError } from "@/lib/sarvam/client";
import { deleteDictateJob, getDictateJob } from "@/lib/sarvam/dictate";

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const projectId = new URL(request.url).searchParams.get("projectId") ?? undefined;
  const guard = await guardSarvamRoute(request, projectId, 30);
  if (!guard.ok) return guard.response;

  try {
    const job = await getDictateJob(jobId);

    if (job.job_state === "Completed" && job.result) {
      // Privacy lifecycle: delete remote Dictate job immediately after retrieving results.
      await deleteDictateJob(jobId);
      return NextResponse.json({
        jobId: job.job_id,
        jobState: "Completed",
        cleanedUp: true,
        transcript: job.result.transcript,
        text: job.result.text,
        model: job.result.model ?? "sarvam-dictate",
        degraded: Boolean(job.result.degraded),
        degradedReason: typeof job.result.degraded === "string" ? job.result.degraded : null,
      });
    }

    if (job.job_state === "Failed") {
      await deleteDictateJob(jobId);
      return NextResponse.json({
        jobId: job.job_id,
        jobState: "Failed",
        error: "Transcription job failed on Sarvam. Please retry with a clearer recording.",
      });
    }

    return NextResponse.json({
      jobId: job.job_id,
      jobState: job.job_state,
    });
  } catch (err) {
    if (err instanceof SarvamApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not check transcription status." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const guard = await guardSarvamRoute(request, undefined, 20);
  if (!guard.ok) return guard.response;

  await deleteDictateJob(jobId);
  return NextResponse.json({ deleted: true });
}
