-- Run against an isolated database after applying the affiliate intake migration.
begin;

do $$
begin
  if not exists (
    select 1 from public.affiliate_publisher_controls
    where singleton and internal_visibility and not public_visibility and not public_enrollment
    and not referral_tracking and not commission_accrual and not payout_processing and not automatic_payouts
  ) then raise exception 'Unexpected initial controls'; end if;

  if exists (
    select 1 from pg_class where oid in (
      'public.affiliate_publisher_controls'::regclass, 'public.affiliate_publisher_intake'::regclass,
      'public.affiliate_publisher_audit'::regclass
    ) and not relrowsecurity
  ) then raise exception 'Expected RLS on affiliate tables'; end if;

  if not exists (
    select 1 from public.affiliate_publisher_intake where prospect_key = 'dog boarding directory'
    and status = 'prospect' and research->>'recommendation' = 'Awaiting research and approval'
    and business_email is null and website is null
  ) then raise exception 'Expected uncontacted pilot prospect'; end if;

  begin
    perform public.submit_affiliate_publisher_application('{}'::jsonb);
    raise exception 'Disabled intake accepted a direct RPC';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;

do $$
begin
  begin
    select id from public.affiliate_publisher_intake;
    raise exception 'Anonymous role read intake data';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.partner_applications (applicant_type, contact_name, email, city)
      values ('affiliate', 'Fixture', 'legacy-blocked@example.invalid', 'Fixture city');
    raise exception 'Legacy intake allowed a direct anonymous affiliate insert';
  exception when insufficient_privilege then null;
  end;

  insert into public.partner_applications (applicant_type, contact_name, email, city)
    values ('local_partner', 'Fixture', 'legacy-local@example.invalid', 'Fixture city');
end;
$$;

reset role;
update public.affiliate_publisher_controls set public_visibility = true, public_enrollment = true where singleton;
set local role authenticated;

do $$
begin
  begin
    perform public.submit_affiliate_publisher_application('{}'::jsonb);
    raise exception 'Authenticated role invoked service-only RPC';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.partner_applications (applicant_type, contact_name, email, city)
      values ('affiliate', 'Fixture', 'legacy-blocked@example.invalid', 'Fixture city');
    raise exception 'Legacy intake allowed a direct authenticated affiliate insert';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
insert into auth.users (id) values ('fc2430e2-b33f-446c-8592-d1432f843dc5');
set local role service_role;

do $$
declare
  application jsonb := '{"organization_name":"Fixture Publisher","contact_name":"Fixture Contact","business_email":"fixture@example.invalid","website":"https://example.invalid","organization_type":"Publisher","geographic_audience":"Local","promotional_methods":"Article","joining_reason":"Fixture","acknowledgment_version":"application-2026-11-28-v1"}';
  created uuid;
  actor uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc5';
  pilot uuid;
begin
  created := public.submit_affiliate_publisher_application(application);
  if created is null or not exists (
    select 1 from public.affiliate_publisher_intake where id = created and status = 'received'
    and acknowledgment_version = 'application-2026-11-28-v1' and acknowledged_at is not null
  ) then raise exception 'Application or acknowledgment missing'; end if;

  if public.submit_affiliate_publisher_application(application) is not null then
    raise exception 'Duplicate submission created a second application';
  end if;

  if (select count(*) from public.affiliate_publisher_audit where intake_id = created and event = 'application_received') <> 1 then
    raise exception 'Application must create exactly one audit event';
  end if;

  perform public.record_affiliate_publisher_review(created, actor, 1, 'review', 'Review began', '{}'::jsonb);
  begin
    perform public.decide_affiliate_publisher_application(created, actor, 1, 'approved', 'Stale revision');
    raise exception 'Stale review revision was accepted';
  exception when serialization_failure then null;
  end;

  perform public.decide_affiliate_publisher_application(created, actor, 2, 'approved', 'Approved for onboarding');
  if not exists (
    select 1 from public.affiliate_publisher_intake where id = created and status = 'approved' and revision = 3
  ) then raise exception 'Expected reviewed application to be approved'; end if;

  select id into pilot from public.affiliate_publisher_intake where prospect_key = 'dog boarding directory';
  begin
    perform public.decide_affiliate_publisher_application(pilot, actor, 1, 'approved', 'No application');
    raise exception 'Prospect was approved without an application';
  exception when invalid_parameter_value then null;
  end;
end;
$$;

rollback;
