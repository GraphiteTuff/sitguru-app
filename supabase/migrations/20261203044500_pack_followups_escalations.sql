alter table public.pack_followups
 add column if not exists escalation_status text not null default 'none' check(escalation_status in ('none','open','resolved')),
 add column if not exists escalation_target text check(escalation_target in ('manager','admin','both')),
 add column if not exists escalation_priority text check(escalation_priority in ('normal','urgent')),
 add column if not exists escalation_reason text,
 add column if not exists escalated_by uuid,
 add column if not exists escalated_at timestamptz,
 add column if not exists resolution text,
 add column if not exists resolved_by uuid,
 add column if not exists resolved_at timestamptz;
create index if not exists pack_followups_escalation_idx on public.pack_followups (escalation_status, escalation_target) where escalation_status='open';
