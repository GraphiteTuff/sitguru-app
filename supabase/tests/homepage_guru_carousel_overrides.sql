-- Run only against an isolated staging/test database. All fixtures roll back.
begin;
do $$ begin
  if not has_column_privilege('anon','public.homepage_guru_carousel_overrides','included','SELECT')
    or has_column_privilege('anon','public.homepage_guru_carousel_overrides','updated_by','SELECT')
    or has_table_privilege('authenticated','public.homepage_guru_carousel_overrides','INSERT,UPDATE,DELETE')
    or has_table_privilege('anon','public.homepage_guru_carousel_overrides','INSERT,UPDATE,DELETE')
  then raise exception 'Unexpected carousel privileges'; end if;
end $$;

insert into public.gurus (id,display_name,is_active,is_public,profile_photo_url)
values ('7a8bbd10-25fb-4f3b-9e99-48a9c1710101','Carousel fixture visible',true,true,'/avatars/fixture.webp'),
('7a8bbd10-25fb-4f3b-9e99-48a9c1710102','Carousel fixture private',true,false,'/avatars/fixture.webp');

set local role service_role;
insert into public.homepage_guru_carousel_overrides(guru_id,included) values
('7a8bbd10-25fb-4f3b-9e99-48a9c1710101',false),('7a8bbd10-25fb-4f3b-9e99-48a9c1710102',false);

set local role anon;
do $$ begin
  if not exists(select 1 from public.homepage_guru_carousel_overrides where guru_id='7a8bbd10-25fb-4f3b-9e99-48a9c1710101' and included=false) then raise exception 'Visible override is not readable'; end if;
  if exists(select 1 from public.homepage_guru_carousel_overrides where guru_id='7a8bbd10-25fb-4f3b-9e99-48a9c1710102') then raise exception 'Private override exposed'; end if;
end $$;

set local role service_role;
update public.homepage_guru_carousel_overrides set included=true where guru_id='7a8bbd10-25fb-4f3b-9e99-48a9c1710101';

set local role anon;
do $$ begin
  if not exists(select 1 from public.homepage_guru_carousel_overrides where guru_id='7a8bbd10-25fb-4f3b-9e99-48a9c1710101' and included=true) then raise exception 'Restore did not persist'; end if;
end $$;
reset role;
rollback;
