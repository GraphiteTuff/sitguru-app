-- Creator affiliate earnings are separate from existing paid membership periods.
create table public.creator_affiliate_campaigns (
  campaign_slug text primary key,
  creator_slug text not null references public.creator_network_profiles(slug),
  referral_code text not null unique check (referral_code ~ '^[A-Z0-9_-]{4,32}$'),
  active boolean not null default false,
  pet_parent_cents integer not null default 0 check (pet_parent_cents between 0 and 10000),
  guru_cents integer not null default 0 check (guru_cents between 0 and 10000),
  ambassador_cents integer not null default 0 check (ambassador_cents between 0 and 10000),
  budget_cents integer not null default 0 check (budget_cents between 0 and 10000000),
  activated_at timestamptz,
  activated_by uuid,
  check (not active or (budget_cents > 0 and activated_at is not null and activated_by is not null))
);
create table public.creator_affiliate_referrals (
  campaign_slug text not null references public.creator_affiliate_campaigns(campaign_slug),
  user_id uuid not null unique,
  member_role text not null check (member_role in ('pet_parent','guru','ambassador','both')),
  created_at timestamptz not null default now(),
  assistance_status text not null default 'awaiting_contact' check (assistance_status in ('awaiting_contact','contacted','completed')),
  status text not null default 'pending' check(status in ('pending','approved','rejected','paid')),
  amount_cents integer not null default 0 check (amount_cents between 0 and 10000),
  reviewed_at timestamptz,
  reviewed_by uuid,
  paid_at timestamptz,
  paid_by uuid,
  payment_reference text,
  primary key(campaign_slug,user_id),
  check ((status in ('approved','paid')) = (amount_cents > 0)),
  check ((status='paid') = (paid_at is not null and paid_by is not null and payment_reference is not null))
);
alter table public.creator_affiliate_campaigns enable row level security;
alter table public.creator_affiliate_referrals enable row level security;
revoke all on public.creator_affiliate_campaigns,public.creator_affiliate_referrals from public,anon,authenticated;
grant select,insert,update on public.creator_affiliate_campaigns,public.creator_affiliate_referrals to service_role;
-- The WAVE campaign starts inactive. No compensation until finance approves terms.
insert into public.growth_campaigns(campaign_name,campaign_slug,channel,campaign_type,source,medium,utm_source,utm_medium,utm_campaign,destination_url,status,purpose)
select 'SitGuru × WAVE Podcast','wave-podcast','podcast','marketing','wave','podcast','wave','podcast','wave-podcast','https://www.sitguru.com/?ref=WAVE','draft','Podcast community partnership and priority onboarding'
where not exists (select 1 from public.growth_campaigns where campaign_slug='wave-podcast');
insert into public.creator_affiliate_campaigns(campaign_slug,creator_slug,referral_code)
values ('wave-podcast','coach-t','WAVE');
-- Lock terms while approving to prevent concurrent reviews exceeding the approved budget.
create function public.approve_creator_affiliate_referral(p_campaign text,p_user uuid,p_actor uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare c public.creator_affiliate_campaigns%rowtype; r public.creator_affiliate_referrals%rowtype; rate integer; committed bigint;
begin
  select * into strict c from public.creator_affiliate_campaigns where campaign_slug=p_campaign for update;
  if c.activated_at is null then raise exception 'Campaign terms are not approved'; end if;
  select * into strict r from public.creator_affiliate_referrals where campaign_slug=p_campaign and user_id=p_user for update;
  if r.status <> 'pending' or r.created_at > now()-interval '30 days' then raise exception 'Referral is not ready for review'; end if;
  rate := case r.member_role when 'guru' then c.guru_cents when 'both' then greatest(c.guru_cents,c.pet_parent_cents) when 'pet_parent' then c.pet_parent_cents else c.ambassador_cents end;
  select coalesce(sum(amount_cents),0) into committed from public.creator_affiliate_referrals where campaign_slug=p_campaign and status in ('approved','paid');
  if rate <= 0 or committed+rate > c.budget_cents then raise exception 'No approved rate or insufficient budget'; end if;
  update public.creator_affiliate_referrals set status='approved',amount_cents=rate,reviewed_at=now(),reviewed_by=p_actor where campaign_slug=p_campaign and user_id=p_user;
end $$;
revoke all on function public.approve_creator_affiliate_referral(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.approve_creator_affiliate_referral(text,uuid,uuid) to service_role;
-- Aggregate only; creator pages never receive visitor identifiers or private member data.
create function public.creator_affiliate_traffic(p_campaign text) returns jsonb
language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
 'visitors',(select count(distinct session_id) from public.analytics_events where event_name='campaign_landing_page_view' and metadata->>'utm_campaign'=p_campaign),
 'starts',(select count(distinct session_id) from public.analytics_events where event_name='wave_registration_started' and metadata->>'utm_campaign'=p_campaign),
 'registrations',(select count(distinct user_id) from public.growth_campaign_events where event_type='signup' and campaign_slug=p_campaign)
);
$$;
revoke all on function public.creator_affiliate_traffic(text) from public,anon,authenticated;
grant execute on function public.creator_affiliate_traffic(text) to service_role;
