import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/projects",
  "/clients",
  "/deadlines",
  "/notifications",
  "/settings",
  "/onboarding",
];

export async function updateSupabaseSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";

  let response = NextResponse.next({ request });

  if (!url || !key) {
    return response;
  }

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always verify session on the server with getUser() (never trust getSession() alone)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Enforce protected-route redirects when running against live Supabase backend.
  // While NEXT_PUBLIC_DATA_MODE="mock" (before migrations are pushed), keep preview navigable.
  if (dataMode === "supabase") {
    const isProtected = PROTECTED_PREFIXES.some((prefix) =>
      request.nextUrl.pathname.startsWith(prefix)
    );
    if (isProtected && !user) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/auth/sign-in";
      signInUrl.searchParams.set("next", request.nextUrl.pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return response;
}
