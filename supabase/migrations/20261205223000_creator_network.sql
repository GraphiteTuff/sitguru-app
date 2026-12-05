-- Creator Network: server-only data access; public pages select only reviewed records.
create table if not exists public.creator_network_profiles (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' and slug not in ('studio','staff','brand-kit','auth','out','share','sign-in')),
  owner_email text not null unique check (owner_email=lower(owner_email)),
  owner_user_id uuid unique references auth.users(id) on delete set null,
  public_name text not null check (char_length(public_name) between 1 and 120),
  organization text not null check (char_length(organization) between 1 and 180),
  show_name text not null check (char_length(show_name) between 1 and 180),
  bio text not null default '' check (char_length(bio)<=4000),
  website text,
  avatar_url text,
  founding boolean not null default false,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.creator_network_items (
  id uuid primary key default gen_random_uuid(),
  creator_slug text not null references public.creator_network_profiles(slug) on delete restrict,
  kind text not null check(kind in ('episode','product','book','video','event','donation','brand_asset','podcast_feed')),
  title text not null check(char_length(title) between 1 and 180),
  description text not null default '' check(char_length(description)<=4000),
  url text not null check(char_length(url)<=2048 and url like 'https://%'),
  image_url text check(image_url is null or (char_length(image_url)<=2048 and image_url like 'https://%')),
  price_label text check(char_length(price_label)<=80),
  event_date date,
  rights_confirmed boolean not null check(rights_confirmed),
  status text not null default 'submitted' check(status in ('submitted','published','changes_requested','withdrawn','accepted')),
  created_by uuid not null,
  reviewed_by uuid,
  review_note text check(char_length(review_note)<=2000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind not in ('brand_asset','podcast_feed') or status<>'published')
);
create index if not exists creator_network_items_slug_status on public.creator_network_items(creator_slug,status,created_at desc);
create index if not exists creator_network_items_status on public.creator_network_items(status,created_at desc);
create table if not exists public.creator_network_reviews (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.creator_network_items(id) on delete restrict,
  actor_id uuid not null,
  previous_status text not null,
  next_status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists creator_network_reviews_item on public.creator_network_reviews(item_id);
create table if not exists public.creator_network_events (
  id uuid primary key default gen_random_uuid(),
  creator_slug text not null references public.creator_network_profiles(slug) on delete restrict,
  item_id uuid references public.creator_network_items(id) on delete restrict,
  event_kind text not null check(event_kind in ('outbound','sitguru_visit')),
  channel text not null default 'link' check(channel in ('link','qr','social')),
  created_at timestamptz not null default now()
);
create index if not exists creator_network_events_slug_kind_date on public.creator_network_events(creator_slug,event_kind,created_at);
create index if not exists creator_network_events_item on public.creator_network_events(item_id);
create table if not exists public.creator_network_follows (
  creator_slug text not null references public.creator_network_profiles(slug) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(creator_slug,user_id)
);
create index if not exists creator_network_follows_user on public.creator_network_follows(user_id);
alter table public.creator_network_profiles enable row level security;
alter table public.creator_network_items enable row level security;
alter table public.creator_network_reviews enable row level security;
alter table public.creator_network_events enable row level security;
alter table public.creator_network_follows enable row level security;
revoke all on public.creator_network_profiles,public.creator_network_items,public.creator_network_reviews,public.creator_network_events,public.creator_network_follows from public,anon,authenticated;
grant select,insert,update,delete on public.creator_network_profiles,public.creator_network_items,public.creator_network_reviews,public.creator_network_events,public.creator_network_follows to service_role;
insert into public.creator_network_profiles(slug,owner_email,public_name,organization,show_name,bio,website,avatar_url,founding,active)
values ('coach-t','womenachievingvictory@gmail.com','Coach T Official','Women Achieving Victory Everywhere (WAVE)','Women Achieving Victory (WAVE)','Coach T is the founder and CEO of Women Achieving Victory Everywhere (WAVE), a nonprofit dedicated to bridging the gap from war to wisdom. Through encouragement, motivation and empowerment, she inspires women to overcome adversity, embrace personal growth and achieve victory in every facet of life.','https://www.womenachievingvictory.org/','/images/reads/creators/coach-t/wave-avatar-192.webp',true,true)
on conflict (slug) do nothing;

-- Only service-role callers may execute. The server verifies creator ownership or
-- Reads manager/admin authorization before invoking this transactional function.
create or replace function public.review_creator_network_item(p_item uuid,p_actor uuid,p_decision text,p_note text,p_embed text default null,p_youtube text default null,p_expected_updated_at timestamptz default null)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  i public.creator_network_items%rowtype;
  p public.creator_network_profiles%rowtype;
  new_status text;
  old_reads_status text;
  reads_type text;
begin
  if p_actor is null or p_decision not in ('publish','changes_requested','withdrawn') then raise exception 'Invalid review'; end if;
  select * into i from public.creator_network_items where id=p_item for update;
  if not found then raise exception 'Submission not found'; end if;
  if p_expected_updated_at is not null and i.updated_at is distinct from p_expected_updated_at then raise exception 'Submission changed; reload before review'; end if;
  if i.status='withdrawn' then raise exception 'Submission withdrawn'; end if;
  select * into p from public.creator_network_profiles where slug=i.creator_slug;
  if p_decision='publish' then
    if not p.active then raise exception 'Creator inactive'; end if;
    if i.status not in ('submitted','changes_requested') then raise exception 'Submission is not awaiting review'; end if;
    if i.kind in ('brand_asset','podcast_feed') then new_status:='accepted'; else new_status:='published'; end if;
    if not i.rights_confirmed then raise exception 'Rights confirmation required'; end if;
  else
    new_status:=p_decision;
  end if;
  -- Stable item UUID doubles as the catalog UUID for episodes and books.
  -- Supported YouTube videos also enter the existing Reads catalog.
  reads_type:=case when i.kind='episode' then 'podcast' when i.kind='book' then 'book' when i.kind='video' and p_youtube ~ '^[A-Za-z0-9_-]{11}$' then 'video' else null end;
  select status into old_reads_status from public.reads_content where id=i.id and tags @> array['creator-network:'||i.creator_slug];
  if new_status='published' and reads_type is not null then
    if exists(select 1 from public.reads_content where id=i.id and not (tags @> array['creator-network:'||i.creator_slug])) then raise exception 'Catalog identity conflict'; end if;
    insert into public.reads_content(id,slug,title,description,content_type,status,visibility,disclosure_label,image_url,thumbnail_url,external_url,tags,created_by,reviewed_by,reviewed_at,published_at,updated_at)
      values(i.id,'creator-'||i.id::text,i.title,i.description,reads_type,'published','public','partner_feature',i.image_url,i.image_url,i.url,array['creator-network:'||i.creator_slug],i.created_by,p_actor,now(),now(),now())
    on conflict(id) do update set title=excluded.title,description=excluded.description,status='published',visibility='public',disclosure_label='partner_feature',image_url=excluded.image_url,thumbnail_url=excluded.thumbnail_url,external_url=excluded.external_url,reviewed_by=p_actor,reviewed_at=now(),published_at=now(),archived_at=null,updated_at=now();
    if reads_type='podcast' then
      insert into public.reads_podcasts(content_id,show_name,episode_artwork_url,audio_embed_url,youtube_video_id,publish_date)
        values(i.id,p.show_name,i.image_url,p_embed,p_youtube,i.event_date)
      on conflict(content_id) do update set show_name=excluded.show_name,episode_artwork_url=excluded.episode_artwork_url,audio_embed_url=excluded.audio_embed_url,youtube_video_id=excluded.youtube_video_id,publish_date=excluded.publish_date;
    elsif reads_type='book' then
      insert into public.reads_books(content_id,author_name,cover_image_url,purchase_url,publication_date)
        values(i.id,p.public_name,i.image_url,i.url,i.event_date)
      on conflict(content_id) do update set author_name=excluded.author_name,cover_image_url=excluded.cover_image_url,purchase_url=excluded.purchase_url,publication_date=excluded.publication_date;
    elsif reads_type='video' then
      insert into public.reads_videos(content_id,youtube_video_id,youtube_url,publish_date)
        values(i.id,p_youtube,i.url,i.event_date)
      on conflict(content_id) do update set youtube_video_id=excluded.youtube_video_id,youtube_url=excluded.youtube_url,publish_date=excluded.publish_date;
    end if;
    insert into public.reads_content_status_history(content_id,actor_id,from_status,to_status,reason,metadata)
      values(i.id,p_actor,old_reads_status,'published','Creator Network review',jsonb_build_object('creator_slug',i.creator_slug));
  elsif old_reads_status is not null then
    update public.reads_content set status='archived',archived_at=now(),updated_at=now(),reviewed_by=p_actor,reviewed_at=now() where id=i.id;
    insert into public.reads_content_status_history(content_id,actor_id,from_status,to_status,reason,metadata)
      values(i.id,p_actor,old_reads_status,'archived','Creator Network review or withdrawal',jsonb_build_object('creator_slug',i.creator_slug));
  end if;
  update public.creator_network_items set status=new_status,review_note=left(p_note,2000),reviewed_by=p_actor,reviewed_at=now(),updated_at=now() where id=i.id;
  insert into public.creator_network_reviews(item_id,actor_id,previous_status,next_status,note) values(i.id,p_actor,i.status,new_status,left(p_note,2000));
  return new_status;
end;
$$;
revoke all on function public.review_creator_network_item(uuid,uuid,text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.review_creator_network_item(uuid,uuid,text,text,text,text,timestamptz) to service_role;
