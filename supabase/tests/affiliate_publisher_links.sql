-- Run only on an isolated database with synthetic auth users.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('fc2430e2-b33f-446c-8592-d1432f843dc5', 'staff@example.invalid', now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc6', 'publisher@example.invalid', now());

set local role service_role;

do $$
declare
  staff uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc5';
  owner_id uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc6';
  affiliate_id uuid;
  intake_id uuid;
  agreement_id uuid;
  link_id uuid;
  code text;
begin
  insert into public.affiliates(user_id, display_name, email, status)
    values (owner_id, 'Fixture Publisher', 'publisher@example.invalid', 'paused') returning id into affiliate_id;
  insert into public.affiliate_publisher_intake(organization_name, business_email, status, affiliate_id)
    values ('Fixture Publisher', 'publisher@example.invalid', 'onboarding', affiliate_id) returning id into intake_id;
  insert into public.affiliate_publisher_agreement_versions
    (affiliate_id, version, title, terms, rate_basis_points, attribution_days, hold_days, minimum_payout_cents, published_by)
    values (affiliate_id, 1, 'Fixture', 'Fixture agreement', 0, 30, 21, 2500, staff) returning id into agreement_id;

  begin
    perform public.set_affiliate_publisher_account_status(intake_id, staff, 1, 'active');
    raise exception 'Activated before agreement acceptance';
  exception when insufficient_privilege then null;
  end;

  perform public.accept_affiliate_publisher_agreement(agreement_id, owner_id);
  perform public.set_affiliate_publisher_account_status(intake_id, staff, 1, 'active');

  begin
    perform public.create_affiliate_publisher_link(affiliate_id, staff, 'spring-newsletter');
    raise exception 'Actor created a link for another account';
  exception when insufficient_privilege then null;
  end;

  link_id := public.create_affiliate_publisher_link(affiliate_id, owner_id, 'spring-newsletter');
  if public.create_affiliate_publisher_link(affiliate_id, owner_id, 'spring-newsletter') is distinct from link_id then
    raise exception 'Campaign link retry did not reuse the existing code';
  end if;
  if exists (select 1 from public.list_affiliate_publisher_links(staff)) then
    raise exception 'Actor viewed another publisher campaign';
  end if;
  select r.code into strict code from public.affiliate_publisher_links l
    join public.referral_codes r on r.id = l.referral_code_id
    where l.id = link_id and r.status = 'inactive' and not r.payout_eligible;

  if exists (select 1 from public.resolve_affiliate_publisher_link(code))
    or public.record_affiliate_publisher_visit(code, 'qr', repeat('a', 64)) is not null then
    raise exception 'Affiliate tracking ran with tracking disabled';
  end if;

  update public.affiliate_publisher_controls set referral_tracking = true where singleton;
  if not exists (select 1 from public.resolve_affiliate_publisher_link(lower(code))) then
    raise exception 'Publisher code did not resolve';
  end if;
  if public.record_affiliate_publisher_visit(code, 'qr', repeat('a', 64)) is distinct from 30 then
    raise exception 'Eligible visit was not recorded';
  end if;
  if public.record_affiliate_publisher_visit(code, 'email', repeat('a', 64)) is not null then
    raise exception 'Repeated visit via another channel was recorded';
  end if;
  if not exists (select 1 from public.list_affiliate_publisher_links(owner_id) where visits = 1 and qr_visits = 1) then
    raise exception 'Publisher visit counts do not match the recorded visits';
  end if;

  perform public.set_affiliate_publisher_account_status(intake_id, staff, 2, 'paused');
  if exists (select 1 from public.resolve_affiliate_publisher_link(code))
    or public.record_affiliate_publisher_visit(code, 'qr', repeat('b', 64)) is not null then
    raise exception 'Paused publisher retained referral tracking';
  end if;
end;
$$;

set local role authenticated;

do $$
begin
  begin
    perform public.record_affiliate_publisher_visit('SGPUB-000000000000000000000000', 'qr', repeat('a', 64));
    raise exception 'Authenticated role invoked service-only tracking';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
