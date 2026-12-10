create table if not exists public.reads_episode_likes (
  episode_id uuid not null references public.reads_content(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (episode_id,user_id)
);
alter table public.reads_episode_likes enable row level security;
revoke all on public.reads_episode_likes from public, anon, authenticated;
grant select,insert,delete on public.reads_episode_likes to service_role;
create index if not exists reads_episode_likes_user_idx on public.reads_episode_likes(user_id);
create or replace function public.reads_episode_like_counts(p_ids uuid[], p_user uuid default null)
returns table(episode_id uuid, like_count bigint, liked boolean)
language sql stable security invoker set search_path = ''
as $$
 select c.id, count(l.user_id), coalesce(bool_or(l.user_id = p_user),false)
 from public.reads_content c
 left join public.reads_episode_likes l on l.episode_id=c.id
 where c.id=any(p_ids) and c.content_type='podcast' and c.status='published' and c.visibility='public'
 and (c.published_at is null or c.published_at<=now())
 group by c.id
$$;
revoke all on function public.reads_episode_like_counts(uuid[],uuid) from public,anon,authenticated;
grant execute on function public.reads_episode_like_counts(uuid[],uuid) to service_role;
