# Rollback & Recovery Guide

## Vercel Application Rollback
1. Open **Vercel Dashboard → `scopelock` → Deployments** (or run `vercel ls`).
2. Pick the previous healthy production deployment → **Promote to Production** (or `vercel rollback <deployment-url>`).
3. Inspect runtime errors with `vercel inspect <deployment-url> --logs`.

## Supabase Recovery
- **Never** run `supabase db reset --linked` on production.
- Forward-fix schema issues with a new timestamped migration under `supabase/migrations/`.
- Inspect DB/Auth/API errors in **Supabase Dashboard → Logs** (Postgres, Auth, Storage, API Gateway).

## Sarvam AI Failures
- Verify `SARVAM_API_KEY` in **Vercel → Settings → Environment Variables → Production**.
- All Sarvam errors fail gracefully without blocking manual editing, human decisions, or baseline locking.
