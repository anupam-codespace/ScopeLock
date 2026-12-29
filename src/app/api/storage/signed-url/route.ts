import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_BUCKETS = [
  "project-references",
  "project-voice-notes",
  "project-deliverables",
] as const;

const requestSchema = z.object({
  bucket: z.enum(ALLOWED_BUCKETS),
  path: z.string().trim().min(5).max(512),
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
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid storage request." }, { status: 400 });
  }

  const { bucket, path } = parsed.data;

  // Reject path traversal and enforce <project_uuid>/ prefix
  const projectId = path.split("/")[0] ?? "";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId);
  if (path.includes("..") || path.startsWith("/") || !isUuid) {
    return NextResponse.json({ error: "Invalid storage path." }, { status: 400 });
  }

  // Verify active project membership before issuing signed URL
  const { data: membership } = await supabase
    .from("project_memberships")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  // Short-lived 5-minute signed URL
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 300);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "File unavailable." }, { status: 404 });
  }

  return NextResponse.json({ signedUrl: data.signedUrl, expiresIn: 300 });
}
