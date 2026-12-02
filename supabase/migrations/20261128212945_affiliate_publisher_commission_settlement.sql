begin;

create table public.affiliate_publisher_commission_claims (
  ledger_id uuid primary key references public.commission_ledger(id) on delete restrict,
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  conversion_id uuid not null unique references public.referral_conversions(id) on delete restrict,
  affiliate_id uuid not null references public.affiliates(id) on delete restrict,
  agreement_id uuid not null references public.affiliate_publisher_agreement_versions(id) on delete restrict,
  payment_id uuid not null references public.booking_payments(id) on delete restrict,
  recipient_id uuid not null,
  amount_cents bigint not null check (amount_cents > 0),
  minimum_payout_cents integer not null check (minimum_payout_cents >= 0),
  posted_at timestamptz not null default now(),
  payable_after timestamptz not null,
  payout_id uuid references public.partner_payouts(id) on delete restrict,
  evidence jsonb not null
);
create index affiliate_publisher_claim_payee_idx on public.affiliate_publisher_commission_claims (affiliate_id, payout_id);
alter table public.affiliate_publisher_commission_claims enable row level security;
revoke all on public.affiliate_publisher_commission_claims from public, anon, authenticated, service_role;
grant select, insert, update(payout_id) on public.affiliate_publisher_commission_claims to service_role;

create unique index affiliate_publisher_payout_month_idx on public.partner_payouts (recipient_user_id, payout_period_start)
  where payout_type = 'affiliate' and admin_notes = 'Affiliate Publisher commission batch' and status <> 'cancelled';
create unique index affiliate_publisher_settlement_reference_idx on public.partner_payouts (payout_method, external_reference)
  where payout_type = 'affiliate' and admin_notes = 'Affiliate Publisher commission batch' and status = 'paid' and external_reference is not null;

create function public.post_affiliate_publisher_commission(target_booking uuid, actor uuid)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  snapshot jsonb;
  ledger_key uuid;
  amount bigint;
  due timestamptz;
  intake_key uuid;
begin
  if actor is null then raise exception 'Finance actor required' using errcode = '42501'; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility and commission_accrual for share;
  if not found then return jsonb_build_object('status','disabled'); end if;
  perform pg_advisory_xact_lock(hashtextextended(target_booking::text, 440761));
  select ledger_id into ledger_key from public.affiliate_publisher_commission_claims where booking_id = target_booking;
  if found then return jsonb_build_object('status','already_posted','ledger_id',ledger_key); end if;

  perform 1 from public.bookings where id = target_booking for share;
  perform 1 from public.booking_payments where booking_id = target_booking::text for share;
  snapshot := public.inspect_affiliate_publisher_booking(target_booking);
  if snapshot->>'status' is distinct from 'evidence_matched' then return snapshot; end if;
  if (snapshot->>'recipient_id')::uuid = actor then return jsonb_build_object('status','self_review'); end if;
  if exists (select 1 from public.affiliate_publisher_commission_claims where conversion_id = (snapshot->>'conversion_id')::uuid) then
    return jsonb_build_object('status','compensation_review');
  end if;

  amount := (snapshot->>'candidate_commission_cents')::bigint;
  if amount <= 0 then return jsonb_build_object('status','no_positive_commission'); end if;
  due := now() + make_interval(days => (snapshot->>'hold_days')::integer);
  insert into public.commission_ledger (program_key, commission_reason, booking_id, booking_total, platform_fee, commission_type,
    commission_rate, commission_amount, status, payable_at, metadata)
  values ('affiliate_publisher', 'First completed paid booking', target_booking, (snapshot->>'booking_total_cents')::numeric / 100,
    (snapshot->>'platform_revenue_cents')::numeric / 100, 'percent', (snapshot->>'rate_basis_points')::numeric / 100,
    amount::numeric / 100, 'pending', due, jsonb_build_object('publisher_review_required', true))
  returning id into ledger_key;

  insert into public.affiliate_publisher_commission_claims (ledger_id,booking_id,conversion_id,affiliate_id,agreement_id,payment_id,
    recipient_id,amount_cents,minimum_payout_cents,payable_after,evidence)
  values (ledger_key,target_booking,(snapshot->>'conversion_id')::uuid,(snapshot->>'affiliate_id')::uuid,
    (snapshot->>'agreement_id')::uuid,(snapshot->>'payment_id')::uuid,(snapshot->>'recipient_id')::uuid,
    amount,(snapshot->>'minimum_payout_cents')::integer,due,snapshot);
  insert into public.financial_ledger_entries (source_type,source_id,account_name,debit,credit,memo) values
    ('affiliate_publisher_accrual',ledger_key,'Affiliate commission expense',amount::numeric/100,0,'Publisher commission accrued'),
    ('affiliate_publisher_accrual',ledger_key,'Affiliate commission payable',0,amount::numeric/100,'Publisher commission accrued');
  select id into intake_key from public.affiliate_publisher_intake where affiliate_id = (snapshot->>'affiliate_id')::uuid;
  insert into public.affiliate_publisher_audit (intake_id, actor_id,event,details)
    values (intake_key,actor,'commission_posted',jsonb_build_object('ledger_id',ledger_key,'amount_cents',amount));
  return jsonb_build_object('status','posted','ledger_id',ledger_key);
