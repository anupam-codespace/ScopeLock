import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSarvamConfigured } from "@/lib/sarvam/client";
import { checkRateLimit } from "@/lib/sarvam/rate-limit";

export async function guardSarvamRoute(
  request: Request,
  projectId?: string,
  maxPerMin = 15
): Promise<{ ok: true; actorId: string } | { ok: false; response: NextResponse }> {
  if (!isSarvamConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sarvam AI is not configured on the server. Set SARVAM_API_KEY in .env.local." },
        { status: 503 }
      ),
    };
  }

  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";
  let actorId = "local-preview";

  if (dataMode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
      };
    }
    actorId = user.id;

    if (projectId) {
      const { data: member } = await supabase
        .from("project_memberships")
        .select("id")
        .eq("project_id", projectId)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();
      if (!member) {
        return {
          ok: false,
          response: NextResponse.json({ error: "Project access denied." }, { status: 403 }),
        };
      }
    }
  } else {
    // Local preview mode: allow same-origin requests only so key isn't exposed as an open proxy.
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return {
            ok: false,
            response: NextResponse.json({ error: "Cross-origin AI request blocked." }, { status: 403 }),
          };
        }
      } catch {
        return {
          ok: false,
          response: NextResponse.json({ error: "Invalid origin header." }, { status: 403 }),
        };
      }
    }
  }

  const limit = checkRateLimit(`${actorId}:${new URL(request.url).pathname}`, maxPerMin);
  if (!limit.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many AI requests right now. Please wait a moment and retry." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      ),
    };
  }

  return { ok: true, actorId };
}
