import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSarvamRoute } from "@/lib/sarvam/route-guard";
import { SarvamApiError } from "@/lib/sarvam/client";
import { checkBriefRequirements } from "@/lib/sarvam/llm";

const bodySchema = z.object({
  projectId: z.string().min(1).optional(),
  projectTitle: z.string().trim().min(1).max(200),
  summary: z.string().max(4000),
  requirements: z
    .array(
      z.object({
        id: z.string().max(40),
        category: z.string().max(40),
        title: z.string().max(200),
        description: z.string().max(3000),
        quantity: z.string().max(100).optional(),
        formatSpec: z.string().max(200).optional(),
      })
    )
    .max(60),
  exclusions: z.array(z.string().max(500)).max(40).default([]),
  targetDueDate: z.string().optional(),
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
      { error: "Invalid requirement checker payload." },
      { status: 400 }
    );
  }

  const guard = await guardSarvamRoute(request, parsed.data.projectId, 12);
  if (!guard.ok) return guard.response;

  try {
    const result = await checkBriefRequirements(parsed.data);
    return NextResponse.json({
      model: result.model,
      check: result.data,
      usage: result.usage ?? null,
    });
  } catch (err) {
    if (err instanceof SarvamApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not check requirements right now." }, { status: 500 });
  }
}
