-- Rank intern Success Center questions by how often interns search or open them.
-- Writes stay on the server with the service role. Browser clients do not touch this table.

begin;

create table if not exists public.internship_help_faq_stats (
  faq_id text primary key,
  ask_count integer not null default 0 check (ask_count >= 0),
  last_asked_at timestamptz not null default now()
);

alter table public.internship_help_faq_stats enable row level security;
revoke all on public.internship_help_faq_stats from public, anon, authenticated, service_role;
grant select, insert, update on public.internship_help_faq_stats to service_role;

commit;
