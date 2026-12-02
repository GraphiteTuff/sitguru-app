begin;

create table public.affiliate_publisher_links (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates(id) on delete restrict,
  referral_code_id uuid not null unique references public.referral_codes(id) on delete restrict,
  campaign text not null check (campaign ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  created_at timestamptz not null default now(),
  unique (affiliate_id, campaign)
);

alter table public.affiliate_publisher_links enable row level security;
revoke all on public.affiliate_publisher_links from public, anon, authenticated, service_role;
grant select, insert on public.affiliate_publisher_links to service_role;

alter table public.referral_clicks
  add column publisher_claim_hash text check (publisher_claim_hash ~ '^[0-9a-f]{64}$'),
  add column publisher_agreement_id uuid references public.affiliate_publisher_agreement_versions(id) on delete restrict;

create unique index affiliate_publisher_click_claim_idx on public.referral_clicks (publisher_claim_hash)
  where publisher_claim_hash is not null;

create function public.set_affiliate_publisher_account_status(intake uuid, actor uuid, expected_revision integer, next_status text)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  current_record public.affiliate_publisher_intake%rowtype;
  affiliate public.affiliates%rowtype;
  agreement_id uuid;
begin
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility for share;
  if not found then raise exception 'Internal program is disabled' using errcode = '42501'; end if;

  select * into strict current_record from public.affiliate_publisher_intake where id = intake for update;
  if current_record.revision is distinct from expected_revision then
    raise exception 'This application was already updated' using errcode = '40001';
  end if;
  if current_record.affiliate_id is null or actor is null or next_status is null
    or next_status not in ('active','paused')
    or (next_status = 'active' and current_record.status not in ('onboarding','paused'))
    or (next_status = 'paused' and current_record.status <> 'active') then
    raise exception 'Affiliate status change is unavailable' using errcode = '22023';
  end if;

  select * into strict affiliate from public.affiliates where id = current_record.affiliate_id for update;
  select v.id into agreement_id from public.affiliate_publisher_agreement_versions v
    where v.affiliate_id = affiliate.id order by v.version desc limit 1;

  if next_status = 'active' and (affiliate.status <> 'paused' or affiliate.user_id is null
    or affiliate_publisher_private.verified_account(current_record.business_email) is distinct from affiliate.user_id
    or not exists (
      select 1 from public.affiliate_publisher_agreement_acceptances
      where agreement_version_id = agreement_id and accepted_by = affiliate.user_id
    )) then
    raise exception 'An accepted agreement with the verified owner is required' using errcode = '42501';
  end if;

  update public.affiliates set status = next_status, updated_at = now() where id = affiliate.id;
  update public.affiliate_publisher_intake set status = next_status, revision = revision + 1, updated_at = now() where id = intake;
  insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
    values (intake, actor, 'publisher_status_updated', jsonb_build_object('agreement_id', agreement_id, 'previous_status', current_record.status, 'status', next_status));
end;
$$;

create function public.create_affiliate_publisher_link(account uuid, actor uuid, campaign_key text)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  current_record public.affiliate_publisher_intake%rowtype;
  affiliate public.affiliates%rowtype;
  link_id uuid;
  code_id uuid;
  new_code text;
begin
  if campaign_key is null or campaign_key !~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$' then
    raise exception 'Invalid campaign' using errcode = '22023';
  end if;

  select * into current_record from public.affiliate_publisher_intake
    where affiliate_id = account and status = 'active' for share;
  if not found then raise exception 'Affiliate account unavailable' using errcode = '42501'; end if;

  select * into affiliate from public.affiliates where id = account and user_id = actor and status = 'active' for update;
  if not found or affiliate_publisher_private.verified_account(current_record.business_email) is distinct from actor then
    raise exception 'Affiliate account unavailable' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.affiliate_publisher_agreement_acceptances a
    where a.accepted_by = actor and a.agreement_version_id = (
      select v.id from public.affiliate_publisher_agreement_versions v
        where v.affiliate_id = account order by v.version desc limit 1
    )
  ) then raise exception 'An accepted agreement is required' using errcode = '42501'; end if;

  select l.id into link_id from public.affiliate_publisher_links l
    where l.affiliate_id = account and l.campaign = campaign_key;
  if found then return link_id; end if;
  if (select count(*) from public.affiliate_publisher_links where affiliate_id = account) >= 20 then
    raise exception 'Campaign limit reached' using errcode = '22023';
  end if;

  -- Inactive codes are owned by the publisher link. Generic signup and reward paths
  -- must never treat a publisher code as a legacy member or partner referral.
  new_code := 'SGPUB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24));
  insert into public.referral_codes
    (code, slug, owner_type, campaign_type, program_type, status, payout_eligible, source, campaign)
    values (new_code, lower(new_code), 'marketing_campaign', 'affiliate', 'campaign', 'inactive', false, 'affiliate_publisher', campaign_key)
    returning id into code_id;
  insert into public.affiliate_publisher_links (affiliate_id, referral_code_id, campaign)
    values (account, code_id, campaign_key) returning id into link_id;
  insert into public.affiliate_publisher_audit(intake_id, actor_id, event, details)
    values (current_record.id, actor, 'publisher_link_created', jsonb_build_object('link_id', link_id, 'campaign', campaign_key));
  return link_id;
