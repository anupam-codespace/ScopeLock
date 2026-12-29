# Sarvam AI Integration (Prompt 6)

Only the **two approved Sarvam integrations** are implemented — no OpenAI, Gemini, Claude, Saaras, Translate, Vision, or TTS.

## Integration A — Sarvam Dictate
- **Clip endpoint:** `POST https://api.sarvam.ai/v2/dictate` (no trailing slash), `multipart/form-data` with `file` (`<= 30s`, `<= 10,000,000 bytes`) and optional `language_code` (never empty string).
- **Long-audio job endpoint:** `POST https://api.sarvam.ai/v2/dictate/jobs` (up to `1 hour` / `100 MB`), polled via `GET /v2/dictate/jobs/{job_id}` at `>= 5s` interval.
- **Cleanup:** `DELETE /v2/dictate/jobs/{job_id}` runs automatically on job completion/failure (`src/app/api/ai/dictate/jobs/[jobId]/route.ts`).
- **Degraded handling:** Both `transcript` (raw) and `text` (refined) are shown distinctly in `brief/record/page.tsx`. When `degraded` is present, the fallback notice is displayed explicitly.

## Integration B — Sarvam 105B
- **Endpoint:** `POST https://api.sarvam.ai/v2/chat/completions`
- **Model ID:** `sarvam-105b` (strict `response_format: { type: "json_schema", strict: true }`, `max_tokens: 4096` for reasoning headroom).
- **Server Routes:**
  1. `POST /api/ai/brief/generate` — Structured Brief Generation (marks `user_fact` / `ai_suggestion` / `unconfirmed_assumption`; never invents missing values).
  2. `POST /api/ai/brief/check` — Requirement Checker (detects missing info, ambiguity, real contradictions; one-click handoff to Clarifications).
  3. `POST /api/ai/scope/compare` — Scope Intelligence returning `potentially_included` | `potentially_additional` | `requires_clarification`, matched refs, impact areas, missing info, and editable `suggested_professional_response`.

## Verified Live Connectivity
- `POST https://api.sarvam.ai/v2/chat/completions` (`model: "sarvam-105b"`, strict `json_schema`) verified live with **HTTP 200** (`{"ok":true}`) using the server-side `SARVAM_API_KEY`.
