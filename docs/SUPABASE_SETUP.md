# Supabase Setup Guide

> **Connected Project Ref:** `pumbobswmahtnlstrifu`  
> **Project URL:** `https://pumbobswmahtnlstrifu.supabase.co`  
> **Reachability Verified:** `GET /auth/v1/health` returned `HTTP 200` (`GoTrue v2.200.0`).  
> **Schema Status:** `GET /rest/v1/projects` returned `HTTP 404` — migrations are authored locally and **not yet pushed** because the local Supabase CLI is not authenticated.

## Exact Owner Commands to Link & Push Migrations

Run these directly in your terminal (never paste your DB password into chat):

```bash
# 1. Authenticate Supabase CLI (opens browser)
npx supabase login

# 2. Link repository to existing ScopeLock project (enter DB password when prompted)
npx supabase link --project-ref pumbobswmahtnlstrifu

# 3. Inspect remote schema before applying anything
npx supabase db diff --linked

# 4. Push version-controlled migrations in order
npx supabase db push

# 5. Regenerate TypeScript database types from the live schema
npx supabase gen types typescript --project-id pumbobswmahtnlstrifu --schema public > src/types/database.types.ts
```

## Post-Push Checklist
1. Confirm redirect URLs in **Supabase Dashboard → Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000`
   - Additional Redirect URLs: `http://localhost:3000/auth/callback`, `http://127.0.0.1:3000/auth/callback`
2. Verify SMTP / Email provider settings if testing real confirmation & password-reset emails (default Supabase email has strict rate limits).
3. Flip `NEXT_PUBLIC_DATA_MODE=supabase` in `.env.local` once migrations and Auth settings are verified.
4. Check `GET http://localhost:3000/api/health` returns `{"ok":true,"supabaseConfigured":true,"schemaReady":true}`.

## Safe Recovery
- Never run `supabase db reset --linked` on a production or populated database.
- Forward-fix schema changes by creating a new timestamped migration under `supabase/migrations/`.
