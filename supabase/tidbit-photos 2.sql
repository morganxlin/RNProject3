-- Add private photo storage to the existing Tidbits schema.
begin;

insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('tidbit-photos', 'tidbit-photos', false, array['image/*'], 10485760)
on conflict (id) do nothing;

-- Validate the post author's auth ID against the upload folder. This prevents
-- a user from publishing somebody else's private photo by referencing its path.
create or replace function public.can_read_tidbit_photo(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.content c
    join public.content_type ct using (content_type_id)
    join public.tidbit t using (tidbit_id)
    join public.users u on u.user_id = t.user_id
    where ct.type_name = 'photo'
      and c.media_url = 'storage://tidbit-photos/' || object_name
      and split_part(object_name, '/', 1) = u.auth_id::text
      and public.can_see(t.user_id, t.visibility)
  );
$$;

revoke all on function public.can_read_tidbit_photo(text) from public;
grant execute on function public.can_read_tidbit_photo(text) to anon, authenticated;

create policy "Tidbits photo visibility" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'tidbit-photos' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.can_read_tidbit_photo(name)
  )
);

create policy "Tidbits photo upload" on storage.objects
for insert to authenticated with check (
  bucket_id = 'tidbit-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Tidbits photo cleanup" on storage.objects
for delete to authenticated using (
  bucket_id = 'tidbit-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

commit;
