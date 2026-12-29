# Production Environment Variables (Names Only — Never Values)

| Variable | Environments | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Development (add Preview in UI) | Public Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production, Development (add Preview in UI) | Public publishable key protected by RLS |
| `NEXT_PUBLIC_DATA_MODE` | Production, Development | `"mock"` until migrations `001–005` are pushed, then `"supabase"` |
| `SARVAM_API_KEY` | **Production ONLY** | Server-side secret; never `NEXT_PUBLIC_`, never on untrusted previews |

No `service_role` key, no Supabase secret key, and no DB password are stored in Vercel or in this repository.
