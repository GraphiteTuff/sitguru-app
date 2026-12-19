-- Pin access to the selected Guru even if the booking is reassigned.
alter table public.parent_gallery add column shared_guru uuid;
grant update (shared_guru) on public.parent_gallery to authenticated;
