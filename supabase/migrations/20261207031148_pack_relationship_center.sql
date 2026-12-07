create table if not exists public.pack_crm_relationships (
 relationship_key text primary key check (length(relationship_key) between 3 and 240),
 member_type text not null check (member_type in ('guru','pet_parent','partner','ambassador','creator')),
 owner_user_id uuid,
 stage text not null check(stage in ('prospect','contacted','responded','registered','onboarding','active','retention','closed')),
 lead_name text check(length(lead_name)<=180),
 lead_email text check(length(lead_email)<=254),
 lead_city text check(length(lead_city)<=100),
 lead_state text check(length(lead_state)<=100),
 source_label text not null default '' check(length(source_label)<=200),
 contact_permission boolean not null default false,
 created_by uuid not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check ((relationship_key like 'lead:%' and nullif(trim(lead_name),'') is not null) or (relationship_key not like 'lead:%' and lead_name is null and lead_email is null and lead_city is null and lead_state is null))
);
create unique index if not exists pack_crm_lead_email_unique on public.pack_crm_relationships(member_type,lower(trim(lead_email))) where relationship_key like 'lead:%' and nullif(trim(lead_email),'') is not null;
create index if not exists pack_crm_owner_idx on public.pack_crm_relationships(owner_user_id);
create table if not exists public.pack_crm_activity (
 id uuid primary key default gen_random_uuid(),
 relationship_key text not null references public.pack_crm_relationships(relationship_key),
 actor_user_id uuid not null,
 action text not null check(action in ('note','email','sitguru','phone','other','stage','assignment')),
 outcome text not null check(outcome in ('note','attempted','sent','reply_received','no_response','updated')),
 summary text not null check(length(trim(summary)) between 1 and 1500),
 created_at timestamptz not null default now()
);
create index if not exists pack_crm_activity_relationship_idx on public.pack_crm_activity(relationship_key,created_at desc);
alter table public.pack_followups add column if not exists crm_relationship_key text;
create index if not exists pack_followups_crm_key_idx on public.pack_followups(crm_relationship_key);
alter table public.pack_crm_relationships enable row level security;
alter table public.pack_crm_activity enable row level security;
revoke all on public.pack_crm_relationships,public.pack_crm_activity from public,anon,authenticated;
grant select,insert,update on public.pack_crm_relationships to service_role;
grant select,insert on public.pack_crm_activity to service_role;
