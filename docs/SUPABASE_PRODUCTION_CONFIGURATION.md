# Supabase Production Configuration

- **Project Ref:** `pumbobswmahtnlstrifu`
- **API URL:** `https://pumbobswmahtnlstrifu.supabase.co`
- **Auth Health Check:** `GET /auth/v1/health` → `HTTP 200` (`GoTrue v2.200.0`).
- **Schema Status:** `GET /rest/v1/projects?select=id&limit=1` → `HTTP 404` (`PGRST205: Could not find the table 'public.projects' in the schema cache`).
- **Pending Owner Action:** Run `npx supabase login && npx supabase link --project-ref pumbobswmahtnlstrifu && npx supabase db push` to apply `supabase/migrations/20261229000100..00500.sql`.
- **Auth Redirect URLs to Add:**
  - `https://scopelock-five.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`
  - `http://127.0.0.1:3000/auth/callback`
- **SMTP:** Optional custom SMTP required for reliable high-volume production invitation/reset emails (not yet configured).
