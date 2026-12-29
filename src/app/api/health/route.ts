import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  if (!configured) {
    return NextResponse.json(
      { ok: false, dataMode: mode, supabaseConfigured: false, schemaReady: false },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    // Lightweight 1-row GET check (HEAD can mask PGRST205 missing-table 404 in PostgREST).
    const { error, status } = await supabase.from("projects").select("id").limit(1);
    const schemaReady = !error && status >= 200 && status < 300;
    return NextResponse.json({
      ok: true,
      dataMode: mode,
      supabaseConfigured: true,
      schemaReady,
    });
  } catch {
    return NextResponse.json(
      { ok: false, dataMode: mode, supabaseConfigured: true, schemaReady: false },
      { status: 500 }
    );
  }
}
