create table if not exists public.reads_reading_engagement (
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('like','save','follow')),
 target_key text not null check(char_length(target_key) between 1 and 512),
 content_type text not null check(content_type in ('book','magazine')),
 content_slug text not null check(char_length(content_slug) between 1 and 255),
 created_at timestamptz not null default now(),
 primary key(user_id,kind,target_key),
 check ((kind='follow' and content_type='magazine' and target_key like 'publication:%') or (kind in ('like','save') and target_key=content_type||':'||content_slug))
);
alter table public.reads_reading_engagement enable row level security;
revoke all on public.reads_reading_engagement from public,anon,authenticated;
grant select,insert,delete on public.reads_reading_engagement to service_role;
create index if not exists reads_reading_engagement_target_idx on public.reads_reading_engagement(target_key,kind);
create or replace function public.reads_reading_engagement_counts(p_keys text[], p_user uuid default null)
returns table(target_key text, kind text, engagement_count bigint, active boolean)
language sql stable security invoker set search_path=''
as $$
 select k.target_key, t.kind,
 case when t.kind='save' then null else count(e.user_id) end,
 coalesce(bool_or(e.user_id=p_user),false)
 from (select distinct unnest(p_keys) as target_key) k
 cross join (values ('like'::text),('save'::text),('follow'::text)) t(kind)
 left join public.reads_reading_engagement e on e.target_key=k.target_key and e.kind=t.kind
 group by k.target_key,t.kind
$$;
revoke all on function public.reads_reading_engagement_counts(text[],uuid) from public,anon,authenticated;
grant execute on function public.reads_reading_engagement_counts(text[],uuid) to service_role;
