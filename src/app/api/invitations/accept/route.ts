import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  token: z.string().trim().min(8).max(256),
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
    return NextResponse.json({ error: "Invalid invitation token." }, { status: 400 });
  }

  // Calls SECURITY DEFINER RPC (checks token hash, expiry, pending status, and JWT email match)
  const { data, error } = await supabase.rpc("accept_project_invitation", {
    p_raw_token: parsed.data.token,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: "Invitation could not be accepted. Check the link and signed-in email." },
      { status: 400 }
    );
  }

  return NextResponse.json({ projectId: data });
}
