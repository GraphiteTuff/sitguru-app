begin;

create function public.protect_sitguru_staff_profile_role()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  member_roles constant text[] := array[
    '', 'customer','pet_parent','pet_owner','parent','guru','provider','sitter','walker','both',
    'ambassador','partner','business','affiliate','member','user','intern'
  ];
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'UPDATE' and new.role is not distinct from old.role then return new; end if;
  if lower(btrim(coalesce(new.role,''))) <> all(member_roles) then
    raise exception 'Staff roles require a managed HQ assignment' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and lower(btrim(coalesce(old.role,''))) <> all(member_roles) then
    raise exception 'Staff roles require a managed HQ assignment' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_sitguru_staff_profile_role() from public, anon, authenticated;
create trigger protect_sitguru_staff_profile_role
  before insert or update of role on public.profiles
  for each row execute function public.protect_sitguru_staff_profile_role();

commit;
