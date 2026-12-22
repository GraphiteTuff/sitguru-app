-- Separate the member studio from organization-owned social metrics.
create table if not exists public.member_social_studio_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('sandbox', 'production')),
  encrypted_token text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, mode)
);
create table if not exists public.member_social_studio_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  caption text not null check (length(trim(caption)) between 1 and 2200),
  planned_for date,
  created_at timestamptz not null default now()
);
create index if not exists member_studio_drafts_owner_idx on public.member_social_studio_drafts (user_id, created_at desc);
alter table public.member_social_studio_connections enable row level security;
alter table public.member_social_studio_drafts enable row level security;
revoke all on public.member_social_studio_connections, public.member_social_studio_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.member_social_studio_connections, public.member_social_studio_drafts to service_role;
-- No anon/authenticated grants or policies: every API query requires verified
-- authentication and explicitly filters by that account's immutable user id.
