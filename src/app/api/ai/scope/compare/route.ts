import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSarvamRoute } from "@/lib/sarvam/route-guard";
import { SarvamApiError } from "@/lib/sarvam/client";
import { compareScopeRequest } from "@/lib/sarvam/llm";

const bodySchema = z.object({
  projectId: z.string().min(1).optional(),
  projectTitle: z.string().trim().min(1).max(200),
  baselineVersionLabel: z.string().min(1).max(30),
  baselineSummary: z.string().max(4000),
  baselineRequirements: z
    .array(
      z.object({
        id: z.string().max(40),
        title: z.string().max(200),
        description: z.string().max(3000),
        quantity: z.string().max(100).optional(),
        formatSpec: z.string().max(200).optional(),
      })
    )
    .max(60),
  baselineExclusions: z.array(z.string().max(500)).max(40).default([]),
  includedRevisionRounds: z.number().int().min(0).max(20).default(2),
  requestCode: z.string().max(30),
  requestTitle: z.string().max(200),
  requestDescription: z.string().max(4000),
  requestContext: z.string().max(1000).optional(),
  requestedDueDate: z.string().optional(),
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
      { error: "Invalid scope comparison payload." },
      { status: 400 }
    );
  }

  const guard = await guardSarvamRoute(request, parsed.data.projectId, 12);
  if (!guard.ok) return guard.response;

  try {
    const result = await compareScopeRequest(parsed.data);
    return NextResponse.json({
      model: result.model,
      assessment: result.data,
      usage: result.usage ?? null,
    });
  } catch (err) {
    if (err instanceof SarvamApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not run scope comparison right now." }, { status: 500 });
  }
}
