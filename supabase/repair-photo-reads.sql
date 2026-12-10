begin;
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

-- Patch the dedicated SELECT policy in place, including installations that
-- used a different name. Abort if its scope cannot be identified uniquely.
do $$
declare
  candidates text[];
begin
  select array_agg(policyname::text) into candidates
  from pg_policies
  where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT'
    and qual like '%''tidbit-photos''%';
  if coalesce(cardinality(candidates), 0) <> 1 then
    raise exception 'Expected one dedicated tidbit-photos SELECT policy. Inspect Storage policies before applying.';
  end if;
  execute format(
    'alter policy %I on storage.objects using (
      bucket_id = %L and ((storage.foldername(name))[1] = (select auth.uid())::text
      or public.can_read_tidbit_photo(name)))', candidates[1], 'tidbit-photos'
  );
end $$;
commit;
