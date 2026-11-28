begin;

create table public.affiliate_publisher_controls (
  singleton boolean primary key default true check (singleton),
  internal_visibility boolean not null default true,
  public_visibility boolean not null default false,
  public_enrollment boolean not null default false,
  referral_tracking boolean not null default false,
  commission_accrual boolean not null default false,
  payout_processing boolean not null default false,
  automatic_payouts boolean not null default false,
  revision integer not null default 1,
  check (not public_enrollment or public_visibility)
);

insert into public.affiliate_publisher_controls default values;

create table public.affiliate_publisher_intake (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null check (char_length(btrim(organization_name)) between 1 and 140),
  contact_name text check (char_length(contact_name) <= 140),
  business_email text check (char_length(business_email) <= 254),
  website text check (char_length(website) <= 500),
  organization_type text check (char_length(organization_type) <= 100),
  social_channels text check (char_length(social_channels) <= 1500),
  geographic_audience text check (char_length(geographic_audience) <= 500),
  monthly_traffic bigint check (monthly_traffic between 0 and 10000000000),
  promotional_methods text check (char_length(promotional_methods) <= 2000),
  existing_affiliations text check (char_length(existing_affiliations) <= 2000),
  joining_reason text check (char_length(joining_reason) <= 3000),
  acknowledgment_version text,
  acknowledged_at timestamptz,
  prospect_key text unique,
  assigned_to uuid references auth.users(id) on delete set null,
  research jsonb not null default '{}'::jsonb check (jsonb_typeof(research) = 'object'),
  status text not null default 'prospect' check (status in (
    'prospect', 'received', 'review', 'information_requested', 'approved',
    'onboarding', 'active', 'paused', 'rejected', 'suspended', 'archived'
  )),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((acknowledgment_version is null) = (acknowledged_at is null))
);

create unique index affiliate_publisher_application_identity
  on public.affiliate_publisher_intake(lower(business_email), lower(organization_name))
  where acknowledged_at is not null;
create index affiliate_publisher_intake_pipeline on public.affiliate_publisher_intake(status, created_at desc);
create index affiliate_publisher_intake_assignee on public.affiliate_publisher_intake(assigned_to);

