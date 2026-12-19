-- Separate from the public Pet Passport buckets. No anonymous reads or overwrites.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('parent-gallery','parent-gallery',false,31457280,
  array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm']);

create table public.parent_gallery (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  path text not null unique,
  caption text not null default '' check (length(caption) <= 180),
  favorite boolean not null default false,
  shared_booking uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now(),
  check (path ~ ('^' || owner_id || '/' || pet_id || '/[0-9a-f-]{36}[.](jpg|png|webp|mp4|mov|webm)$'))
);
create index parent_gallery_owner on public.parent_gallery(owner_id,created_at desc);
create index parent_gallery_pet on public.parent_gallery(pet_id);
create index parent_gallery_booking on public.parent_gallery(shared_booking) where shared_booking is not null;
alter table public.parent_gallery enable row level security;
revoke all on public.parent_gallery from public, anon, authenticated;
grant select, delete, insert (pet_id,path,caption), update (caption,favorite,shared_booking)
  on public.parent_gallery to authenticated;
grant select on public.parent_gallery to service_role;

create policy gallery_owner on public.parent_gallery for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()) and exists (
  select 1 from public.pets p where p.id = parent_gallery.pet_id and p.owner_id = (select auth.uid())
));

create policy gallery_upload on storage.objects for insert to authenticated
with check (bucket_id = 'parent-gallery' and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.pets p where p.id::text = (storage.foldername(storage.objects.name))[2]
    and p.owner_id = (select auth.uid())));
create policy gallery_read on storage.objects for select to authenticated
using (bucket_id = 'parent-gallery' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy gallery_remove on storage.objects for delete to authenticated
using (bucket_id = 'parent-gallery' and (storage.foldername(name))[1] = (select auth.uid())::text);
