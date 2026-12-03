create table if not exists public.pack_followup_activity (
 id uuid primary key default gen_random_uuid(),
 followup_id uuid not null references public.pack_followups(id) on delete cascade,
 actor_user_id uuid not null,
 action text not null check(action in ('created','status','escalated','resolved','reassigned','note')),
 summary text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists pack_followup_activity_by_task on public.pack_followup_activity(followup_id,created_at desc);
alter table public.pack_followup_activity enable row level security;
revoke all on table public.pack_followup_activity from anon,authenticated;