end;
$$;

create function public.review_affiliate_publisher_commission(ledger_key uuid, actor uuid, decision text)
returns text language plpgsql security invoker set search_path = ''
as $$
declare
  claim public.affiliate_publisher_commission_claims%rowtype;
  payment public.booking_payments%rowtype;
  ledger public.commission_ledger%rowtype;
  current_evidence jsonb;
  next_status text;
  intake_key uuid;
begin
  if actor is null or decision is null or decision not in ('approve','reconcile') then raise exception 'Invalid commission review'; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility
    and (decision = 'reconcile' or commission_accrual) for share;
  if not found then return 'disabled'; end if;

  -- Review can cancel a batch. Serialize review and batch changes before locking either row.
  perform pg_advisory_xact_lock(28961, 417209);
  select * into strict claim from public.affiliate_publisher_commission_claims where ledger_id = ledger_key for update;
  if actor = claim.recipient_id then return 'self_review'; end if;
  select * into strict ledger from public.commission_ledger where id = ledger_key for update;
  if ledger.status = 'reversed' then return 'reversed'; end if;
  select * into strict payment from public.booking_payments where id = claim.payment_id for share;
  if (payment.status = 'refunded' and payment.refund_amount_cents >= (claim.evidence->>'booking_total_cents')::bigint)
    or (payment.dispute_status = 'lost' and payment.dispute_amount_cents >= (claim.evidence->>'booking_total_cents')::bigint) then
    next_status := 'reversed';
    insert into public.financial_ledger_entries (source_type,source_id,account_name,debit,credit,memo) values
      ('affiliate_publisher_reversal',ledger_key,case when ledger.paid_at is null then 'Affiliate commission payable' else 'Affiliate commission recoverable' end,
        claim.amount_cents::numeric/100,0,'Publisher commission reversed'),
      ('affiliate_publisher_reversal',ledger_key,'Affiliate commission expense',0,claim.amount_cents::numeric/100,'Publisher commission reversed');
    -- Withdraw authorization for the whole batch before anyone sends it.
    update public.partner_payouts set status = 'cancelled', cancelled_at = now(), updated_at = now()
      where id = claim.payout_id and status in ('pending','approved');
  else
    current_evidence := public.inspect_affiliate_publisher_booking(claim.booking_id, ledger_key);
    if current_evidence is distinct from claim.evidence then
      if ledger.paid_at is not null then return 'paid_requires_review'; end if;
      next_status := 'on_hold';
      update public.partner_payouts set status = 'cancelled', cancelled_at = now(), updated_at = now()
        where id = claim.payout_id and status in ('pending','approved');
    elsif ledger.status = 'paid' then return 'paid';
    elsif decision = 'approve' then
      if now() < claim.payable_after then return 'settlement_hold'; end if;
      next_status := 'approved';
    else return ledger.status;
    end if;
  end if;

  if next_status is distinct from ledger.status then
    update public.commission_ledger set status = next_status, updated_at = now() where id = ledger_key;
    select id into intake_key from public.affiliate_publisher_intake where affiliate_id = claim.affiliate_id;
    insert into public.affiliate_publisher_audit (intake_id,actor_id,event,details)
      values (intake_key,actor,'commission_reviewed',jsonb_build_object('ledger_id',ledger_key,'status',next_status));
  end if;
  return next_status;
end;
$$;

create function public.queue_affiliate_publisher_payout(affiliate_key uuid, actor uuid)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  account public.affiliates%rowtype;
  claim public.affiliate_publisher_commission_claims%rowtype;
  month_start date := date_trunc('month', timezone('UTC',now()))::date;
  keys uuid[] := '{}';
  total bigint := 0;
  minimum bigint := 0;
  payout_key uuid;
