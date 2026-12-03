-- supabase/tidbits.sql
-- Jaden's tables: tidbits + content_blocks, photo storage policy, and visibility rules.
-- Run these in the Supabase SQL Editor, one section at a time.
-- TODO(plug-in): needs Morgan's "profiles" and "follows" tables to exist first.
--   If the names differ, change profiles(id), follower_id, and following_id below.

-- ===== 1. TABLES =====

create table tidbits (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  visibility text not null default 'private'
    check (visibility in ('private', 'friends')),
  created_at timestamptz not null default now()
);

create table content_blocks (
  id bigint generated always as identity primary key,
  tidbit_id bigint not null references tidbits(id) on delete cascade,
  position int not null,
  block_type text not null check (block_type in ('text', 'photo', 'song', 'link')),
  text_body text,   -- for text blocks
  url text,         -- photo storage URL, song link, or web link
  title text,       -- song title or link title
  artist text,      -- songs only
  unique (tidbit_id, position)
);

create index on tidbits (user_id, created_at desc);
create index on content_blocks (tidbit_id);

-- ===== 2. PHOTO STORAGE =====
-- First create a PUBLIC bucket named tidbit-photos in Storage, then run:

create policy "users upload to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'tidbit-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ===== 3. VISIBILITY RULES (Row Level Security) =====

alter table tidbits enable row level security;
alter table content_blocks enable row level security;

create policy "read visible tidbits" on tidbits for select using (
  user_id = auth.uid()
  or (visibility = 'friends' and exists (
    select 1 from follows f
    where f.follower_id = auth.uid() and f.following_id = tidbits.user_id
  ))
);
create policy "insert own tidbits" on tidbits for insert with check (user_id = auth.uid());
create policy "update own tidbits" on tidbits for update using (user_id = auth.uid());
create policy "delete own tidbits" on tidbits for delete using (user_id = auth.uid());

create policy "read blocks of visible tidbits" on content_blocks for select using (
  exists (select 1 from tidbits t where t.id = content_blocks.tidbit_id)
);
create policy "add blocks to own tidbits" on content_blocks for insert with check (
  exists (select 1 from tidbits t where t.id = content_blocks.tidbit_id and t.user_id = auth.uid())
);
create policy "delete blocks of own tidbits" on content_blocks for delete using (
  exists (select 1 from tidbits t where t.id = content_blocks.tidbit_id and t.user_id = auth.uid())
);

-- ===== 4. FEED QUERY (plain SQL version, for the write-up) =====
-- :me = the logged-in user's id
--
-- select t.id, t.created_at, t.visibility, p.username
-- from tidbits t
-- join profiles p on p.id = t.user_id
-- where t.user_id = :me
--    or (t.visibility = 'friends'
--        and t.user_id in (select following_id from follows where follower_id = :me))
-- order by t.created_at desc
-- limit 20;
