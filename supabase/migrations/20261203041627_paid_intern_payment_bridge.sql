-- Release candidate: create a versioned migration with the Supabase CLI
-- after staging is brought up to the timekeeper schema. No production data backfill.
-- One transaction snapshots existing intern time into the established staff ledger.
CREATE OR REPLACE FUNCTION public.submit_paid_intern_period(p_actor_id uuid, p_period_start date)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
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
  IF NOT FOUND OR e.employment_classification <> 'contractor' OR e.currency <> 'USD' THEN
    RAISE EXCEPTION 'HR must confirm an active contractor engagement before submission';
  END IF;
  SELECT * INTO i FROM public.internship_interns
    WHERE user_id = p_actor_id AND portal_enabled AND status = 'active' AND approval_status = 'approved';
  IF NOT FOUND THEN RAISE EXCEPTION 'Active approved intern account required'; END IF;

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
            AND (r.ended_on IS NULL OR r.ended_on>=t.worked_on) AND r.hourly_rate_cents>0))) THEN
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
  IF total <= 0 OR cents <= 0 THEN RAISE EXCEPTION 'No payable amount'; END IF;
  UPDATE public.staff_payment_periods SET total_hours=total,amount_cents=cents,updated_at=now() WHERE id=p.id;
  -- Reuse the atomic submission workflow; approval and bank settlement stay separate.
  IF public.staff_time_submit_period(p.id,p_actor_id) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Submission could not be confirmed';
  END IF;
  INSERT INTO public.staff_period_audit_events(period_id,action,previous_status,next_status,actor_user_id,note)
    VALUES (p.id,'intern_payroll_snapshot',p.status,'submitted',p_actor_id,'Intern timekeeper source UUIDs retained; academic statuses unchanged');
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_paid_intern_period(uuid,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_paid_intern_period(uuid,date) TO service_role;
