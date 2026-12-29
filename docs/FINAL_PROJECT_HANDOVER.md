# Final Project Handover — ScopeLock

- **Production URL:** https://scopelock-five.vercel.app
- **GitHub Repository:** https://github.com/anupam-codespace/ScopeLock (`main`)
- **Vercel Project:** `anupam-sahas-projects/scopelock`
- **Supabase Project Ref:** `pumbobswmahtnlstrifu`
- **Release Date:** 2026-12-29
- **Status:** Live on Vercel HTTPS with real Sarvam 105B active; `NEXT_PUBLIC_DATA_MODE=mock` until owner completes Supabase migration push.

## Owner Handover Steps
1. **Free local disk space** (disk reported 99% full / 2.4 GiB free).
2. **Rotate `SARVAM_API_KEY`** in Sarvam Dashboard, then update Vercel Production env var + `.env.local`.
3. **Push Supabase migrations `001–005`:**
   `npx supabase login && npx supabase link --project-ref pumbobswmahtnlstrifu && npx supabase db push`
4. **Regenerate types & enable live mode:**
   `npx supabase gen types typescript --project-id pumbobswmahtnlstrifu --schema public > src/types/database.types.ts`
   Set `NEXT_PUBLIC_DATA_MODE=supabase` in Vercel Production and redeploy.
5. **Configure Supabase Auth redirects** for `https://scopelock-five.vercel.app/auth/callback` and test with separate Pro / Client / unrelated accounts.
6. **Optional custom domain:** Add in Vercel → Domains, configure DNS, update Supabase Site URL & Redirect URLs.
7. **Follow-up hardening:** Upgrade `next@16` & `zod@4`, add Redis/Upstash rate limiting, configure custom SMTP, and wire direct binary Storage uploads in `supabase-services.ts`.
