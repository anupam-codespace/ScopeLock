# Environment Configuration

## Files
- `.env.local` — local environment values (**gitignored** via `.env*` in `.gitignore`).
- `.env.example` — committed safe template with placeholder values.

## Variables
| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Project API URL (`https://pumbobswmahtnlstrifu.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (RLS-protected) | Supabase publishable key (`sb_publishable_...`) |
| `NEXT_PUBLIC_APP_URL` | Public/Server | Base origin for Auth callback redirects (`http://localhost:3000`) |
| `NEXT_PUBLIC_DATA_MODE` | Public | `"mock"` (default until migrations are pushed) or `"supabase"` |

## Security Rules
- **No secret / service-role key** is configured, requested, or used in browser or server code.
- **No database password** is stored in `.env.local`, code, or docs (enter directly in terminal during `supabase link` / `db push`).
- **No Sarvam API keys** are configured in Prompt 4 (deferred to Prompt 5).
- Verify `.env.local` stays untracked with `git status`.
