-- Synthetic booking, Stripe, and payout receipts. Never run in production.
begin;

do $$
declare
  owner_id uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc6';
  customer uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc7';
  finance_one uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc8';
  finance_two uuid := 'fc2430e2-b33f-446c-8592-d1432f843dc9';
  affiliate_key uuid;
  agreement_key uuid;
  code_key uuid;
  click_key uuid;
  booking_key uuid;
  payment_key uuid;
  ledger_key uuid;
  batch_key uuid;
  result jsonb;
  review_status text;
  batch_status text;
begin
  insert into auth.users (id,email,email_confirmed_at) values
    (owner_id,'publisher@example.invalid',now()),(customer,'customer@example.invalid',now()),
    (finance_one,'finance1@example.invalid',now()),(finance_two,'finance2@example.invalid',now());
  insert into public.gurus (id) values ('fc2430e2-b33f-446c-8592-d1432f843dca');
  insert into public.affiliates(user_id, display_name, email, status) values (owner_id,'Fixture Publisher','publisher@example.invalid','active') returning id into affiliate_key;
  insert into public.affiliate_publisher_intake(organization_name,business_email,status,affiliate_id)
    values ('Fixture Publisher','publisher@example.invalid','active',affiliate_key);
  insert into public.affiliate_publisher_agreement_versions
    (affiliate_id,version,title,terms,rate_basis_points,attribution_days,hold_days,minimum_payout_cents,published_by)
    values (affiliate_key,1,'Fixture','Fixture agreement',2000,30,21,400,finance_one) returning id into agreement_key;
  insert into public.affiliate_publisher_agreement_acceptances values (agreement_key,owner_id,now());
  insert into public.referral_codes(code,owner_type,status) values ('SGPUB-222222222222222222222222','marketing_campaign','inactive') returning id into code_key;
  insert into public.affiliate_publisher_links(affiliate_id,referral_code_id,campaign) values (affiliate_key,code_key,'fixture');
  insert into public.referral_clicks(referral_code_id,publisher_agreement_id) values(code_key,agreement_key) returning id into click_key;
  insert into public.referral_conversions(referred_user_id,referral_code_id,conversion_type,status,publisher_click_id,publisher_agreement_id)
    values(customer,code_key,'customer_signup','pending',click_key,agreement_key);
  insert into public.bookings(customer_id,sitter_id,status,booking_status,payment_status)
    values(customer,'fc2430e2-b33f-446c-8592-d1432f843dca','completed','completed','paid') returning id into booking_key;
  insert into public.booking_payments(booking_id,customer_id,provider,currency,status,paid_at,amount_cents,marketplace_support_cents,stripe_charge_id)
    values(booking_key::text,customer,'stripe','usd','paid',now(),20000,3000,'ch_affiliate_fixture') returning id into payment_key;
  insert into public.stripe_transactions
    (stripe_transaction_id,stripe_charge_id,currency,type,status,amount_cents,fee_cents,net_cents,available_on)
    values('ch_affiliate_fixture','ch_affiliate_fixture','usd','payment','paid',20000,600,19400,current_date);

  if public.post_affiliate_publisher_commission(booking_key,finance_one)->>'status' is distinct from 'disabled' then
    raise exception 'Commission posted with flag off';
  end if;
  begin
    perform public.update_affiliate_publisher_financial_controls(finance_one,1,false,true,true);
    raise exception 'Controls accepted an invalid enablement sequence';
  exception when invalid_parameter_value then null;
  end;
  perform public.update_affiliate_publisher_financial_controls(finance_one,1,true,true,false);
  result := public.post_affiliate_publisher_commission(booking_key,finance_one);
  ledger_key := (result->>'ledger_id')::uuid;
  if result->>'status' is distinct from 'posted' or ledger_key is null then raise exception 'Commission did not post %',result; end if;
  if public.post_affiliate_publisher_commission(booking_key,finance_one)->>'status' is distinct from 'already_posted' then
    raise exception 'Duplicate booking post was not idempotent';
  end if;
  if (select commission_amount from public.commission_ledger where id=ledger_key) is distinct from 4.80 then
    raise exception 'Whole-cent commission missing from shared ledger';
  end if;
  if public.review_affiliate_publisher_commission(ledger_key,finance_one,'approve') is distinct from 'settlement_hold' then
    raise exception 'Agreement hold was bypassed';
  end if;
  update public.booking_payments set status='partially_refunded',refund_amount_cents=100 where id=payment_key;
  if public.review_affiliate_publisher_commission(ledger_key,finance_one,'reconcile') is distinct from 'on_hold' then
    raise exception 'Partial refund became payable without review';
  end if;

  update public.booking_payments set status='paid',refund_amount_cents=0 where id=payment_key;
  update public.affiliate_publisher_commission_claims set payable_after=now()-interval '1 hour' where ledger_id=ledger_key;
  if public.review_affiliate_publisher_commission(ledger_key,finance_one,'approve') is distinct from 'approved' then
    raise exception 'Verified held commission did not approve after hold';
  end if;
  if public.queue_affiliate_publisher_payout(affiliate_key,finance_one)->>'status' is distinct from 'disabled' then
    raise exception 'Payout flag was bypassed';
  end if;
  perform public.update_affiliate_publisher_financial_controls(finance_one,2,true,true,true);
  result := public.queue_affiliate_publisher_payout(affiliate_key,finance_one);
  batch_key := (result->>'payout_id')::uuid;
  if result->>'status' is distinct from 'batch_approved' or batch_key is null then raise exception 'Payout batch did not approve %',result; end if;
  if public.queue_affiliate_publisher_payout(affiliate_key,finance_one)->>'status' is distinct from 'batch_exists' then
    raise exception 'Duplicate payout batch was approved';
  end if;
  update public.booking_payments set status='disputed',dispute_amount_cents=200 where id=payment_key;
  review_status := public.review_affiliate_publisher_commission(ledger_key,finance_one,'reconcile');
  select status into batch_status from public.partner_payouts where id=batch_key;
  if review_status is distinct from 'on_hold' or batch_status is distinct from 'cancelled' then
    raise exception 'An in-flight dispute did not cancel the unpaid payout approval, commission %, batch %', review_status, batch_status;
  end if;
  if public.record_affiliate_publisher_payout(batch_key,finance_two,'paypal','fixture-reference',480) is distinct from 'payout_review' then
    raise exception 'A cancelled payout approval was used';
  end if;
  update public.booking_payments set status='paid',dispute_amount_cents=0 where id=payment_key;
  perform public.review_affiliate_publisher_commission(ledger_key,finance_one,'approve');
  result := public.queue_affiliate_publisher_payout(affiliate_key,finance_one);
  batch_key := (result->>'payout_id')::uuid;
  if result->>'status' is distinct from 'batch_approved' or batch_key is null then
    raise exception 'A resolved hold could not be rebatch-approved';
  end if;

  if public.record_affiliate_publisher_payout(batch_key,finance_one,'paypal','fixture-reference',480) is distinct from 'separate_finance_reviewer_required' then
    raise exception 'Paying reviewer was allowed to approve and confirm';
  end if;
  if public.record_affiliate_publisher_payout(batch_key,finance_two,'paypal','fixture-reference',481) is distinct from 'payout_review' then
    raise exception 'Mismatched external payout amount passed';
  end if;
  if public.record_affiliate_publisher_payout(batch_key,finance_two,'paypal','fixture-reference',480) is distinct from 'paid'
    or public.record_affiliate_publisher_payout(batch_key,finance_two,'paypal','fixture-reference',480) is distinct from 'paid' then
    raise exception 'Confirmed payout was not idempotent';
  end if;

  update public.booking_payments set status='refunded',refund_amount_cents=20000 where id=payment_key;
  if public.review_affiliate_publisher_commission(ledger_key,finance_one,'reconcile') is distinct from 'reversed'
    or public.review_affiliate_publisher_commission(ledger_key,finance_one,'reconcile') is distinct from 'reversed' then
    raise exception 'Full refund did not reverse once';
  end if;
  if (select paid_at from public.commission_ledger where id=ledger_key) is null
    or (select count(*) from public.financial_ledger_entries where source_id in (ledger_key,batch_key)) <> 6
    or (select sum(debit-credit) from public.financial_ledger_entries where source_id in (ledger_key,batch_key)) <> 0
    or not exists(select 1 from public.financial_ledger_entries where source_id=ledger_key and account_name='Affiliate commission recoverable' and debit=4.80) then
    raise exception 'Paid reversal failed to preserve paid history and balanced accounting';
  end if;
end;
$$;

set local role authenticated;
do $$ begin
  begin
    perform public.post_affiliate_publisher_commission(gen_random_uuid(),gen_random_uuid());
    raise exception 'Authenticated member posted a commission';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
