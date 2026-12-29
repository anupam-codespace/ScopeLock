import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getInitials } from "@/lib/utils";

const createProjectBodySchema = z.object({
  title: z.string().trim().min(3).max(120),
  projectType: z.string().trim().min(2).max(60),
  description: z.string().trim().max(1000).default(""),
  targetDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  includedRevisionRounds: z.number().int().min(0).max(20).default(2),
  briefOwner: z.enum(["client", "pro", "collaborative"]).default("collaborative"),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Unable to load projects." }, { status: 500 });
  }
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = createProjectBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      // Identity always comes from verified session, never client payload
      owner_id: user.id,
      title: parsed.data.title,
      project_type: parsed.data.projectType,
      description: parsed.data.description,
      cover_initials: getInitials(parsed.data.title),
      target_due_date: parsed.data.targetDueDate ?? null,
      included_revision_rounds: parsed.data.includedRevisionRounds,
      brief_owner: parsed.data.briefOwner,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Unable to create project." }, { status: 500 });
  }
  return NextResponse.json({ project: data }, { status: 201 });
}
