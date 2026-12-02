begin;

alter table public.referral_conversions
  add column publisher_click_id uuid references public.referral_clicks(id) on delete restrict,
  add column publisher_agreement_id uuid references public.affiliate_publisher_agreement_versions(id) on delete restrict,
  add constraint affiliate_publisher_conversion_inputs check (
    (publisher_click_id is null and publisher_agreement_id is null)
    or (publisher_click_id is not null and publisher_agreement_id is not null
        and conversion_type = 'customer_signup' and referral_code_id is not null)
  );

create unique index affiliate_publisher_conversion_customer_idx on public.referral_conversions (referred_user_id)
  where publisher_click_id is not null;
create unique index affiliate_publisher_conversion_click_idx on public.referral_conversions (publisher_click_id)
  where publisher_click_id is not null;

-- The caller already authenticates the session. Return only whether its account
-- was created after the consented visit and has a verified Auth channel.
create function affiliate_publisher_private.eligible_signup(actor uuid, publisher_email text, clicked_at timestamptz)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u where u.id = actor and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
      and lower(coalesce(u.email, '')) <> lower(publisher_email)
      and u.created_at >= clicked_at
  );
$$;
revoke all on function affiliate_publisher_private.eligible_signup(uuid,text,timestamptz) from public, anon, authenticated;
grant execute on function affiliate_publisher_private.eligible_signup(uuid,text,timestamptz) to service_role;

create function public.claim_affiliate_publisher_signup(actor uuid, claim_hash text)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
  visit record;
  conversion_id uuid;
begin
  if actor is null or claim_hash is null or claim_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and referral_tracking for share;
  if not found then return false; end if;

  select c.id as click_id, c.created_at as clicked_at, r.id as code_id,
      v.id as agreement_id, a.user_id as publisher_user, i.business_email as publisher_email
    into visit
    from public.referral_clicks c
    join public.referral_codes r on r.id = c.referral_code_id
    join lateral public.resolve_affiliate_publisher_link(r.code) resolved on resolved.code_id = r.id
    join public.affiliate_publisher_agreement_versions v on v.id = c.publisher_agreement_id
      and v.id = resolved.agreement_id
    join public.affiliates a on a.id = v.affiliate_id
    join public.affiliate_publisher_intake i on i.affiliate_id = a.id
    where c.publisher_claim_hash = claim_hash and c.utm_source = 'affiliate_publisher'
      and c.created_at + make_interval(days => v.attribution_days) >= now();
  if not found or visit.publisher_user = actor
    or not affiliate_publisher_private.eligible_signup(actor, visit.publisher_email, visit.clicked_at) then return false; end if;

  perform pg_advisory_xact_lock(hashtextextended(actor::text, 1240735));
  if exists (select 1 from public.referral_conversions where referred_user_id = actor and publisher_click_id = visit.click_id) then return true; end if;

  -- Existing program activity is preserved. No publisher claim replaces a
  -- recorded relationship or a conversion created by another program.
  if exists (select 1 from public.pawperks_referral_relationships where referred_user_id = actor)
    or exists (select 1 from public.referrals where referred_user_id = actor)
    or exists (select 1 from public.referral_activity where referred_user_id = actor)
    or exists (select 1 from public.petperks_referrals where referred_user_id = actor)
    or exists (select 1 from public.ambassador_referrals where referred_user_id = actor)
    or exists (select 1 from public.guru_referrals where referred_user_id = actor)
    or exists (select 1 from public.referral_conversions where referred_user_id = actor) then return false; end if;

  insert into public.referral_conversions
    (referral_code_id, referred_user_id, conversion_type, status, publisher_click_id, publisher_agreement_id)
    values (visit.code_id, actor, 'customer_signup', 'pending', visit.click_id, visit.agreement_id)
    on conflict do nothing returning id into conversion_id;
  return conversion_id is not null;
end;
$$;

revoke all on function public.claim_affiliate_publisher_signup(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_affiliate_publisher_signup(uuid,text) to service_role;

commit;
