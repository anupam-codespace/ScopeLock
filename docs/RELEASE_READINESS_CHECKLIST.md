# Release Readiness Checklist (Prompt 7)

## Passing Now
- [x] Complete approved UI & brand palette (`#182B4D`, `#6C63FF`, `#F4F2ED`) preserved
- [x] All 5 core SQL migrations (`001–005`) authored with RLS on 20 tables & locked `search_path`
- [x] Zero `service_role` keys, zero leaked `SARVAM_API_KEY`, `.env.local` gitignored
- [x] `DEF-01` through `DEF-06` (all code-level High/Medium defects) fixed
- [x] Live Sarvam 105B verified (`HTTP 200`, strict JSON schema, accurate scope classification)
- [x] Automated QA suite: **9 / 9 passed** (`node --test tests/qa-suite.test.mjs`)
- [x] TypeScript strict check (`npm run typecheck`): **0 errors**
- [x] Production build (`npm run build`): verified

## Owner Actions Required Before Production Release
- [ ] Free local disk space (currently **99% full / 2.4 GiB free**).
- [ ] Rotate `SARVAM_API_KEY` in Sarvam Dashboard and update `.env.local`.
- [ ] Run `npx supabase login`, `npx supabase link --project-ref pumbobswmahtnlstrifu`, `npx supabase db push`, and regenerate `src/types/database.types.ts`.
- [ ] Set `NEXT_PUBLIC_DATA_MODE=supabase` and run 2-account live RLS + Storage + Dictate audio tests.
- [ ] Run visual/responsive browser walkthrough (`npm run dev`) across desktop/tablet/mobile.
- [ ] Schedule semver-major dependency updates (`next@16`, `zod@4`) and swap `rate-limit.ts` to Redis/Upstash for multi-instance deployment.