end;
$$;

create function public.resolve_affiliate_publisher_link(publisher_code text)
returns table (code_id uuid, display_name text, campaign text, agreement_id uuid, attribution_days integer)
language sql stable security invoker set search_path = ''
as $$
  select r.id, a.display_name, l.campaign, v.id, v.attribution_days
    from public.affiliate_publisher_controls p
    join public.referral_codes r on r.code = upper(publisher_code) and r.status = 'inactive'
      and r.source = 'affiliate_publisher' and r.campaign_type = 'affiliate' and r.payout_eligible = false
    join public.affiliate_publisher_links l on l.referral_code_id = r.id
    join public.affiliates a on a.id = l.affiliate_id and a.status = 'active'
    join public.affiliate_publisher_intake i on i.affiliate_id = a.id and i.status = 'active'
    join public.affiliate_publisher_agreement_versions v on v.id = (
      select latest.id from public.affiliate_publisher_agreement_versions latest
        where latest.affiliate_id = a.id order by latest.version desc limit 1
    )
    join public.affiliate_publisher_agreement_acceptances aa on aa.accepted_by = a.user_id
      and aa.agreement_version_id = v.id
    where p.singleton and p.referral_tracking
      and affiliate_publisher_private.verified_account(i.business_email) = a.user_id;
$$;

create function public.record_affiliate_publisher_visit(publisher_code text, channel text, fingerprint text, claim_hash text default null)
returns integer language plpgsql security invoker set search_path = ''
as $$
declare
  link record;
begin
  if channel is null or channel not in ('link','qr','email')
    or fingerprint is null or fingerprint !~ '^[0-9a-f]{64}$'
    or (claim_hash is not null and claim_hash !~ '^[0-9a-f]{64}$') then return null; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and referral_tracking for share;
  if not found then return null; end if;

  select * into link from public.resolve_affiliate_publisher_link(publisher_code);
  if not found then return null; end if;

  perform pg_advisory_xact_lock(hashtextextended(link.code_id::text || ':' || fingerprint, 937147));
  if exists (
    select 1 from public.referral_clicks
    where referral_code_id = link.code_id and ip_hash = fingerprint and utm_source = 'affiliate_publisher'
      and created_at >= now() - interval '90 seconds'
  ) then return null; end if;

  insert into public.referral_clicks
    (referral_code_id, landing_page, utm_source, utm_medium, utm_campaign, ip_hash, publisher_claim_hash, publisher_agreement_id)
    values (link.code_id, '/r/' || upper(publisher_code), 'affiliate_publisher', channel, link.campaign,
      fingerprint, claim_hash, link.agreement_id);
  return link.attribution_days;
end;
$$;

create index affiliate_publisher_click_lookup_idx on public.referral_clicks (referral_code_id, ip_hash, created_at desc)
  where utm_source = 'affiliate_publisher';

create function public.list_affiliate_publisher_links(actor uuid)
returns table (id uuid, affiliate_id uuid, campaign text, code text, visits bigint, qr_visits bigint)
language sql stable security invoker set search_path = ''
as $$
  select l.id, l.affiliate_id, l.campaign, r.code, counts.visits, counts.qr_visits
    from public.affiliates a
    join public.affiliate_publisher_intake i on i.affiliate_id = a.id and i.status = 'active'
    join public.affiliate_publisher_links l on l.affiliate_id = a.id
    join public.referral_codes r on r.id = l.referral_code_id and r.status = 'inactive'
      and r.source = 'affiliate_publisher' and r.payout_eligible = false
    cross join lateral (
      select count(*) as visits, count(*) filter (where utm_medium = 'qr') as qr_visits
      from public.referral_clicks c where c.referral_code_id = l.referral_code_id
        and c.utm_source = 'affiliate_publisher' and c.created_at >= now() - interval '30 days'
    ) counts
    where a.user_id = actor and a.status = 'active'
      and affiliate_publisher_private.verified_account(i.business_email) = actor
    order by l.created_at, l.id;
$$;

revoke all on function public.set_affiliate_publisher_account_status(uuid,uuid,integer,text),
  public.create_affiliate_publisher_link(uuid,uuid,text),
  public.resolve_affiliate_publisher_link(text),
  public.record_affiliate_publisher_visit(text,text,text,text),
  public.list_affiliate_publisher_links(uuid)
  from public, anon, authenticated;
grant execute on function public.set_affiliate_publisher_account_status(uuid,uuid,integer,text),
  public.create_affiliate_publisher_link(uuid,uuid,text),
  public.resolve_affiliate_publisher_link(text),
  public.record_affiliate_publisher_visit(text,text,text,text),
  public.list_affiliate_publisher_links(uuid)
  to service_role;

commit;
