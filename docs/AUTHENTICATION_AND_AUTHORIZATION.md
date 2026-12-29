# Authentication & Authorization Architecture

## Authentication (Supabase SSR)
- Browser client: `src/lib/supabase/client.ts` (`@supabase/ssr`, publishable key only).
- Server client: `src/lib/supabase/server.ts` (cookie-backed verified session for RSC & Route Handlers).
- Middleware: `src/middleware.ts` → `src/lib/supabase/middleware.ts` refreshes tokens and calls `supabase.auth.getUser()` (never trusts `getSession()` alone).
- PKCE Callback: `src/app/auth/callback/route.ts` exchanges `?code=` for session and enforces same-origin relative redirects.
- Profile Provisioning: `handle_new_auth_user()` database trigger creates `public.profiles` automatically on signup (`auth.users` insert).

## Authorization (Membership-Based)
- Identity is always derived from verified `auth.uid()` / `supabase.auth.getUser()`.
- Project permissions derive strictly from `public.project_memberships` where `status = 'active'`.
- `owner_pro` membership is auto-created by `trg_project_owner_membership` when a project is inserted with `owner_id = auth.uid()`.
- Pending invitations (`project_invitations`) grant **zero** project read/write access.
- Invitation acceptance runs via `accept_project_invitation(p_raw_token)` (`SECURITY DEFINER` with locked `search_path`), verifying SHA-256 token hash, `status = 'pending'`, `expires_at >= now()`, and `lower(invited_email) = lower(auth.jwt() ->> 'email')`.
- No service-role key is used anywhere in the codebase.

## Remaining Manual Auth Configuration
- Configure Site URL & Redirect URLs in Supabase Dashboard.
- Configure custom SMTP provider before relying on production email delivery.
- Flip `NEXT_PUBLIC_DATA_MODE=supabase` in `.env.local` once migrations are pushed.
