# Production Smoke Test Report

- **Target:** `https://scopelock-five.vercel.app`
- **Date:** 2026-12-29

| Check | Result |
|---|---|
| `GET /` | **HTTP 200** · `X-Frame: DENY` · `X-CTO: nosniff` · `HSTS: True` · `X-Powered-By: None` |
| `GET /dashboard` | **HTTP 200** · security headers verified |
| `GET /projects` | **HTTP 200** · security headers verified |
| `GET /projects/proj-brand-refresh` | **HTTP 200** · security headers verified |
| `GET /projects/proj-brand-refresh/requests/cr-kb-01` | **HTTP 200** · security headers verified |
| `GET /projects/proj-brand-refresh/brief/record` | **HTTP 200** · security headers verified |
| `GET /api/health` | **HTTP 200** (bug found: `HEAD` masked `PGRST205` as `schemaReady:true`; fixed to `select("id").limit(1)` and redeployed) |
| `POST /api/ai/scope/compare` (live prod Sarvam 105B) | **HTTP 200** · `model: sarvam-105b` · `potentially_additional` |

**Not executed live on production:** browser screenshot QA (`DevToolsActivePort` unavailable), live Sarvam Dictate audio upload, and multi-account Supabase RLS tests (pending `supabase db push`).
