# Vercel Configuration

- **Config file:** `vercel.json` (`framework: "nextjs"`, `installCommand: "npm ci"`, `buildCommand: "npm run build"`).
- **Project:** `anupam-sahas-projects/scopelock` linked to `https://github.com/anupam-codespace/ScopeLock`.
- **Production Alias:** `https://scopelock-five.vercel.app`
- **Security Headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, `Permissions-Policy: microphone=(self), camera=(), geolocation=()`, `poweredByHeader: false`.
- **Preview note:** Public Supabase env vars should also be added for `preview` target in Vercel Dashboard (non-interactive CLI skipped `preview` without branch name). `SARVAM_API_KEY` is intentionally scoped to **`production` only**.
