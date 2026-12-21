-- Staff-authored Intern Success Center questions and answers.
-- Ava and Jason write these from the manager desk. Interns only read published rows
-- through the server. Browser clients do not touch this table.

begin;

create table if not exists public.internship_help_faqs (
  id uuid primary key default gen_random_uuid(),
  builtin_id text unique,
  question text not null,
  answer text not null,
  category text not null,
  article_slug text not null default 'student-guide',
  keywords text[] not null default '{}',
  status text not null default 'published' check (status in ('published', 'archived')),
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists internship_help_faqs_status_updated_idx
  on public.internship_help_faqs (status, updated_at desc);

alter table public.internship_help_faqs enable row level security;
revoke all on public.internship_help_faqs from public, anon, authenticated, service_role;
grant select, insert, update on public.internship_help_faqs to service_role;

commit;
