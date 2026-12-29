# AI Security, Privacy & Guardrails

- **Credential isolation:** `SARVAM_API_KEY` lives strictly in gitignored `.env.local` (never `NEXT_PUBLIC_`, never logged, never returned to browsers, never in `.env.example`).
- **Recommendation:** Because the key was shared inside chat during setup, **rotate the key in the Sarvam Dashboard** after completing testing and update `.env.local` directly.
- **Auth header:** Official `api-subscription-key` header injected only inside server-side `src/lib/sarvam/client.ts`.
- **Error redaction:** Any `sk_*` token accidentally echoed by an upstream error body is scrubbed (`[REDACTED]`) before returning.
- **Authorization:** `guardSarvamRoute()` verifies `supabase.auth.getUser()` + active `project_memberships` in `supabase` mode, and enforces same-origin checks + sliding-window rate limits in both modes.
- **Schema validation:** Every Sarvam response is parsed and validated with strict Zod schemas before reaching the client.
- **Human control:** AI never approves briefs, rejects requests, alters locked baselines, or quotes prices.
- **Audio privacy:** Dictate jobs are explicitly deleted immediately after retrieval; 7-day Sarvam retention acts as fallback.
- **Additive DB migration:** `supabase/migrations/20261229000500_ai_usage_and_dictate.sql` tracks usage metadata only (no keys, no raw audio).
