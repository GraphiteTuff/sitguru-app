-- Synchronize the existing original time entries with the canonical review ledger.
-- Only confirmed in-term credit-bearing work advances the academic hour counters.
-- The payment ledger retains every approved work date, including pre-term work.
CREATE OR REPLACE FUNCTION public.sync_intern_hours_review()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE i public.internship_interns%ROWTYPE; e public.staff_engagements%ROWTYPE; next_status text;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status OR NEW.status NOT IN ('submitted','manager_approved','needs_correction','ready_for_payment','finalized') THEN RETURN NEW; END IF;
  SELECT * INTO e FROM public.staff_engagements WHERE id=NEW.engagement_id;
  SELECT * INTO i FROM public.internship_interns WHERE user_id=e.user_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  next_status:=CASE NEW.status WHEN 'submitted' THEN 'submitted' WHEN 'manager_approved' THEN 'manager_recommended' WHEN 'needs_correction' THEN 'returned' ELSE 'founder_approved' END;
  -- Do not create academic credits for work outside a confirmed academic term.
  -- Preserve previously official source entries and all existing paid records.
  UPDATE public.timekeeper_entries t SET status=next_status,
    submitted_at=CASE WHEN NEW.status='submitted' THEN NEW.submitted_at ELSE t.submitted_at END,
    updated_at=now()
  FROM public.staff_time_entries s
  WHERE s.payment_period_id=NEW.id AND s.id=t.id AND s.user_id=e.user_id
    AND t.intern_id=i.id AND t.owner_user_id=e.user_id AND t.subject_kind='intern'
    AND t.worked_on=s.worked_on AND t.duration_hours=s.hours AND NOT t.timer_active
    AND t.status IN ('draft','returned','submitted','manager_recommended')
    AND (i.path_type <> 'credit_bearing' OR
      (i.academic_start_date IS NOT NULL AND i.academic_end_date IS NOT NULL
       AND t.worked_on BETWEEN i.academic_start_date AND i.academic_end_date));
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS sync_intern_hours_review ON public.staff_payment_periods;
CREATE TRIGGER sync_intern_hours_review AFTER UPDATE OF status ON public.staff_payment_periods
FOR EACH ROW EXECUTE FUNCTION public.sync_intern_hours_review();
REVOKE ALL ON FUNCTION public.sync_intern_hours_review() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sync_intern_hours_review() TO service_role;
