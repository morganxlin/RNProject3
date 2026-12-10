-- Set the two verified profile usernames before applying this migration.
-- Only the two public, local-only cards are imported. Other historical posts
-- already have database IDs. Blank titles are intentional in the source.
begin;
do $$
declare
  legacy record;
  owner_id integer;
  post_id bigint;
  photo_type integer;
begin
  select content_type_id into strict photo_type from public.content_type where type_name = 'photo';
  for legacy in select * from (values
    ('<Angel username>', date '2026-11-29', '', 'tired',
     'It is gonna be fun having to relearn all of this',
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/NYC_subway-4D.svg/960px-NYC_subway-4D.svg.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    ('<Derry username>', date '2026-12-08', 'Return Of A Star', 'excited', null,
     'https://static01.nyt.com/athletic/uploads/wp/2026/12/08092813/GettyImages-2308767203-1024x683.jpg?width=1000&quality=70&auto=webp')
  ) as posts(username, day, title, mood, caption, photo_url)
  loop
    select user_id into strict owner_id from public.users where username = legacy.username;
    perform pg_advisory_xact_lock(81326, owner_id);
    if exists(select 1 from public.tidbit t join public.content c using(tidbit_id)
       where t.user_id=owner_id and t.tidbit_date=legacy.day and c.media_url=legacy.photo_url) then
      continue;
    end if;
    insert into public.tidbit(user_id,tidbit_date,title,mood,visibility)
      values(owner_id,legacy.day,legacy.title,legacy.mood,'public') returning tidbit_id into post_id;
    insert into public.content(tidbit_id,position,content_type_id,body,media_url)
      values(post_id,1,photo_type,legacy.caption,legacy.photo_url);
    if legacy.title='Return Of A Star' then
      insert into public.content(tidbit_id,position,content_type_id,body)
        select post_id,2,content_type_id,'Curry greatest PG of all time.' from public.content_type where type_name='text';
    end if;
  end loop;
end $$;
commit;
