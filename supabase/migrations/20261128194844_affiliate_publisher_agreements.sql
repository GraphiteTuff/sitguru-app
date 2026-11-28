begin;

alter table public.affiliate_publisher_intake
  add column affiliate_id uuid unique references public.affiliates(id) on delete restrict;

create table public.affiliate_publisher_agreement_versions (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates(id) on delete restrict,
  version integer not null check (version > 0),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  terms text not null check (char_length(btrim(terms)) between 1 and 20000),
  rate_basis_points integer not null check (rate_basis_points between 0 and 10000),
  attribution_days integer not null check (attribution_days between 1 and 365),
  hold_days integer not null check (hold_days between 1 and 365),
  minimum_payout_cents integer not null check (minimum_payout_cents between 0 and 1000000),
  published_by uuid not null,
  published_at timestamptz not null default now(),
  unique (affiliate_id, version)
);

create table public.affiliate_publisher_agreement_acceptances (
  agreement_version_id uuid primary key references public.affiliate_publisher_agreement_versions(id) on delete restrict,
  accepted_by uuid not null,
  accepted_at timestamptz not null default now()
);

alter table public.affiliate_publisher_agreement_versions enable row level security;
alter table public.affiliate_publisher_agreement_acceptances enable row level security;

revoke all on public.affiliate_publisher_agreement_versions, public.affiliate_publisher_agreement_acceptances
  from public, anon, authenticated, service_role;
grant select, insert on public.affiliate_publisher_agreement_versions, public.affiliate_publisher_agreement_acceptances to service_role;

create schema affiliate_publisher_private;
revoke all on schema affiliate_publisher_private from public, anon, authenticated;
grant usage on schema affiliate_publisher_private to service_role;

-- Auth tables are intentionally unavailable to invoker functions running as service_role.
create function affiliate_publisher_private.verified_account(business_email text)
returns uuid language sql stable security definer set search_path = ''
as $$
  select case when count(*) = 1 then (array_agg(u.id))[1] end
    from auth.users u
    where lower(u.email) = lower(business_email) and u.email_confirmed_at is not null
      and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now());
$$;
revoke all on function affiliate_publisher_private.verified_account(text) from public, anon, authenticated;
grant execute on function affiliate_publisher_private.verified_account(text) to service_role;

create function public.publish_affiliate_publisher_agreement(
  intake uuid, actor uuid, expected_revision integer, agreement jsonb
) returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  current_record public.affiliate_publisher_intake%rowtype;
  active_affiliate uuid;
  account_id uuid;
  next_version integer;
  version_id uuid;
begin
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility for share;
  if not found then raise exception 'Internal program is disabled' using errcode = '42501'; end if;

  select * into strict current_record from public.affiliate_publisher_intake where id = intake for update;
  if current_record.revision is distinct from expected_revision then
    raise exception 'This application was already updated' using errcode = '40001';
  end if;
  if current_record.status not in ('approved','onboarding') or current_record.business_email is null or actor is null then
    raise exception 'Approved application required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(lower(current_record.business_email), 293070));

  account_id := affiliate_publisher_private.verified_account(current_record.business_email);
  if account_id is null then
    raise exception 'Verified SitGuru account required' using errcode = 'P0002';
  end if;

  active_affiliate := current_record.affiliate_id;
  if active_affiliate is null then
    if exists (select 1 from public.affiliates where user_id = account_id or lower(email) = lower(current_record.business_email)) then
      raise exception 'Existing affiliate record requires reconciliation' using errcode = '23505';
    end if;
    insert into public.affiliates (user_id, display_name, email, website, status, commission_type, commission_value, approved_by)
    values (account_id, current_record.organization_name, current_record.business_email, current_record.website,
      'paused', 'manual', 0, actor) returning id into active_affiliate;
  elsif not exists (
    select 1 from public.affiliates where id = active_affiliate and user_id = account_id and status = 'paused'
  ) then
    raise exception 'Affiliate account or status changed' using errcode = '22023';
  end if;

  select coalesce(max(version),0) + 1 into next_version
    from public.affiliate_publisher_agreement_versions where affiliate_id = active_affiliate;

  insert into public.affiliate_publisher_agreement_versions (
    affiliate_id, version, title, terms, rate_basis_points, attribution_days, hold_days,
    minimum_payout_cents, published_by
  ) values (
    active_affiliate, next_version, btrim(agreement->>'title'), btrim(agreement->>'terms'),
    (agreement->>'rate_basis_points')::integer, (agreement->>'attribution_days')::integer,
    (agreement->>'hold_days')::integer, (agreement->>'minimum_payout_cents')::integer, actor
  ) returning id into version_id;

  update public.affiliate_publisher_intake set affiliate_id = active_affiliate, status = 'onboarding',
    revision = revision + 1, updated_at = now() where id = intake;

  insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
    values (intake, actor, 'agreement_published', jsonb_build_object('version_id', version_id, 'version', next_version));
  return version_id;
