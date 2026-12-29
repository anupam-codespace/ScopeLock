import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  projectId: z.string().uuid(),
  email: z.string().email(),
  name: z.string().trim().min(2).max(120),
  firstStep: z.enum(["submit_brief", "review_brief"]).default("submit_brief"),
  note: z.string().trim().max(400).optional(),
});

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
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("create_project_invitation", {
    p_project_id: parsed.data.projectId,
    p_email: parsed.data.email,
    p_name: parsed.data.name,
    p_first_step: parsed.data.firstStep,
    p_note: parsed.data.note || undefined,
  });

  if (error || !data || data.length === 0) {
    return NextResponse.json(
      { error: "Unable to create invitation. Confirm you own this project." },
      { status: 403 }
    );
  }

  const row = data[0]!;
  return NextResponse.json({
    invitationId: row.invitation_id,
    rawToken: row.raw_token,
    expiresAt: row.expires_at,
  }, { status: 201 });
}
