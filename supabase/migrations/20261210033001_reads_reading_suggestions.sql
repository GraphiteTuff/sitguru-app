create table if not exists public.reads_reading_suggestions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 content_type text not null check(content_type in ('book','magazine')),
 title text not null check(char_length(title) between 1 and 200),
 author_publisher text not null check(char_length(author_publisher)<=160),
 source_url text check(source_url is null or (char_length(source_url)<=2048 and source_url like 'https://%')),
 content_slug text check(content_slug is null or char_length(content_slug)<=255),
 display_name text not null check(char_length(display_name) between 1 and 80),
 recommendation text not null check(char_length(recommendation) between 10 and 1200),
 status text not null default 'submitted' check(status in ('submitted','published','declined')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null
);
alter table public.reads_reading_suggestions enable row level security;
revoke all on public.reads_reading_suggestions from public,anon,authenticated;
grant select,insert,update on public.reads_reading_suggestions to service_role;
create index if not exists reads_reading_suggestions_status_idx on public.reads_reading_suggestions(status,content_type,created_at desc);
create index if not exists reads_reading_suggestions_user_idx on public.reads_reading_suggestions(user_id,created_at desc);
create unique index if not exists reads_reading_suggestions_pending_unique on public.reads_reading_suggestions(user_id,content_type,lower(title)) where status='submitted';
