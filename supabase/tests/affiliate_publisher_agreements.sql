-- Run on an isolated database after applying both affiliate publisher migrations.
begin;

update public.affiliate_publisher_controls set public_visibility = true, public_enrollment = true where singleton;

insert into auth.users (id, email, email_confirmed_at) values
  ('fc2430e2-b33f-446c-8592-d1432f843dc5', 'staff@example.invalid', now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc6', 'publisher@example.invalid', now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc7', 'unconfirmed@example.invalid', null);

set local role authenticated;

do $$
begin
  begin
    perform affiliate_publisher_private.verified_account('publisher@example.invalid');
    raise exception 'Authenticated role queried private Auth lookup';
  exception when insufficient_privilege then null;
  end;
  begin
    select id from public.affiliate_publisher_agreement_versions;
    raise exception 'Authenticated role read agreement versions directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.accept_affiliate_publisher_agreement(gen_random_uuid(), gen_random_uuid());
    raise exception 'Authenticated role invoked service-only acceptance';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role service_role;

do $$
declare
  application jsonb := '{"organization_name":"Two Paws","contact_name":"Publisher Fixture","business_email":"publisher@example.invalid","website":"https://example.invalid","organization_type":"Publisher","geographic_audience":"Local","promotional_methods":"Newsletter","joining_reason":"Fixture","acknowledgment_version":"application-2026-11-28-v1"}';
  terms jsonb := '{"title":"Pilot draft fixture","terms":"Synthetic example agreement","rate_basis_points":2000,"attribution_days":30,"hold_days":21,"minimum_payout_cents":2500}';
  staff uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc5';
  owner_id uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc6';
  intake_id uuid;
  version_one uuid;
  version_two uuid;
begin
  if has_table_privilege('service_role', 'auth.users', 'SELECT') then
    raise exception 'Fixture must not grant service_role direct access to auth.users';
  end if;
  if affiliate_publisher_private.verified_account('unconfirmed@example.invalid') is not null then
    raise exception 'Unconfirmed account qualified for binding';
  end if;

  intake_id := public.submit_affiliate_publisher_application(application);
  perform public.record_affiliate_publisher_review(intake_id, staff, 1, 'review', 'Review began', '{}'::jsonb);
  perform public.decide_affiliate_publisher_application(intake_id, staff, 2, 'approved', 'Approved for onboarding');

  version_one := public.publish_affiliate_publisher_agreement(intake_id, staff, 3, terms);
  if not exists (
    select 1 from public.affiliates a join public.affiliate_publisher_intake i on i.affiliate_id = a.id
    where i.id = intake_id and i.status = 'onboarding' and a.user_id = owner_id and a.status = 'paused'
      and a.commission_value = 0
  ) then raise exception 'Publishing did not produce a paused, verified affiliate account'; end if;

  begin
    perform public.accept_affiliate_publisher_agreement(version_one, staff);
    raise exception 'Non-owner accepted the agreement';
  exception when insufficient_privilege then null;
  end;
  if not public.accept_affiliate_publisher_agreement(version_one, owner_id) then
    raise exception 'Owner did not accept agreement';
  end if;
  if public.accept_affiliate_publisher_agreement(version_one, owner_id) then
    raise exception 'Agreement was accepted twice';
  end if;

  version_two := public.publish_affiliate_publisher_agreement(intake_id, staff, 4, terms || '{"title":"Second edition"}');
  begin
    perform public.accept_affiliate_publisher_agreement(version_one, owner_id);
    raise exception 'Superseded agreement accepted';
  exception when serialization_failure then null;
  end;

  if not exists (select 1 from public.affiliate_publisher_agreement_versions where id = version_one
      and title = 'Pilot draft fixture' and version = 1)
    or not exists (select 1 from public.affiliate_publisher_agreement_versions where id = version_two
      and title = 'Second edition' and version = 2)
    or not exists (select 1 from public.affiliate_publisher_agreement_acceptances where agreement_version_id = version_one
      and accepted_by = owner_id and accepted_at is not null) then
    raise exception 'Agreement version or immutable acceptance history lost';
  end if;

  begin
    perform public.update_affiliate_publisher_visibility(staff, 1, false, true, true);
    raise exception 'Enrollment opened with staff review disabled';
  exception when invalid_parameter_value then null;
  end;
  perform public.update_affiliate_publisher_visibility(staff, 1, false, false, false);
  if not exists (
    select 1 from public.affiliate_publisher_controls where singleton and revision = 2
      and not internal_visibility and not public_visibility and not public_enrollment
      and not referral_tracking and not commission_accrual and not payout_processing and not automatic_payouts
  ) then raise exception 'Visibility update changed unrelated controls'; end if;
  if not exists (select 1 from public.affiliate_publisher_audit where event = 'visibility_updated' and actor_id = staff) then
    raise exception 'Visibility update missing audit history';
  end if;

  begin
    update public.affiliate_publisher_agreement_versions set title = 'Changed' where id = version_one;
    raise exception 'Service role modified an agreement version directly';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
