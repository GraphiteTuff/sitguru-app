alter table public.creator_network_profiles
  add column if not exists homepage_episode_id uuid references public.reads_content(id) on delete set null;

create table public.podcast_category_creators (
  category text not null,
  creator_slug text not null references public.creator_network_profiles(slug) on delete cascade,
  primary key(category, creator_slug)
);
create table public.podcast_category_features (
  category text primary key,
  creator_slug text not null,
  foreign key(category,creator_slug) references public.podcast_category_creators(category,creator_slug) on delete cascade
);
alter table public.podcast_category_creators enable row level security;
alter table public.podcast_category_features enable row level security;
revoke all on public.podcast_category_creators, public.podcast_category_features from public, anon, authenticated;
grant select,insert,update,delete on public.podcast_category_creators, public.podcast_category_features to service_role;
