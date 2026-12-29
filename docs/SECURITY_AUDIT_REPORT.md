# Security Audit Report (Prompt 7)

## Findings & Fixes Applied
- **`DEF-01` [High — FIXED]:** External deliverable URLs and final handover links could accept `javascript:`/`data:` URIs. Added `safeHttpUrl()` (`src/lib/utils.ts`) restricting links strictly to `http:`/`https:`, applied in `deliverables/[delivId]/page.tsx` and `delivery/page.tsx`, upgraded to `rel="noopener noreferrer"`.
- **`DEF-04` [High — FIXED]:** Sarvam 105B user inputs lacked explicit prompt-injection delimiters, and hallucinated requirement IDs were not stripped. Added `<untrusted_user_data>` fencing and baseline-ID allowlist filtering on `requirement_reference`, `matched_requirement_refs`, and `potentially_changed_refs` (`src/lib/sarvam/llm.ts`).
- **SQL Static Audit (PASS):** Automated test confirmed RLS enabled on all 20 `public` tables (`migrations 001–005`), zero `USING (true)` policies, and `SET search_path = public, pg_temp` on every `SECURITY DEFINER` function.
- **Secret Management (PASS):** No `service_role` key, no `NEXT_PUBLIC_SARVAM_API_KEY`, `.env.local` gitignored, `sk_*` scrubbed from upstream error bodies.

## Open Security Items
- **`DEF-08` [Medium — Open]:** `npm audit --omit=dev` reports `next` (moderate), `postcss` (high, transitive via `next`), and `zod` (high). Plan dedicated Next 16 + Zod 4 migration after freeing disk space.
- **Rotate `SARVAM_API_KEY`:** Because the key was pasted in chat during Prompt 6, rotate it in the Sarvam Dashboard.
- **Live multi-account RLS test:** Pending `npx supabase login && npx supabase db push`.
- **Distributed rate limiter:** Current `rate-limit.ts` uses in-memory `Map` (swap to Redis/Upstash for multi-instance production).
