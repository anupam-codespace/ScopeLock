# Storage Security Reference

## Private Buckets (`public = false`)
Defined in `supabase/migrations/20261229000300_storage_buckets.sql`:

| Bucket | Public | Size Limit | Allowed MIME Types |
|---|---|---|---|
| `project-references` | `false` | 25 MB | PDF, PNG, JPEG, WebP, SVG, plain text |
| `project-voice-notes` | `false` | 25 MB | WebM, MPEG/MP3, MP4, WAV, M4A, OGG |
| `project-deliverables` | `false` | 100 MB | PDF, ZIP, PNG, JPEG, WebP, SVG, MP4 |

## Object Path Convention
`<project_uuid>/<entity_or_random_uuid>/<safe_filename>`

- `public.storage_project_id(object_name)` parses only a strict UUID in segment 1 and returns `NULL` otherwise (preventing path confusion).
- `POST /api/storage/signed-url` validates bucket allowlist, rejects `..` and leading `/`, verifies active membership in `public.project_memberships`, and issues short-lived **300-second (5 min)** signed URLs.

## Storage RLS Rules
- `project-references`: active members read; active members upload/delete own (`owner = auth.uid()`).
- `project-voice-notes`: active members read; active members upload own.
- `project-deliverables`: active members download; **only `owner_pro`** uploads.

## Remaining Hardening Before Production
- Add server-side magic-byte inspection on uploads (MIME header alone can be spoofed).
- Serve SVG files with `Content-Disposition: attachment` or sanitize inline SVGs to mitigate XSS.