begin
  if actor is null then raise exception 'Finance actor required' using errcode = '42501'; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility and payout_processing for share;
  if not found then return jsonb_build_object('status','disabled'); end if;
  perform pg_advisory_xact_lock(28961, 417209);
  select * into account from public.affiliates where id = affiliate_key and status = 'active';
  if not found or account.user_id is null or account.user_id = actor then
    return jsonb_build_object('status','recipient_review');
  end if;

  select id into payout_key from public.partner_payouts
    where payout_type = 'affiliate' and admin_notes = 'Affiliate Publisher commission batch'
      and recipient_user_id = account.user_id and payout_period_start = month_start and status <> 'cancelled';
  if found then return jsonb_build_object('status','batch_exists','payout_id',payout_key); end if;

  for claim in select c.* from public.affiliate_publisher_commission_claims c
    join public.commission_ledger l on l.id = c.ledger_id and l.status = 'approved'
    left join public.partner_payouts prior on prior.id = c.payout_id
    where c.affiliate_id = affiliate_key and c.recipient_id = account.user_id and c.payable_after <= now()
      and (c.payout_id is null or prior.status = 'cancelled')
    order by c.ledger_id for update of c, l
  loop
    perform 1 from public.booking_payments where id = claim.payment_id for share;
    if public.inspect_affiliate_publisher_booking(claim.booking_id, claim.ledger_id) is distinct from claim.evidence then
      return jsonb_build_object('status','payment_review');
    end if;
    keys := array_append(keys, claim.ledger_id);
    total := total + claim.amount_cents;
    minimum := greatest(minimum, claim.minimum_payout_cents);
  end loop;
  if total = 0 or total < minimum then return jsonb_build_object('status','minimum_not_met'); end if;

  insert into public.partner_payouts (payout_type,recipient_user_id,recipient_name,amount,currency,status,payout_method,
    payout_period_start,payout_period_end,reward_ids,approved_by,approved_at,admin_notes)
  values ('affiliate',account.user_id,account.display_name,total::numeric/100,'usd','approved','manual',
    month_start,(month_start + interval '1 month - 1 day')::date,keys,actor,now(),'Affiliate Publisher commission batch')
  returning id into payout_key;
  update public.affiliate_publisher_commission_claims set payout_id = payout_key where ledger_id = any(keys);
  insert into public.affiliate_publisher_audit (intake_id,actor_id,event,details)
    select id,actor,'publisher_batch_approved',jsonb_build_object('payout_id',payout_key,'amount_cents',total)
    from public.affiliate_publisher_intake where affiliate_id = affiliate_key;
  return jsonb_build_object('status','batch_approved','payout_id',payout_key,'amount_cents',total);
end;
$$;

create function public.record_affiliate_publisher_payout(batch uuid, actor uuid, method text, reference text, received_cents bigint)
returns text language plpgsql security invoker set search_path = ''
as $$
declare
  payout public.partner_payouts%rowtype;
  claim public.affiliate_publisher_commission_claims%rowtype;
  total bigint := 0;
  matched integer := 0;
