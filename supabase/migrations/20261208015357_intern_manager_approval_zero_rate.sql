-- Manager review and explicit zero-rate internship support. No production data backfill.
ALTER TABLE public.internship_interns ADD COLUMN IF NOT EXISTS unpaid_timekeeping boolean NOT NULL DEFAULT false;
ALTER TABLE public.staff_payment_periods ADD COLUMN IF NOT EXISTS manager_approved_by uuid, ADD COLUMN IF NOT EXISTS manager_approved_at timestamptz;
ALTER TABLE public.staff_compensation_rates DROP CONSTRAINT IF EXISTS staff_compensation_rates_positive;
ALTER TABLE public.staff_compensation_rates ADD CONSTRAINT staff_compensation_rates_nonnegative CHECK (hourly_rate_cents >= 0);

CREATE OR REPLACE FUNCTION public.staff_time_manager_review_period(p_period_id uuid,p_actor_id uuid,p_expected_submission timestamptz,p_action text,p_note text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE p public.staff_payment_periods%ROWTYPE; e public.staff_engagements%ROWTYPE; i public.internship_interns%ROWTYPE; next_status text;
BEGIN
  SELECT * INTO p FROM public.staff_payment_periods WHERE id=p_period_id FOR UPDATE;
  IF NOT FOUND OR p.status <> 'submitted' OR p_expected_submission IS NULL OR p.submitted_at IS DISTINCT FROM p_expected_submission THEN RAISE EXCEPTION 'Submission changed or is no longer available'; END IF;
  SELECT * INTO e FROM public.staff_engagements WHERE id=p.engagement_id;
  SELECT * INTO i FROM public.internship_interns WHERE user_id=e.user_id FOR SHARE;
  IF NOT FOUND OR p_actor_id IS NULL OR e.user_id=p_actor_id OR i.manager_user_id IS DISTINCT FROM p_actor_id OR NOT EXISTS (SELECT 1 FROM public.internship_staff_eligibility WHERE user_id=p_actor_id AND can_manage_interns) THEN RAISE EXCEPTION 'Only the assigned eligible manager may review this intern'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.staff_time_entries WHERE payment_period_id=p.id) OR EXISTS(SELECT 1 FROM public.staff_time_entries WHERE payment_period_id=p.id AND status<>'submitted') OR (SELECT coalesce(sum(hours),0) FROM public.staff_time_entries WHERE payment_period_id=p.id)<>p.total_hours OR p.total_hours<=0 THEN RAISE EXCEPTION 'Submission entries require reconciliation'; END IF;
  IF p_action='approve' THEN
    next_status:='manager_approved';
    UPDATE public.staff_payment_periods SET status=next_status,manager_approved_by=p_actor_id,manager_approved_at=now(),updated_at=now() WHERE id=p.id;
  ELSIF p_action='return' AND length(trim(coalesce(p_note,'')))>=4 THEN
    next_status:='needs_correction';
    UPDATE public.staff_time_entries SET status='draft',updated_at=now() WHERE payment_period_id=p.id;
    UPDATE public.staff_payment_periods SET status=next_status,manager_approved_by=null,manager_approved_at=null,correction_note=trim(p_note),needs_correction_at=now(),updated_at=now() WHERE id=p.id;
  ELSE RAISE EXCEPTION 'Invalid review action or correction reason'; END IF;
  INSERT INTO public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id,note) VALUES(p.id,case when p_action='approve' then 'assigned_manager_approved' else 'assigned_manager_returned' end,p.status,next_status,p_actor_id,coalesce(p_note,''));
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.ensure_unpaid_intern_engagement(p_actor_id uuid,p_intern_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE i public.internship_interns%ROWTYPE; e public.staff_engagements%ROWTYPE; effective date;
BEGIN
  SELECT * INTO i FROM public.internship_interns WHERE id=p_intern_id AND user_id=p_actor_id AND unpaid_timekeeping AND status='active' AND portal_enabled AND approval_status='approved' FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT * INTO e FROM public.staff_engagements WHERE user_id=p_actor_id FOR UPDATE;
  IF FOUND THEN RETURN e.status='active' AND e.employment_classification='unpaid_intern'; END IF;
  SELECT least((now() AT TIME ZONE 'America/New_York')::date,coalesce(min(worked_on),(now() AT TIME ZONE 'America/New_York')::date)) INTO effective FROM public.timekeeper_entries WHERE intern_id=i.id AND owner_user_id=p_actor_id AND subject_kind='intern';
  INSERT INTO public.staff_engagements(user_id,display_name,title,status,expected_weekly_min_hours,expected_weekly_max_hours,payment_cadence,period_anchor_on,currency,w9_status,employment_classification,notes)
  VALUES(p_actor_id,i.full_name,'Intern','active',0,greatest(coalesce(i.planned_weekly_hours,10),0),'weekly',date_trunc('week',effective+1)::date-1,'USD','not_applicable','unpaid_intern','Explicit unpaid internship timekeeping; no payable compensation') RETURNING * INTO e;
  INSERT INTO public.staff_compensation_rates(engagement_id,hourly_rate_cents,effective_on,notes) VALUES(e.id,0,effective,'Explicit zero-rate internship');
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.staff_time_submit_period(p_period_id uuid, p_actor_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_period public.staff_payment_periods%rowtype;
  v_owner uuid;
  v_classification text;
  v_entries integer;
  v_hours numeric;
begin
  select * into v_period from public.staff_payment_periods
    where id = p_period_id for update;
  if not found or v_period.status not in ('draft','needs_correction') then
    raise exception 'This payment period is not available for submission';
  end if;
  select user_id,employment_classification into v_owner,v_classification from public.staff_engagements
    where id = v_period.engagement_id and status = 'active';
  if v_owner is distinct from p_actor_id then
    raise exception 'Only the active contractor may submit their own period';
  end if;
  select count(*), coalesce(sum(hours),0) into v_entries,v_hours
    from public.staff_time_entries where payment_period_id=p_period_id;
  if v_entries=0 or v_hours<>v_period.total_hours or v_hours<=0 or not ((v_period.amount_cents>0 and v_classification='contractor') or (v_period.amount_cents=0 and v_classification='unpaid_intern' and exists (select 1 from public.internship_interns where user_id=v_owner and unpaid_timekeeping)))
    or exists (select 1 from public.staff_time_entries
       where payment_period_id=p_period_id
         and (worked_on not between v_period.period_start and v_period.period_end
           or (timer_started_at is not null and timer_stopped_at is null))) then
    raise exception 'Hours, rate or entries must be reconciled before submission';
  end if;

  update public.staff_time_entries set status='submitted', updated_at=now()
    where payment_period_id=p_period_id;
  update public.staff_payment_periods
    set status='submitted', submitted_at=now(), submitted_by=p_actor_id,
        correction_note='', needs_correction_at=null, manager_approved_by=null,manager_approved_at=null, updated_at=now()
    where id=p_period_id;
  insert into public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id)
    values (p_period_id,'manager_submitted',v_period.status,'submitted',p_actor_id);
  return true;
end;
$function$;
CREATE OR REPLACE FUNCTION public.staff_time_approve_period(p_period_id uuid, p_actor_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_period public.staff_payment_periods%rowtype;
  v_owner uuid;
  v_manager uuid;
  v_classification text;
  v_intern_id uuid;
  v_unpaid boolean;
  v_next text;
  v_entries integer;
  v_hours numeric;
begin
  select * into v_period from public.staff_payment_periods
    where id=p_period_id for update;
  if not found or v_period.status not in ('submitted','manager_approved') then
    raise exception 'Only submitted periods can be approved';
  end if;
  select user_id,employment_classification into v_owner,v_classification from public.staff_engagements
    where id=v_period.engagement_id;
  select id,manager_user_id,unpaid_timekeeping into v_intern_id,v_manager,v_unpaid from public.internship_interns where user_id=v_owner for share;
  if v_intern_id is not null and (v_period.status <> 'manager_approved' or v_manager is null or v_period.manager_approved_by is distinct from v_manager or not exists(select 1 from public.internship_staff_eligibility where user_id=v_manager and can_manage_interns)) then
    raise exception 'Assigned manager approval is required before finalization';
  end if;
  if v_intern_id is null and v_period.status <> 'submitted' then raise exception 'Invalid staff status'; end if;
  if v_period.amount_cents=0 and v_intern_id is not null and v_unpaid and v_classification='unpaid_intern' then v_next:='finalized';
  elsif v_period.amount_cents>0 and v_classification='contractor' then v_next:='ready_for_payment';
  else raise exception 'Invalid compensation configuration'; end if;
  if v_owner is null or p_actor_id is null or v_owner=p_actor_id then
    raise exception 'A separate authorized administrator must approve';
  end if;
  select count(*),coalesce(sum(hours),0) into v_entries,v_hours
    from public.staff_time_entries where payment_period_id=p_period_id;
  if v_entries=0 or v_hours<>v_period.total_hours or v_hours<=0
    or exists (select 1 from public.staff_time_entries
      where payment_period_id=p_period_id and status<>'submitted') then
    raise exception 'Entries must all be submitted and reconciled before approval';
  end if;
  update public.staff_time_entries
    set status='locked',updated_at=now() where payment_period_id=p_period_id;
  update public.staff_payment_periods
    set status=v_next,approved_at=now(),approved_by=p_actor_id,
        ready_at=case when v_next='ready_for_payment' then now() else null end,updated_at=now()
    where id=p_period_id;
  insert into public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id)
    values (p_period_id,'admin_approved',v_period.status,v_next,p_actor_id);
  return true;
end;
$function$;
CREATE OR REPLACE FUNCTION public.staff_time_return_period(p_period_id uuid, p_actor_id uuid, p_note text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_period public.staff_payment_periods%rowtype;
  v_owner uuid;
begin
  if length(trim(coalesce(p_note,'')))<4 then
    raise exception 'A specific correction reason is required';
  end if;
  select * into v_period from public.staff_payment_periods
    where id=p_period_id for update;
  if not found or v_period.status not in ('submitted','manager_approved') then
    raise exception 'Only submitted periods can be returned';
  end if;
  select user_id into v_owner from public.staff_engagements
    where id=v_period.engagement_id;
  if v_owner is null or p_actor_id is null or v_owner=p_actor_id then
    raise exception 'A separate authorized administrator must request corrections';
  end if;
  update public.staff_time_entries
    set status='draft',updated_at=now() where payment_period_id=p_period_id;
  update public.staff_payment_periods
    set status='needs_correction',needs_correction_at=now(),
        correction_note=trim(p_note),manager_approved_by=null,manager_approved_at=null,updated_at=now()
    where id=p_period_id;
  insert into public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id,note)
    values (p_period_id,'admin_requested_correction',v_period.status,'needs_correction',p_actor_id,trim(p_note));
  return true;
end;
$function$;
CREATE OR REPLACE FUNCTION public.submit_paid_intern_period(p_actor_id uuid, p_period_start date)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  e public.staff_engagements%ROWTYPE;
  i public.internship_interns%ROWTYPE;
  p public.staff_payment_periods%ROWTYPE;
  days integer;
  finish date;
  today date := (now() AT TIME ZONE 'America/New_York')::date;
  source_ids uuid[];
  total numeric;
  cents integer;
BEGIN
  IF p_actor_id IS NULL OR p_period_start IS NULL THEN
    RAISE EXCEPTION 'Invalid payment period';
  END IF;
  SELECT * INTO e FROM public.staff_engagements
    WHERE user_id = p_actor_id AND status = 'active' FOR UPDATE;
  IF NOT FOUND OR e.employment_classification not in ('contractor','unpaid_intern') OR e.currency <> 'USD' THEN
    RAISE EXCEPTION 'HR must confirm an active contractor engagement before submission';
  END IF;
  SELECT * INTO i FROM public.internship_interns
    WHERE user_id = p_actor_id AND portal_enabled AND status = 'active' AND approval_status = 'approved';
  IF NOT FOUND THEN RAISE EXCEPTION 'Active approved intern account required'; END IF;
  IF i.manager_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.internship_staff_eligibility WHERE user_id=i.manager_user_id AND can_manage_interns) THEN RAISE EXCEPTION 'An assigned eligible manager is required'; END IF;
  IF e.employment_classification='unpaid_intern' AND NOT i.unpaid_timekeeping THEN RAISE EXCEPTION 'HR must configure unpaid timekeeping'; END IF;

  IF e.payment_cadence = 'weekly' THEN days := 7;
  ELSIF e.payment_cadence = 'biweekly' THEN days := 14;
  ELSE RAISE EXCEPTION 'Unsupported payment cadence'; END IF;
  IF mod(p_period_start - e.period_anchor_on, days) <> 0 OR p_period_start > today THEN
    RAISE EXCEPTION 'Invalid payment period';
  END IF;
  finish := p_period_start + days - 1;

  INSERT INTO public.staff_payment_periods (engagement_id, period_start, period_end, currency, status)
    VALUES (e.id, p_period_start, finish, e.currency, 'draft')
    ON CONFLICT (engagement_id, period_start, period_end) DO NOTHING;
  SELECT * INTO p FROM public.staff_payment_periods
    WHERE engagement_id = e.id AND period_start = p_period_start AND period_end = finish FOR UPDATE;
  IF p.status NOT IN ('draft','needs_correction') THEN
    RAISE EXCEPTION 'This payment period has already been submitted; contact HR for late hours';
  END IF;

  -- Lock the exact existing source rows before computing the snapshot.
  PERFORM 1 FROM public.timekeeper_entries t
    WHERE t.intern_id = i.id AND t.owner_user_id = p_actor_id
      AND t.worked_on BETWEEN p_period_start AND finish
    FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.timekeeper_entries t
      WHERE t.intern_id = i.id AND t.owner_user_id = p_actor_id
        AND t.worked_on BETWEEN p_period_start AND finish
        AND (t.timer_active OR t.status = 'running')) THEN
    RAISE EXCEPTION 'Stop and correct any running timer for this period first';
  END IF;
  SELECT array_agg(t.id) INTO source_ids FROM public.timekeeper_entries t
    WHERE t.intern_id = i.id AND t.owner_user_id = p_actor_id AND t.subject_kind = 'intern'
      AND t.worked_on BETWEEN p_period_start AND least(finish,today)
      AND t.duration_hours > 0 AND NOT t.timer_active
      AND t.status IN ('draft','returned','submitted','manager_recommended','founder_approved','locked');
  IF coalesce(cardinality(source_ids),0) = 0 THEN
    RAISE EXCEPTION 'No completed time available for this period';
  END IF;
  IF EXISTS (SELECT 1 FROM public.timekeeper_entries t WHERE t.id = ANY(source_ids)
      AND ((e.start_on IS NOT NULL AND t.worked_on < e.start_on)
        OR (e.end_on IS NOT NULL AND t.worked_on > e.end_on)
        OR t.duration_hours <> round(t.duration_hours,2)
        OR NOT EXISTS (SELECT 1 FROM public.staff_compensation_rates r
          WHERE r.engagement_id=e.id AND r.effective_on<=t.worked_on
            AND (r.ended_on IS NULL OR r.ended_on>=t.worked_on) AND ((e.employment_classification='contractor' AND r.hourly_rate_cents>0) OR (e.employment_classification='unpaid_intern' AND r.hourly_rate_cents=0))))) THEN
    RAISE EXCEPTION 'Verify effective compensation dates and rates before submission';
  END IF;

  -- Preserve source UUIDs: retries cannot create a second payable for the same entry.
  -- Reject mixed/manual rows or moved/locked entries rather than silently double pay.
  IF EXISTS (SELECT 1 FROM public.staff_time_entries s WHERE s.engagement_id=e.id
      AND s.worked_on BETWEEN p_period_start AND finish
      AND (s.payment_period_id IS DISTINCT FROM p.id OR s.user_id IS DISTINCT FROM p_actor_id
        OR s.status <> 'draft' OR NOT (s.id = ANY(source_ids))))
    OR EXISTS (SELECT 1 FROM public.staff_time_entries s WHERE s.id = ANY(source_ids)
      AND (s.engagement_id IS DISTINCT FROM e.id OR s.payment_period_id IS DISTINCT FROM p.id
        OR s.user_id IS DISTINCT FROM p_actor_id OR s.status <> 'draft')) THEN
    RAISE EXCEPTION 'Existing time requires HR reconciliation before submission';
  END IF;

  INSERT INTO public.staff_time_entries
    (id, engagement_id, user_id, payment_period_id, worked_on, hours, category_slug, description, status)
  SELECT t.id,e.id,p_actor_id,p.id,t.worked_on,t.duration_hours,
    CASE WHEN EXISTS (SELECT 1 FROM public.staff_time_categories c WHERE c.slug =
      CASE t.category_slug WHEN 'content-social' THEN 'social_content' ELSE replace(t.category_slug,'-','_') END
      AND c.is_active) THEN CASE t.category_slug WHEN 'content-social' THEN 'social_content' ELSE replace(t.category_slug,'-','_') END
      ELSE 'other_approved' END,
    t.description,'draft'
  FROM public.timekeeper_entries t WHERE t.id = ANY(source_ids)
  ON CONFLICT (id) DO UPDATE SET hours=excluded.hours,worked_on=excluded.worked_on,
      category_slug=excluded.category_slug,description=excluded.description,updated_at=now()
    WHERE staff_time_entries.engagement_id=e.id AND staff_time_entries.payment_period_id=p.id
      AND staff_time_entries.user_id=p_actor_id AND staff_time_entries.status='draft';

  IF (SELECT count(*) FROM public.staff_time_entries s WHERE s.payment_period_id=p.id) <> cardinality(source_ids) THEN
    RAISE EXCEPTION 'Time reconciliation failed';
  END IF;
  SELECT coalesce(sum(s.hours),0) INTO total FROM public.staff_time_entries s WHERE s.payment_period_id=p.id;
  SELECT coalesce(sum(round(g.hours*g.rate_cents)),0)::integer INTO cents
    FROM (
      SELECT r.id,r.hourly_rate_cents AS rate_cents,sum(s.hours) AS hours
      FROM public.staff_time_entries s
      CROSS JOIN LATERAL (
        SELECT cr.id,cr.hourly_rate_cents FROM public.staff_compensation_rates cr
        WHERE cr.engagement_id=e.id AND cr.effective_on<=s.worked_on
          AND (cr.ended_on IS NULL OR cr.ended_on>=s.worked_on)
        ORDER BY cr.effective_on DESC,cr.id LIMIT 1
      ) r
      WHERE s.payment_period_id=p.id
      GROUP BY r.id,r.hourly_rate_cents
    ) g;
  IF total <= 0 OR NOT ((e.employment_classification='contractor' AND cents>0) OR (e.employment_classification='unpaid_intern' AND cents=0)) THEN RAISE EXCEPTION 'Invalid period amount'; END IF;
  UPDATE public.staff_payment_periods SET total_hours=total,amount_cents=cents,updated_at=now() WHERE id=p.id;
  -- Reuse the atomic submission workflow; approval and bank settlement stay separate.
  IF public.staff_time_submit_period(p.id,p_actor_id) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Submission could not be confirmed';
  END IF;
  INSERT INTO public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id,note)
    VALUES (p.id,'intern_payroll_snapshot',p.status,'submitted',p_actor_id,'Intern timekeeper source UUIDs retained; academic statuses unchanged');
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.staff_time_manager_review_period(uuid,uuid,timestamptz,text,text),public.ensure_unpaid_intern_engagement(uuid,uuid),public.staff_time_submit_period(uuid,uuid),public.staff_time_approve_period(uuid,uuid),public.staff_time_return_period(uuid,uuid,text),public.submit_paid_intern_period(uuid,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.staff_time_manager_review_period(uuid,uuid,timestamptz,text,text),public.ensure_unpaid_intern_engagement(uuid,uuid),public.staff_time_submit_period(uuid,uuid),public.staff_time_approve_period(uuid,uuid),public.staff_time_return_period(uuid,uuid,text),public.submit_paid_intern_period(uuid,date) TO service_role;