create table public.affiliate_publisher_audit (
  id bigint generated always as identity primary key,
  intake_id uuid references public.affiliate_publisher_intake(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  event text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index affiliate_publisher_audit_intake on public.affiliate_publisher_audit(intake_id, created_at desc);
create index affiliate_publisher_audit_actor on public.affiliate_publisher_audit(actor_id);

alter table public.affiliate_publisher_controls enable row level security;
alter table public.affiliate_publisher_intake enable row level security;
alter table public.affiliate_publisher_audit enable row level security;
revoke all on public.affiliate_publisher_controls, public.affiliate_publisher_intake,
  public.affiliate_publisher_audit from public, anon, authenticated, service_role;
grant select, update on public.affiliate_publisher_controls to service_role;
grant select, update, insert on public.affiliate_publisher_intake to service_role;
grant select, insert on public.affiliate_publisher_audit to service_role;
grant usage on sequence public.affiliate_publisher_audit_id_seq to service_role;

-- Restrictive policies are evaluated alongside the legacy permissive insert/update policies.
-- The dedicated intake is the sole public write path for the Affiliate & Publisher Program.
create policy affiliate_publisher_legacy_insert_guard on public.partner_applications
  as restrictive for insert to anon, authenticated with check (applicant_type <> 'affiliate');
create policy affiliate_publisher_legacy_update_guard on public.partner_applications
  as restrictive for update to anon, authenticated with check (applicant_type <> 'affiliate');

create function public.submit_affiliate_publisher_application(application jsonb)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  settings public.affiliate_publisher_controls%rowtype;
  application_id uuid;
begin
  select * into settings from public.affiliate_publisher_controls where singleton for share;
  if not found or not settings.public_visibility or not settings.public_enrollment then
    raise exception 'Affiliate enrollment is closed' using errcode = '42501';
  end if;
  if application->>'acknowledgment_version' is distinct from 'application-2026-11-28-v1' then
    raise exception 'Application acknowledgment is required' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(array['organization_name','contact_name','business_email','website',
      'organization_type','geographic_audience','promotional_methods','joining_reason']) required(field)
    where nullif(btrim(application->>required.field), '') is null
  ) then raise exception 'Required application fields are missing' using errcode = '22023'; end if;

  insert into public.affiliate_publisher_intake (
    organization_name, contact_name, business_email, website, organization_type,
    social_channels, geographic_audience, monthly_traffic, promotional_methods,
    existing_affiliations, joining_reason, acknowledgment_version, acknowledged_at, status
  ) values (
    btrim(application->>'organization_name'), btrim(application->>'contact_name'),
    lower(btrim(application->>'business_email')), application->>'website', application->>'organization_type',
    application->>'social_channels', application->>'geographic_audience', (application->>'monthly_traffic')::bigint,
    application->>'promotional_methods', application->>'existing_affiliations',
    application->>'joining_reason', application->>'acknowledgment_version', now(), 'received'
  )
  on conflict (lower(business_email), lower(organization_name)) where acknowledged_at is not null
  do nothing returning id into application_id;
  if application_id is not null then
    insert into public.affiliate_publisher_audit (intake_id, event)
      values (application_id, 'application_received');
  end if;
  return application_id;
end;
$$;

create function public.record_affiliate_publisher_review(
  intake uuid, actor uuid, expected_revision integer, next_status text, review_note text,
  research_updates jsonb
) returns void language plpgsql security invoker set search_path = ''
as $$
declare
  current_record public.affiliate_publisher_intake%rowtype;
begin
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility for share;
  if not found then raise exception 'Internal program is disabled' using errcode = '42501'; end if;
  select * into strict current_record from public.affiliate_publisher_intake where id = intake for update;
  if current_record.revision is distinct from expected_revision then
    raise exception 'This application was already updated' using errcode = '40001';
  end if;
  if current_record.status not in ('prospect','received','review','information_requested') or
     next_status is null or research_updates is null or jsonb_typeof(research_updates) <> 'object' or
     next_status not in ('prospect','received','review','information_requested') or
     (current_record.status = 'prospect' and next_status not in ('prospect','review')) or
     (current_record.status <> 'prospect' and current_record.status <> next_status and next_status = 'received') or
     (next_status = 'prospect' and current_record.status <> 'prospect') then
    raise exception 'Invalid review status' using errcode = '22023';
  end if;
  if review_note is null or char_length(btrim(review_note)) not between 1 and 3000 or actor is null then
    raise exception 'A staff member and review note are required' using errcode = '22023';
  end if;
  update public.affiliate_publisher_intake set status = next_status,
    research = research || research_updates, revision = revision + 1, updated_at = now()
    where id = intake;
  insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
    values (intake, actor, 'review_recorded',
      jsonb_build_object('previous_status', current_record.status, 'status', next_status, 'note', review_note,
      'research', research_updates));
end;
$$;

create function public.add_affiliate_publisher_prospect(organization text, actor uuid, note text)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  prospect_id uuid;
begin
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility for share;
  if not found then raise exception 'Internal program is disabled' using errcode = '42501'; end if;
  if actor is null or note is null or char_length(btrim(note)) not between 1 and 3000 then
    raise exception 'A staff member and prospect note are required' using errcode = '22023';
  end if;
  insert into public.affiliate_publisher_intake (organization_name, prospect_key, assigned_to)
    values (btrim(organization), lower(btrim(organization)), actor)
    on conflict (prospect_key) do nothing returning id into prospect_id;
  if prospect_id is not null then
    insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
      values (prospect_id, actor, 'prospect_created', jsonb_build_object('note', note));
  end if;
  return prospect_id;
end;
$$;

create function public.decide_affiliate_publisher_application(
  intake uuid, actor uuid, expected_revision integer, decision text, note text
) returns void language plpgsql security invoker set search_path = ''
as $$
declare
  current_record public.affiliate_publisher_intake%rowtype;
begin
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility for share;
  if not found then raise exception 'Internal program is disabled' using errcode = '42501'; end if;

  select * into strict current_record from public.affiliate_publisher_intake where id = intake for update;
  if current_record.revision is distinct from expected_revision then
    raise exception 'This application was already updated' using errcode = '40001';
  end if;

  if current_record.status not in ('review','information_requested') or current_record.acknowledged_at is null
    or decision is null or decision not in ('approved','rejected')
    or actor is null or note is null or char_length(btrim(note)) not between 1 and 3000 then
    raise exception 'An application under review, decision and note are required' using errcode = '22023';
  end if;

  update public.affiliate_publisher_intake set status = decision, revision = revision + 1, updated_at = now()
    where id = intake;
  insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
    values (intake, actor, 'application_decided',
      jsonb_build_object('previous_status', current_record.status, 'status', decision, 'note', note));
end;
$$;

revoke all on function public.submit_affiliate_publisher_application(jsonb),
  public.record_affiliate_publisher_review(uuid,uuid,integer,text,text,jsonb),
  public.add_affiliate_publisher_prospect(text,uuid,text),
  public.decide_affiliate_publisher_application(uuid,uuid,integer,text,text)
  from public, anon, authenticated;
grant execute on function public.submit_affiliate_publisher_application(jsonb),
  public.record_affiliate_publisher_review(uuid,uuid,integer,text,text,jsonb),
  public.add_affiliate_publisher_prospect(text,uuid,text),
  public.decide_affiliate_publisher_application(uuid,uuid,integer,text,text) to service_role;

with pilot as (
  insert into public.affiliate_publisher_intake (organization_name, prospect_key, research)
  select 'Dog Boarding Directory', 'dog boarding directory', jsonb_build_object(
    'article', 'Turned Away at Drop-Off: Why Boarding Facilities Refuse Your Dog (and Your Backup Plan When It Happens)',
    'pilot_proposal', 'Proposed 60–90-day pilot with no upfront fees',
    'recommendation', 'Awaiting research and approval'
  )
  where not exists (
    select 1 from public.affiliates where lower(btrim(display_name)) = 'dog boarding directory'
  ) and not exists (
    select 1 from public.growth_partner_proposals where lower(btrim(name)) = 'dog boarding directory'
  )
  on conflict (prospect_key) do nothing returning id
)
insert into public.affiliate_publisher_audit (intake_id, event)
select id, 'prospect_created' from pilot;

commit;
