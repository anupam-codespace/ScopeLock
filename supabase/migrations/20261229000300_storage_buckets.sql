-- ScopeLock Private Storage Buckets & Membership-Based Policies (Migration 003)
-- Storage object key convention: <project_id>/<entity_or_uuid>/<safe_filename>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'project-references',
    'project-references',
    false,
    26214400, -- 25 MB
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'text/plain']
  ),
  (
    'project-voice-notes',
    'project-voice-notes',
    false,
    26214400, -- 25 MB
    array['audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'audio/ogg']
  ),
  (
    'project-deliverables',
    'project-deliverables',
    false,
    104857600, -- 100 MB
    array['application/pdf', 'application/zip', 'image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'video/mp4']
  )
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Helper: extract project UUID from first path segment safely
create or replace function public.storage_project_id(object_name text)
returns uuid
language plpgsql
immutable
as $$
declare
  first_segment text;
begin
  first_segment := split_part(object_name, '/', 1);
  if first_segment ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return first_segment::uuid;
  end if;
  return null;
end;
$$;

-- References: active project members read/upload/delete own
drop policy if exists sl_refs_select on storage.objects;
create policy sl_refs_select on storage.objects
  for select using (
    bucket_id = 'project-references'
    and public.has_active_membership(public.storage_project_id(name))
  );

drop policy if exists sl_refs_insert on storage.objects;
create policy sl_refs_insert on storage.objects
  for insert with check (
    bucket_id = 'project-references'
    and public.has_active_membership(public.storage_project_id(name))
    and owner = auth.uid()
  );

drop policy if exists sl_refs_delete on storage.objects;
create policy sl_refs_delete on storage.objects
  for delete using (
    bucket_id = 'project-references'
    and public.has_active_membership(public.storage_project_id(name))
    and owner = auth.uid()
  );

-- Voice notes: active project members read/upload own
drop policy if exists sl_voice_select on storage.objects;
create policy sl_voice_select on storage.objects
  for select using (
    bucket_id = 'project-voice-notes'
    and public.has_active_membership(public.storage_project_id(name))
  );

drop policy if exists sl_voice_insert on storage.objects;
create policy sl_voice_insert on storage.objects
  for insert with check (
    bucket_id = 'project-voice-notes'
    and public.has_active_membership(public.storage_project_id(name))
    and owner = auth.uid()
  );

-- Deliverables: active project members download; ONLY owner_pro uploads
drop policy if exists sl_deliv_select on storage.objects;
create policy sl_deliv_select on storage.objects
  for select using (
    bucket_id = 'project-deliverables'
    and public.has_active_membership(public.storage_project_id(name))
  );

drop policy if exists sl_deliv_insert_pro on storage.objects;
create policy sl_deliv_insert_pro on storage.objects
  for insert with check (
    bucket_id = 'project-deliverables'
    and public.is_project_owner_pro(public.storage_project_id(name))
    and owner = auth.uid()
  );
