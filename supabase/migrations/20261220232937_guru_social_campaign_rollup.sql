-- Shared nationwide Guru library. All access is through authenticated growth staff routes.
create table if not exists public.guru_social_library (
  guru_id uuid primary key references public.gurus(id) on delete cascade,
  preferred_share_id uuid not null references public.guru_match_share_campaigns(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.guru_social_caption_versions (
  id uuid primary key default gen_random_uuid(),
  guru_id uuid not null references public.gurus(id) on delete cascade,
  author_user_id uuid not null,
  fingerprint text not null,
  caption text not null check (char_length(caption) between 20 and 2600),
  label text not null check (char_length(label) between 1 and 100),
  created_at timestamptz not null default now()
);
alter table public.guru_social_library add column if not exists active_version_id uuid references public.guru_social_caption_versions(id) on delete set null;
create index if not exists guru_social_versions_guru_idx on public.guru_social_caption_versions(guru_id,created_at desc);
create table if not exists public.guru_social_settings (
  id boolean primary key default true check (id),
  opening text not null check (char_length(opening) between 20 and 500),
  discovery text not null check (char_length(discovery) between 20 and 500),
  hashtags boolean not null default true
);
create table if not exists public.guru_social_publications (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.guru_match_share_campaigns(id) on delete restrict,
  group_id uuid not null references public.guru_match_social_groups(id) on delete restrict,
  publisher_user_id uuid not null,
  caption text not null check (char_length(caption) between 20 and 3000),
  post_url text not null unique check (post_url like 'https://www.facebook.com/groups/%'),
  published_at timestamptz not null default now()
);
create index if not exists guru_social_publications_time_idx on public.guru_social_publications(published_at desc);
create index if not exists guru_social_publications_publisher_idx on public.guru_social_publications(publisher_user_id,published_at desc);
create index if not exists guru_social_publications_share_idx on public.guru_social_publications(share_id);
alter table public.guru_social_library enable row level security;
alter table public.guru_social_caption_versions enable row level security;
alter table public.guru_social_settings enable row level security;
alter table public.guru_social_publications enable row level security;
revoke all on public.guru_social_library,public.guru_social_caption_versions,public.guru_social_settings,public.guru_social_publications from public,anon,authenticated;
grant select,insert,update,delete on public.guru_social_library,public.guru_social_caption_versions,public.guru_social_settings,public.guru_social_publications to service_role;

-- Aggregates only; shared-link engagement cannot be attributed to a particular publisher.
create or replace function public.guru_social_rollup(p_start timestamptz,p_end timestamptz,p_staff uuid[] default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
with publications as (
  select p.*, c.guru_id, g.city,g.state,g.name as group_name
  from public.guru_social_publications p
  join public.guru_match_share_campaigns c on c.id=p.share_id
  join public.guru_match_social_groups g on g.id=p.group_id
  where p.published_at>=p_start and p.published_at<p_end
  and (p_staff is null or p.publisher_user_id=any(p_staff))
), scoped_shares as (
  select c.id,c.code from public.guru_match_share_campaigns c
  where p_staff is null or c.created_by_user_id=any(p_staff)
    or exists(select 1 from public.guru_social_publications p where p.share_id=c.id and p.publisher_user_id=any(p_staff))
), activity as (
  select e.event_type from public.guru_match_share_events e join scoped_shares s on s.id=e.share_id
  where e.created_at>=p_start and e.created_at<p_end
), attributed as (
  select e.* from public.growth_campaign_events e join scoped_shares s on e.metadata->>'utm_content'=s.code
  where e.campaign_slug='guru-match-share' and e.created_at>=p_start and e.created_at<p_end
), staff as (
  select publisher_user_id,count(*) as posts,count(distinct guru_id) as gurus
  from publications group by publisher_user_id
)
select jsonb_build_object(
  'gurus',(select count(distinct guru_id) from publications),
  'groups',(select count(distinct group_id) from publications),
  'states',(select count(distinct state) from publications),
  'cities',(select count(distinct (lower(city),state)) from publications),
  'posts',(select count(*) from publications),
  'clicks',(select count(*) from activity where event_type='link_open'),
  'inquiryClicks',(select count(*) from activity where event_type='inquiry_click'),
  'registrations',(select count(distinct coalesce(user_id::text,profile_id::text,customer_id::text)) from attributed where event_type='signup' and metadata->>'role'='pet_parent'),
  'bookings',(select count(distinct booking_id) from attributed where event_type='booking' and booking_id is not null),
  'staff',coalesce((select jsonb_agg(jsonb_build_object('userId',publisher_user_id,'posts',posts,'gurus',gurus) order by posts desc) from staff),'[]'::jsonb),
  'recent',coalesce((select jsonb_agg(jsonb_build_object('id',id,'url',post_url,'group',group_name,'city',city,'state',state,'at',published_at) order by published_at desc) from (select * from publications order by published_at desc limit 15) r),'[]'::jsonb)
);
$$;
revoke all on function public.guru_social_rollup(timestamptz,timestamptz,uuid[]) from public,anon,authenticated;
grant execute on function public.guru_social_rollup(timestamptz,timestamptz,uuid[]) to service_role;
