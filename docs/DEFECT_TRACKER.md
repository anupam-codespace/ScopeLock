# Defect Tracker (Prompt 7)

| ID | Severity | Area | Root Cause | Status |
|---|---|---|---|---|
| `DEF-01` | **High** | Deliverable & Final Delivery links | External URLs rendered without `http:/https:` allowlist (`javascript:` XSS risk) | **Fixed** (`safeHttpUrl` + `rel="noopener noreferrer"`) |
| `DEF-02` | **High** | `supabaseDeliverableService.submitFeedback` | Hardcoded `deliverable_version_number: 1` | **Fixed** (queries latest version number) |
| `DEF-03` | **High** | `supabaseProjectService.getWorkspace` | Missing `scope_assessments` query (Pro reviews lost on reload) | **Fixed** (fetches & maps `scope_assessments`) |
| `DEF-04` | **High** | `src/lib/sarvam/llm.ts` | Missing prompt-injection delimiter & model citation ID allowlist | **Fixed** (`<untrusted_user_data>` + ID filtering) |
| `DEF-05` | **High** | `brief/page.tsx` & `requests/[reqId]/page.tsx` | Live mode exposed mock `"Refresh Preview"` and mock brief-structure call | **Fixed** (gated to `IS_MOCK_MODE`, routes cleanly to live 105B editor) |
| `DEF-06` | **Medium** | `brief/record/page.tsx` | Object URL blob not revoked on reset/unmount | **Fixed** (`URL.revokeObjectURL` cleanup effect) |
| `DEF-07` | **Medium** | `next.config.ts` / `.next` cache | Corrupted cache + disk 99% full (`ENOSPC`) | **Mitigated** (cleaned `.next`; owner should free disk space) |
| `DEF-08` | **Medium** | Dependencies (`npm audit --omit=dev`) | `next` (mod), `postcss` (high, transitive), `zod` (high) — semver-major fixes | **Open** (schedule Next 16 + Zod 4 upgrade) |
| `DEF-09` | **Medium** | Secrets hygiene | `SARVAM_API_KEY` was pasted in chat during Prompt 6 | **Open** (owner must rotate key in Sarvam Dashboard) |
| `DEF-10` | **Low** | `src/services/supabase-services.ts` | Binary Storage `.upload()` hookup & anonymous invite token preview route pending | **Open** (post-migration push) |
