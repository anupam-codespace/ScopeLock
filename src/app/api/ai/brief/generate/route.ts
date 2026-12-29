import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSarvamRoute } from "@/lib/sarvam/route-guard";
import { SarvamApiError } from "@/lib/sarvam/client";
import { generateStructuredBrief } from "@/lib/sarvam/llm";

const bodySchema = z.object({
  projectId: z.string().min(1).optional(),
  projectTitle: z.string().trim().min(1).max(200),
  projectType: z.string().trim().min(1).max(100),
  projectDescription: z.string().trim().max(2000),
  targetDueDate: z.string().optional(),
  includedRevisionRounds: z.number().int().min(0).max(20).optional(),
  rawNotes: z.array(z.string().max(8000)).max(20).default([]),
  reviewedTranscripts: z
    .array(z.object({ title: z.string().max(200), text: z.string().max(15000) }))
    .max(10)
    .default([]),
  references: z.array(z.string().max(500)).max(20).default([]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid brief generation payload.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const guard = await guardSarvamRoute(request, parsed.data.projectId, 10);
  if (!guard.ok) return guard.response;

  try {
    const result = await generateStructuredBrief(parsed.data);
    return NextResponse.json({
      model: result.model,
      draft: result.data,
      usage: result.usage ?? null,
    });
  } catch (err) {
    if (err instanceof SarvamApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not generate brief draft right now." }, { status: 500 });
  }
}