end;
$$;

create function public.accept_affiliate_publisher_agreement(agreement_version uuid, actor uuid)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
  agreement public.affiliate_publisher_agreement_versions%rowtype;
  current_record public.affiliate_publisher_intake%rowtype;
  inserted boolean;
begin
  select * into agreement from public.affiliate_publisher_agreement_versions where id = agreement_version;
  if not found then raise exception 'Agreement unavailable' using errcode = '42501'; end if;

  select i.* into current_record from public.affiliate_publisher_intake i
    join public.affiliates a on a.id = i.affiliate_id
    where i.affiliate_id = agreement.affiliate_id and i.status = 'onboarding' and a.status = 'paused'
      and a.user_id = actor and affiliate_publisher_private.verified_account(i.business_email) = actor
    for update of i;
  if not found then raise exception 'Agreement unavailable' using errcode = '42501'; end if;

  if exists (select 1 from public.affiliate_publisher_agreement_versions
    where affiliate_id = agreement.affiliate_id and version > agreement.version) then
    raise exception 'A newer agreement is available' using errcode = '40001';
  end if;

  insert into public.affiliate_publisher_agreement_acceptances (agreement_version_id, accepted_by)
    values (agreement.id, actor) on conflict do nothing returning true into inserted;
  if not coalesce(inserted, false) then return false; end if;

  insert into public.affiliate_publisher_audit (intake_id, actor_id, event, details)
    values (current_record.id, actor, 'agreement_accepted',
      jsonb_build_object('version_id', agreement.id, 'version', agreement.version));
  return true;
end;
$$;

create function public.update_affiliate_publisher_visibility(
  actor uuid, expected_revision integer, internal_enabled boolean,
  public_enabled boolean, enrollment_enabled boolean
) returns void language plpgsql security invoker set search_path = ''
as $$
declare
  prior public.affiliate_publisher_controls%rowtype;
begin
  select * into strict prior from public.affiliate_publisher_controls where singleton for update;
  if prior.revision is distinct from expected_revision then
    raise exception 'Program settings were already updated' using errcode = '40001';
  end if;
  if actor is null or internal_enabled is null or public_enabled is null or enrollment_enabled is null
    or (enrollment_enabled and (not public_enabled or not internal_enabled)) then
    raise exception 'Enrollment requires a visible program and a staffed review queue' using errcode = '22023';
  end if;

  update public.affiliate_publisher_controls
    set internal_visibility = internal_enabled, public_visibility = public_enabled,
    public_enrollment = enrollment_enabled, revision = revision + 1 where singleton;
  insert into public.affiliate_publisher_audit (actor_id, event, details)
    values (actor, 'visibility_updated', jsonb_build_object(
      'previous', jsonb_build_object('internal', prior.internal_visibility, 'public', prior.public_visibility, 'enrollment', prior.public_enrollment),
      'current', jsonb_build_object('internal', internal_enabled, 'public', public_enabled, 'enrollment', enrollment_enabled)
    ));
end;
$$;

revoke all on function public.publish_affiliate_publisher_agreement(uuid,uuid,integer,jsonb),
  public.accept_affiliate_publisher_agreement(uuid,uuid),
  public.update_affiliate_publisher_visibility(uuid,integer,boolean,boolean,boolean) from public, anon, authenticated;
grant execute on function public.publish_affiliate_publisher_agreement(uuid,uuid,integer,jsonb),
  public.accept_affiliate_publisher_agreement(uuid,uuid),
  public.update_affiliate_publisher_visibility(uuid,integer,boolean,boolean,boolean) to service_role;

commit;
