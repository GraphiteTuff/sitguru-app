begin;

-- Evidence preview for authorized Finance users. This function does not post
-- transactions or apply payout approvals.
create function public.inspect_affiliate_publisher_booking(target_booking uuid, prior_commission uuid default null)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $$
declare
  booking public.bookings%rowtype;
  customer uuid;
  conversion record;
  payment public.booking_payments%rowtype;
  stripe_row public.stripe_transactions%rowtype;
  matches integer;
  candidate bigint;
  processing_cost bigint;
  paypal_evidence jsonb;
begin
  select * into booking from public.bookings where id = target_booking;
  if not found then return jsonb_build_object('status', 'booking_unavailable'); end if;
  if lower(coalesce(nullif(booking.booking_status,''), booking.status,'')) <> 'completed' then
    return jsonb_build_object('status', 'booking_incomplete');
  end if;
  if booking.pet_parent_id is not null and booking.customer_id is not null
    and booking.pet_parent_id <> booking.customer_id then return jsonb_build_object('status', 'customer_review'); end if;
  customer := coalesce(booking.pet_parent_id, booking.customer_id);
  if customer is null then return jsonb_build_object('status', 'customer_review'); end if;

  select c.id, v.id as agreement_id, v.affiliate_id, v.rate_basis_points, v.hold_days, v.minimum_payout_cents, a.user_id as publisher_user
    into conversion
    from public.referral_conversions c
    join public.affiliate_publisher_agreement_versions v on v.id = c.publisher_agreement_id
    join public.affiliate_publisher_links l on l.referral_code_id = c.referral_code_id and l.affiliate_id = v.affiliate_id
    join public.affiliates a on a.id = v.affiliate_id and a.status = 'active'
    join public.affiliate_publisher_intake i on i.affiliate_id = a.id and i.status = 'active'
    join public.affiliate_publisher_agreement_acceptances aa on aa.agreement_version_id = v.id and aa.accepted_by = a.user_id
    where c.referred_user_id = customer and c.publisher_click_id is not null
      and booking.created_at >= c.created_at
      and c.conversion_type = 'customer_signup' and c.status in ('pending','qualified','approved');
  if not found or conversion.publisher_user is null or conversion.publisher_user = customer then
    return jsonb_build_object('status', 'attribution_unavailable');
  end if;

  if exists (select 1 from public.commission_ledger where booking_id = target_booking and id is distinct from prior_commission)
    or exists (select 1 from public.referral_commissions where booking_id = target_booking) then
    return jsonb_build_object('status', 'compensation_review');
  end if;

  if exists (
    select 1 from public.bookings earlier
    where earlier.id <> target_booking and coalesce(earlier.pet_parent_id, earlier.customer_id) = customer
      and lower(coalesce(nullif(earlier.booking_status,''), earlier.status,'')) = 'completed'
      and (lower(coalesce(earlier.payment_status,'')) = 'paid'
        or exists (select 1 from public.booking_payments p where p.booking_id = earlier.id::text and p.paid_at is not null))
  ) then
    return jsonb_build_object('status', 'multiple_completed_bookings');
  end if;

  select count(*) into matches from public.booking_payments
    where booking_id = target_booking::text and (paid_at is not null
      or status in ('paid','refunded','partially_refunded','disputed','chargeback'));
  if matches <> 1 then return jsonb_build_object('status', 'payment_review'); end if;
  select * into payment from public.booking_payments
    where booking_id = target_booking::text and (paid_at is not null
      or status in ('paid','refunded','partially_refunded','disputed','chargeback'));

  if payment.status in ('refunded','partially_refunded','disputed','chargeback')
    or coalesce(payment.refund_amount_cents, 0) <> 0 or coalesce(payment.dispute_amount_cents, 0) <> 0
    or nullif(btrim(payment.refund_status), '') is not null
    or nullif(btrim(payment.dispute_status), '') is not null then
    return jsonb_build_object('status', 'refund_or_dispute_review');
  end if;
  if payment.status is distinct from 'paid' or payment.paid_at is null or payment.paid_at < booking.created_at
    or payment.provider is null or payment.provider not in ('stripe','paypal')
    or payment.currency is distinct from 'usd' or payment.amount_cents is null or payment.amount_cents <= 0
    or payment.marketplace_support_cents is null or payment.marketplace_support_cents < 0
    or payment.marketplace_support_cents > payment.amount_cents
    or coalesce(payment.pet_parent_id, payment.customer_id, payment.payer_user_id) is distinct from customer then
    return jsonb_build_object('status', 'payment_review');
  end if;

  if payment.provider = 'paypal' then
    paypal_evidence := payment.metadata -> 'paypal_capture_evidence';
    if nullif(btrim(payment.paypal_capture_id), '') is null
      or paypal_evidence->>'event_type' is distinct from 'PAYMENT.CAPTURE.COMPLETED'
      or nullif(btrim(paypal_evidence->>'event_id'), '') is null
      or paypal_evidence->>'capture_id' is distinct from payment.paypal_capture_id
      or paypal_evidence->>'currency' is distinct from payment.currency
      or coalesce(paypal_evidence->>'gross_cents', '') !~ '^[0-9]{1,14}$'
      or coalesce(paypal_evidence->>'processing_cost_cents', '') !~ '^[0-9]{1,14}$'
      or coalesce(paypal_evidence->>'net_cents', '') !~ '^[0-9]{1,14}$' then
      return jsonb_build_object('status', 'paypal_cost_unavailable');
    end if;
    processing_cost := (paypal_evidence->>'processing_cost_cents')::bigint;
    if (paypal_evidence->>'gross_cents')::bigint <> payment.amount_cents
      or processing_cost > payment.amount_cents
      or (paypal_evidence->>'net_cents')::bigint <> payment.amount_cents - processing_cost then
      return jsonb_build_object('status', 'paypal_cost_unavailable');
    end if;
  else
    if nullif(btrim(payment.stripe_charge_id), '') is null then return jsonb_build_object('status', 'stripe_fee_unavailable'); end if;
    select count(*) into matches from public.stripe_transactions t where t.type = 'payment'
      and t.currency = payment.currency and t.amount_cents = payment.amount_cents
      and (t.stripe_charge_id = payment.stripe_charge_id or exists (
        select 1 from public.stripe_balance_transactions balance
        where balance.stripe_balance_transaction_id = t.stripe_balance_transaction_id
          and balance.stripe_source_id = payment.stripe_charge_id
      ));
    if matches <> 1 then return jsonb_build_object('status', 'stripe_fee_unavailable'); end if;
    select t.* into stripe_row from public.stripe_transactions t where t.type = 'payment'
      and t.currency = payment.currency and t.amount_cents = payment.amount_cents
      and (t.stripe_charge_id = payment.stripe_charge_id or exists (
        select 1 from public.stripe_balance_transactions balance
        where balance.stripe_balance_transaction_id = t.stripe_balance_transaction_id
          and balance.stripe_source_id = payment.stripe_charge_id
      ));
    if stripe_row.status is distinct from 'paid' or stripe_row.available_on is null or stripe_row.available_on > current_date
      or stripe_row.fee_cents is null or stripe_row.fee_cents < 0 or stripe_row.fee_cents > stripe_row.amount_cents
      or stripe_row.net_cents is distinct from stripe_row.amount_cents - stripe_row.fee_cents then
      return jsonb_build_object('status', 'stripe_fee_unavailable');
    end if;
    processing_cost := stripe_row.fee_cents;
  end if;

  candidate := floor(greatest(0, payment.marketplace_support_cents - processing_cost)::numeric
    * conversion.rate_basis_points / 10000)::bigint;
  return jsonb_build_object('status', 'evidence_matched',
    'conversion_id', conversion.id, 'agreement_id', conversion.agreement_id,
    'affiliate_id', conversion.affiliate_id, 'recipient_id', conversion.publisher_user,
    'payment_id', payment.id, 'booking_total_cents', payment.amount_cents,
    'provider_reference', case when payment.provider = 'paypal' then payment.paypal_capture_id else payment.stripe_charge_id end,
    'minimum_payout_cents', conversion.minimum_payout_cents,
    'payment_provider', payment.provider, 'platform_revenue_cents', payment.marketplace_support_cents,
    'processing_cost_cents', processing_cost,
    'candidate_commission_cents', candidate, 'rate_basis_points', conversion.rate_basis_points,
    'hold_days', conversion.hold_days);
end;
$$;

revoke all on function public.inspect_affiliate_publisher_booking(uuid,uuid) from public, anon, authenticated;
grant execute on function public.inspect_affiliate_publisher_booking(uuid,uuid) to service_role;

commit;
