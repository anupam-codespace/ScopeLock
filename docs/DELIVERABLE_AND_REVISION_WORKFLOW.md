# Deliverable & Revision Workflow

- **Storage:** Private buckets (`project-references`, `project-voice-notes`, `project-deliverables`) with MIME allowlists, size limits, and `<project_uuid>/` membership RLS.
- **Signed URLs:** `POST /api/storage/signed-url` verifies bucket allowlist, blocks path traversal, verifies active membership, and issues 300-second signed URLs.
- **Versions:** `deliverable_versions` preserves sequential uploads (`v1`, `v2`, ...); only `owner_pro` can create/upload deliverables.
- **Feedback vs. Revisions:** `feedback_items` enforces via CHECK constraint that `correction` has `round_number IS NULL` (never burns included rounds) while `included_revision` requires `round_number >= 1`.
- **Escalation:** Pro can escalate feedback into a separate Change Request with pre-filled context (never automatically turns into paid scope).
