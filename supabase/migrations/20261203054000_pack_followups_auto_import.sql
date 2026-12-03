-- Idempotent source identity for automatically queued outreach.
alter table public.pack_followups drop constraint if exists pack_followups_member_type_check;
alter table public.pack_followups add constraint pack_followups_member_type_check check (member_type in ('guru','pet_parent','partner','other'));
alter table public.pack_followups add column if not exists source_type text;
alter table public.pack_followups add column if not exists source_record_id uuid;
alter table public.pack_followups add constraint pack_followups_source_pair_check check (
  (source_type is null and source_record_id is null) or
  (source_type in ('gurus','profiles','partners') and source_record_id is not null)
);
create unique index if not exists pack_followups_source_unique_idx
  on public.pack_followups(source_type,source_record_id)
  where source_type is not null and source_record_id is not null;
create index if not exists pack_followups_member_email_idx
  on public.pack_followups(lower(member_email)) where member_email is not null;
