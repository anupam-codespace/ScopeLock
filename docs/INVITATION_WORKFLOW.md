# Invitation Workflow

- **Create invitation:** `POST /api/invitations/create` (Zod-validated, session-verified) → `create_project_invitation` RPC (`owner_pro` only).
- **Token security:** Generates 24 random bytes via `pgcrypto`, stores **only SHA-256 hash**, revokes prior pending invites for the same project, expires in 7 days, returns raw token once to caller for shareable copyable link.
- **Accept invitation:** `POST /api/invitations/accept` → `accept_project_invitation` RPC verifies hash, `status = 'pending'`, expiry, and `lower(invited_email) = lower(auth.jwt() ->> 'email')`, then inserts `client` membership atomically.
- **No external email dependency:** Shareable invite links work immediately; SMTP setup remains optional for automated emails.
- **Access rule:** Pending invitations grant **zero** project read access.