begin
  if actor is null or method is null or method not in ('stripe','paypal','bank_transfer','check')
    or reference is null or btrim(reference) !~ '^[A-Za-z0-9][A-Za-z0-9_.:/-]{5,119}$'
    or received_cents is null or received_cents <= 0 then raise exception 'Verified payment reference and amount required'; end if;
  perform 1 from public.affiliate_publisher_controls where singleton and internal_visibility and payout_processing for share;
  if not found then return 'disabled'; end if;

  perform pg_advisory_xact_lock(28961, 417209);
  select * into payout from public.partner_payouts where id = batch and payout_type = 'affiliate'
    and admin_notes = 'Affiliate Publisher commission batch' for update;
  if not found or payout.recipient_user_id = actor or payout.approved_by = actor then return 'separate_finance_reviewer_required'; end if;
  if payout.status = 'paid' and payout.payout_method = method and payout.external_reference = btrim(reference)
    and payout.amount * 100 = received_cents then return 'paid'; end if;
  if payout.status is distinct from 'approved' or payout.amount * 100 is distinct from received_cents
    or payout.currency is distinct from 'usd' or payout.approved_at is null then return 'payout_review'; end if;

  for claim in select c.* from public.affiliate_publisher_commission_claims c
    join public.commission_ledger l on l.id = c.ledger_id and l.status = 'approved'
    where c.payout_id = batch and c.recipient_id = payout.recipient_user_id
      and c.ledger_id = any(payout.reward_ids)
    order by c.ledger_id for update of c, l
  loop
    perform 1 from public.booking_payments where id = claim.payment_id for share;
    if public.inspect_affiliate_publisher_booking(claim.booking_id, claim.ledger_id) is distinct from claim.evidence then
      return 'payment_review';
    end if;
    matched := matched + 1;
    total := total + claim.amount_cents;
  end loop;
  if total <> received_cents or matched <> coalesce(cardinality(payout.reward_ids),0) then return 'payout_review'; end if;

  if exists (select 1 from public.partner_payouts where id <> batch and status = 'paid'
    and payout_method = method and external_reference = btrim(reference)) then
    return 'duplicate_payment_reference';
  end if;

  -- Record confirmed transfer evidence after an authorized external workflow.
  -- This transaction never sends money or calls a provider.
  update public.partner_payouts set status = 'paid', payout_method = method, external_reference = btrim(reference),
    paid_by = actor, paid_at = now(), updated_at = now() where id = batch;
  update public.commission_ledger set status = 'paid', paid_at = now(), payment_reference = btrim(reference), updated_at = now()
    where id = any(payout.reward_ids);
  insert into public.financial_ledger_entries (source_type,source_id,account_name,debit,credit,memo) values
    ('affiliate_publisher_payout',batch,'Affiliate commission payable',total::numeric/100,0,'Confirmed publisher payout'),
    ('affiliate_publisher_payout',batch,'Cash disbursements',0,total::numeric/100,'Confirmed publisher payout');
  insert into public.affiliate_publisher_audit (intake_id,actor_id,event,details)
    select distinct i.id,actor,'publisher_batch_paid',jsonb_build_object('payout_id',batch,'method',method,'amount_cents',total)
    from public.affiliate_publisher_commission_claims c join public.affiliate_publisher_intake i on i.affiliate_id = c.affiliate_id
    where c.payout_id = batch;
  return 'paid';
end;
$$;

create function public.update_affiliate_publisher_financial_controls(actor uuid, expected_revision integer,
  tracking_enabled boolean, accrual_enabled boolean, payouts_enabled boolean)
returns void language plpgsql security invoker set search_path = ''
as $$
declare prior public.affiliate_publisher_controls%rowtype;
begin
  select * into strict prior from public.affiliate_publisher_controls where singleton for update;
  if prior.revision is distinct from expected_revision then
    raise exception 'Program settings changed' using errcode = '40001';
  end if;
  if actor is null or tracking_enabled is null or accrual_enabled is null or payouts_enabled is null
    or (tracking_enabled and not prior.internal_visibility)
    or (accrual_enabled and not tracking_enabled)
    or (payouts_enabled and not accrual_enabled) then
    raise exception 'Invalid rollout sequence' using errcode = '22023';
  end if;

  update public.affiliate_publisher_controls
    set referral_tracking = tracking_enabled, commission_accrual = accrual_enabled,
      payout_processing = payouts_enabled, revision = revision + 1 where singleton;
  insert into public.affiliate_publisher_audit (actor_id,event,details)
    values (actor,'financial_controls_updated',jsonb_build_object(
      'previous', jsonb_build_object('tracking',prior.referral_tracking,'accrual',prior.commission_accrual,'payouts',prior.payout_processing),
      'current', jsonb_build_object('tracking',tracking_enabled,'accrual',accrual_enabled,'payouts',payouts_enabled)));
end;
$$;

revoke all on function public.post_affiliate_publisher_commission(uuid,uuid),
  public.review_affiliate_publisher_commission(uuid,uuid,text),
  public.queue_affiliate_publisher_payout(uuid,uuid),
  public.record_affiliate_publisher_payout(uuid,uuid,text,text,bigint),
  public.update_affiliate_publisher_financial_controls(uuid,integer,boolean,boolean,boolean) from public, anon, authenticated;
grant execute on function public.post_affiliate_publisher_commission(uuid,uuid),
  public.review_affiliate_publisher_commission(uuid,uuid,text),
  public.queue_affiliate_publisher_payout(uuid,uuid),
  public.record_affiliate_publisher_payout(uuid,uuid,text,text,bigint),
  public.update_affiliate_publisher_financial_controls(uuid,integer,boolean,boolean,boolean) to service_role;

commit;
