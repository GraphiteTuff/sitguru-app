-- Pack Follow-Ups: staff-only records accessed via authenticated server routes.
create table if not exists public.pack_followups (
  id uuid primary key default gen_random_uuid(),
  member_type text not null check (member_type in ('guru','pet_parent','other')),
  member_user_id uuid,
  member_name text not null check (char_length(member_name) between 1 and 180),
  member_email text,
  task_type text not null default 'welcome' check (task_type in ('welcome','profile','referral','support','other')),
  title text not null check (char_length(title) between 1 and 180),
  notes text not null default '',
  due_at timestamptz not null,
  reminder_at timestamptz,
  assigned_user_id uuid not null,
  created_by uuid not null,
  status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  outcome text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pack_followups_assignee_due_idx on public.pack_followups (assigned_user_id,due_at) where status in ('open','in_progress');
create index if not exists pack_followups_due_idx on public.pack_followups (due_at);
create index if not exists pack_followups_member_idx on public.pack_followups (member_user_id) where member_user_id is not null;
alter table public.pack_followups enable row level security;
revoke all on table public.pack_followups from anon,authenticated;
comment on table public.pack_followups is 'Private SitGuru staff follow-up tasks, only through access-checked server endpoints.';
