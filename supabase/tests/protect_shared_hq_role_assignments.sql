-- Run only on an isolated database.
begin;
insert into public.profiles(id,role) values (gen_random_uuid(),'super_admin');
set local role authenticated;
do $$
declare
  member uuid := gen_random_uuid();
  attempted_staff uuid := gen_random_uuid();
begin
  perform set_config('request.jwt.claim.sub', member::text, true);
  insert into public.profiles(id,role) values (member,'customer');
  update public.profiles set role = 'both' where id = member;
  begin
    update public.profiles set role = 'super_admin' where id = member;
    raise exception 'A member changed their own role into a staff role';
  exception when insufficient_privilege then null;
  end;
  begin
    perform set_config('request.jwt.claim.sub', attempted_staff::text, true);
    insert into public.profiles(id,role) values (attempted_staff,'super_admin');
    raise exception 'A member inserted a staff role';
  exception when insufficient_privilege then null;
  end;
  if not exists(select 1 from public.profiles where id = member and role = 'both') then
    raise exception 'Ordinary member role update failed';
  end if;
end;
$$;
rollback;
