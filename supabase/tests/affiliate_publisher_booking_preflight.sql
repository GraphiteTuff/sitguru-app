-- Run only with synthetic payment and booking fixtures.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('fc2430e2-b33f-446c-8592-d1432f843dc6', 'publisher@example.invalid', now()),
  ('fc2430e2-b33f-446c-8592-d1432f843dc7', 'customer@example.invalid', now());
insert into public.gurus (id) values ('fc2430e2-b33f-446c-8592-d1432f843dca');

set local role service_role;
do $$
declare
  owner_id uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc6';
  customer uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc7';
  affiliate_id uuid;
  agreement_id uuid;
  code_id uuid;
  click_id uuid;
  booking_id uuid;
  payment_id uuid;
  result jsonb;
begin
  insert into public.affiliates(user_id, display_name, email, status)
    values (owner_id, 'Fixture Publisher', 'publisher@example.invalid', 'active') returning id into affiliate_id;
  insert into public.affiliate_publisher_intake(organization_name, business_email, status, affiliate_id)
    values ('Fixture Publisher', 'publisher@example.invalid', 'active', affiliate_id);
  insert into public.affiliate_publisher_agreement_versions
    (affiliate_id, version, title, terms, rate_basis_points, attribution_days, hold_days, minimum_payout_cents, published_by)
    values (affiliate_id, 1, 'Fixture', 'Fixture agreement', 2000, 30, 21, 2500, owner_id) returning id into agreement_id;
  insert into public.affiliate_publisher_agreement_acceptances (agreement_version_id, accepted_by) values (agreement_id, owner_id);
  insert into public.referral_codes (code, owner_type, status)
    values ('SGPUB-111111111111111111111111', 'marketing_campaign', 'inactive') returning id into code_id;
  insert into public.affiliate_publisher_links (affiliate_id, referral_code_id, campaign) values (affiliate_id, code_id, 'fixture');
  insert into public.referral_clicks (referral_code_id, publisher_agreement_id) values (code_id, agreement_id) returning id into click_id;
  insert into public.referral_conversions
    (referred_user_id, referral_code_id, conversion_type, status, publisher_click_id, publisher_agreement_id)
    values (customer, code_id, 'customer_signup', 'pending', click_id, agreement_id);
  insert into public.bookings (customer_id, sitter_id, status, booking_status, payment_status)
    values (customer, 'fc2430e2-b33f-446c-8592-d1432f843dca', 'completed', 'completed', 'paid') returning id into booking_id;

  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'payment_review' then
    raise exception 'Missing payment did not fail closed';
  end if;
  insert into public.booking_payments
    (booking_id, customer_id, provider, currency, status, paid_at, amount_cents, marketplace_support_cents, stripe_charge_id)
    values (booking_id::text, customer, 'stripe', 'usd', 'paid', now(), 20000, 3000, 'ch_fixture') returning id into payment_id;
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'stripe_fee_unavailable' then
    raise exception 'Missing Stripe fee did not fail closed';
  end if;

  -- The Stripe sync may supply the charge ID on the balance transaction.
  insert into public.stripe_balance_transactions (stripe_balance_transaction_id, stripe_source_id)
    values ('txn_fixture', 'ch_fixture');
  insert into public.stripe_transactions
    (stripe_transaction_id, stripe_balance_transaction_id, currency, type, status, amount_cents, fee_cents, net_cents, available_on)
    values ('ch_fixture', 'txn_fixture', 'usd', 'payment', 'paid', 20000, 600, 19400, current_date);
  result := public.inspect_affiliate_publisher_booking(booking_id);
  if result->>'status' is distinct from 'evidence_matched' or (result->>'candidate_commission_cents')::integer is distinct from 480 then
    raise exception 'Commission evidence does not match integer cents fixture';
  end if;

  update public.booking_payments set provider = 'paypal', paypal_capture_id = 'fixture-capture',
    metadata = '{"paypal_fee_cents":0}' where id = payment_id;
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'paypal_cost_unavailable' then
    raise exception 'A historical PayPal fee without verified capture evidence was accepted';
  end if;
  update public.booking_payments set metadata =
    '{"paypal_event_type":"CHECKOUT.ORDER.COMPLETED","paypal_capture_evidence":{"event_type":"PAYMENT.CAPTURE.COMPLETED","event_id":"WH-fixture","capture_id":"fixture-capture","currency":"usd","gross_cents":20000,"processing_cost_cents":600,"net_cents":19400}}'
    where id = payment_id;
  result := public.inspect_affiliate_publisher_booking(booking_id);
  if result->>'payment_provider' is distinct from 'paypal' or (result->>'candidate_commission_cents')::integer is distinct from 480 then
    raise exception 'PayPal capture evidence did not reconcile to the fixture';
  end if;

  update public.bookings set created_at = now() - interval '1 day' where id = booking_id;
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'attribution_unavailable' then
    raise exception 'A booking predating signup acquired a commission estimate';
  end if;
  update public.bookings set created_at = now() where id = booking_id;

  update public.booking_payments set status = 'partially_refunded', refund_amount_cents = 100 where id = payment_id;
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'refund_or_dispute_review' then
    raise exception 'Partial refund requires review';
  end if;
  update public.booking_payments set status = 'disputed', refund_amount_cents = 0, dispute_amount_cents = 20000 where id = payment_id;
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'refund_or_dispute_review' then
    raise exception 'Dispute requires review';
  end if;
  insert into public.commission_ledger (booking_id) values (booking_id);
  if public.inspect_affiliate_publisher_booking(booking_id)->>'status' is distinct from 'compensation_review' then
    raise exception 'Existing commission was not identified';
  end if;
end;
$$;

set local role anon;
do $$ begin
  begin
    perform public.inspect_affiliate_publisher_booking(gen_random_uuid());
    raise exception 'Public role inspected payment evidence';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
