# Notification & Audit Workflow

- **Notifications (`public.notifications`):** Recipient-scoped (`recipient_id = auth.uid()`), read/unread via `read_at`, linked directly to target project screen. Emitted atomically inside workflow RPCs (`approve_brief_version`, etc.).
- **Audit Events (`public.audit_events`):** Append-only immutable trail protected by `trg_audit_immutable` (blocks UPDATE & DELETE). Records real authenticated `actor_id`, `event_type`, `entity_type`, `entity_id`, concise summary, and timestamp.
- **Export:** Users can export project audit timelines as CSV and print/PDF locked baselines.
- **Realtime note:** Ready to attach Supabase Realtime channel subscription on `notifications` filtered by `recipient_id` once remote migrations are pushed.
