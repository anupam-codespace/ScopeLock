# Production Security Checklist

- [x] HTTPS enforced on `https://scopelock-five.vercel.app`
- [x] `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `Referrer-Policy`, `Permissions-Policy` verified live
- [x] `X-Powered-By` disabled (`None`)
- [x] `.env.local` & `.vercel` gitignored and never committed
- [x] Zero `service_role` keys, zero `NEXT_PUBLIC_SARVAM_API_KEY`, zero leaked `sk_*` tokens
- [x] `SARVAM_API_KEY` scoped to Vercel **Production** only (not previews)
- [x] `safeHttpUrl()` XSS link guard & prompt-injection fencing + citation allowlist verified
- [x] `/api/health` false-positive `HEAD` bug fixed to `select("id").limit(1)`
- [ ] Owner: Rotate `SARVAM_API_KEY` (previously pasted in chat during Prompt 6)
- [ ] Owner: Push Supabase migrations `001–005` & run live 3-account RLS + Storage tests
- [ ] Owner: Plan semver-major upgrades (`next@16`, `zod@4`) and distributed rate limiter (Redis/Upstash)
