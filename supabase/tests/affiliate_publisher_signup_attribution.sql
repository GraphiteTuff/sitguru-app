-- Run only with synthetic accounts and isolated database fixtures.
begin;

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('fc2430e2-b33f-446c-8592-d1432f843dc5', 'staff@example.invalid', now(), now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc6', 'publisher@example.invalid', now(), now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc7', 'customer@example.invalid', now(), now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc8', 'legacy@example.invalid', now(), now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc9', 'old@example.invalid', now(), now() - interval '2 years'),
  ('fc2430e2-b33f-446c-8592-d1432f843dca', 'unconfirmed@example.invalid', null, now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dcb', 'second@example.invalid', now(), now());

set local role service_role;

do $$
declare
  staff uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc5';
  owner_id uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc6';
  customer uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc7';
  legacy uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc8';
  existing_customer uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc9';
  unverified uuid := 'fc2430e2-b33f-446c-8592-d1432f843dca';
  other_customer uuid := 'fc2430e2-b33f-446c-8592-d1432f843dcb';
  affiliate_id uuid;
  intake_id uuid;
  agreement_id uuid;
  link_id uuid;
  code text;
  click_hash text := repeat('b',64);
begin
  insert into public.affiliates(user_id, display_name, email, status)
    values (owner_id, 'Fixture Publisher', 'publisher@example.invalid', 'paused') returning id into affiliate_id;
  insert into public.affiliate_publisher_intake(organization_name, business_email, status, affiliate_id)
    values ('Fixture Publisher', 'publisher@example.invalid', 'onboarding', affiliate_id) returning id into intake_id;
  insert into public.affiliate_publisher_agreement_versions
    (affiliate_id, version, title, terms, rate_basis_points, attribution_days, hold_days, minimum_payout_cents, published_by)
    values (affiliate_id, 1, 'Fixture', 'Fixture agreement', 0, 30, 21, 2500, staff) returning id into agreement_id;
  perform public.accept_affiliate_publisher_agreement(agreement_id, owner_id);
  perform public.set_affiliate_publisher_account_status(intake_id, staff, 1, 'active');
  link_id := public.create_affiliate_publisher_link(affiliate_id, owner_id, 'fixture-campaign');

  select r.code into strict code from public.affiliate_publisher_links l
    join public.referral_codes r on r.id = l.referral_code_id where l.id = link_id;
  update public.affiliate_publisher_controls set referral_tracking = true where singleton;

  perform public.record_affiliate_publisher_visit(code, 'qr', repeat('a',64), click_hash);
  if public.claim_affiliate_publisher_signup(owner_id, click_hash)
    or public.claim_affiliate_publisher_signup(existing_customer, click_hash)
    or public.claim_affiliate_publisher_signup(unverified, click_hash) then
    raise exception 'Ineligible signup acquired a publisher claim';
  end if;

  insert into public.referral_conversions (referred_user_id, conversion_type, status)
    values (legacy, 'customer_signup', 'pending');
  if public.claim_affiliate_publisher_signup(legacy, click_hash) then
    raise exception 'Prior referral was replaced';
  end if;

  update public.affiliate_publisher_controls set referral_tracking = false where singleton;
  if public.claim_affiliate_publisher_signup(customer, click_hash) then
    raise exception 'Signup tracked while disabled';
  end if;
  update public.affiliate_publisher_controls set referral_tracking = true where singleton;

  if not public.claim_affiliate_publisher_signup(customer, click_hash)
    or not public.claim_affiliate_publisher_signup(customer, click_hash) then
    raise exception 'Eligible signup was not recorded or repeated safely';
  end if;
  if public.claim_affiliate_publisher_signup(other_customer, click_hash) then
    raise exception 'Click was reused for another signup';
  end if;
  if (select count(*) from public.referral_conversions
        where referred_user_id = customer and publisher_click_id is not null
          and publisher_agreement_id = agreement_id and status = 'pending') <> 1 then
    raise exception 'Missing immutable agreement reference or duplicate conversion';
  end if;
end;
$$;

set local role authenticated;
do $$ begin
  begin
    perform public.claim_affiliate_publisher_signup(gen_random_uuid(), repeat('f',64));
    raise exception 'Authenticated role invoked service-only attribution';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
