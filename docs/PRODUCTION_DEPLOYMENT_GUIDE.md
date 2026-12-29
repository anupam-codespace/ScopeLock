# Production Deployment Guide

- **Release Date:** 2026-12-29
- **Production URL:** https://scopelock-five.vercel.app
- **Vercel Project:** `anupam-sahas-projects/scopelock`
- **GitHub Repository:** https://github.com/anupam-codespace/ScopeLock (`main`)
- **Supabase Project Ref:** `pumbobswmahtnlstrifu`
- **Active Data Mode:** `NEXT_PUBLIC_DATA_MODE=mock` (keeps full interactive UI live until owner pushes Supabase migrations `001–005`)
- **Live AI Status:** **Sarvam 105B** verified live through production (`POST /api/ai/scope/compare` → `HTTP 200`)

## Deploy / Redeploy
```bash
vercel deploy --prod --yes
```

## Switch Production to Live Supabase Backend
1. Authenticate Supabase CLI and push migrations `001–005`:
   ```bash
   npx supabase login
   npx supabase link --project-ref pumbobswmahtnlstrifu
   npx supabase db push
   npx supabase gen types typescript --project-id pumbobswmahtnlstrifu --schema public > src/types/database.types.ts
   ```
2. Update Supabase Auth URLs (**Authentication → URL Configuration**):
   - Site URL: `https://scopelock-five.vercel.app`
   - Redirect URLs: `https://scopelock-five.vercel.app/auth/callback`, `http://localhost:3000/auth/callback`
3. Update `NEXT_PUBLIC_DATA_MODE` to `supabase` in Vercel Production env vars and redeploy.
4. Confirm `GET https://scopelock-five.vercel.app/api/health` returns `"schemaReady": true`.
