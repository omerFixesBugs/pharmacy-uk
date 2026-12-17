-- =============================================================================
-- 004: image storage for product and category photos.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- (Same as the end of schema.sql, split out so it can be run on its own.)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Image storage (admin uploads). Run once; safe to re-run.
-- Public bucket: anyone can VIEW images (they're on the storefront), only
-- admins can upload, replace or delete. 4 MB cap and image types only,
-- enforced by Storage itself.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload images" on storage.objects;
create policy "Admins can upload images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));

drop policy if exists "Admins can update images" on storage.objects;
create policy "Admins can update images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));

drop policy if exists "Admins can delete images" on storage.objects;
create policy "Admins can delete images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
