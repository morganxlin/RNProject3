begin;
alter table public.tidbit drop constraint if exists uq_tidbit_user_day;
create index if not exists tidbit_user_date_idx on public.tidbit(user_id, tidbit_date);
create or replace function public.get_streaks(p_as_of date default current_date)
returns table (user_id integer, username varchar, longest_streak bigint, current_streak bigint)
language sql stable security definer set search_path = ''
as $$
    with runs as (
        select t.user_id, t.tidbit_date,
               t.tidbit_date - (row_number() over (partition by t.user_id order by t.tidbit_date))::int as grp
        from (select distinct user_id, tidbit_date from public.tidbit where tidbit_date <= p_as_of) t
    ), streaks as (
        select user_id, max(tidbit_date) as streak_end, count(*) as streak_len
        from runs group by user_id, grp
    )
    select u.user_id, u.username,
           coalesce(max(s.streak_len), 0) as longest_streak,
           coalesce(max(s.streak_len) filter (where s.streak_end >= p_as_of - 1), 0) as current_streak
    from public.users u
    left join streaks s on s.user_id = u.user_id
    group by u.user_id, u.username
    order by current_streak desc, longest_streak desc, u.username
$$;
commit;
