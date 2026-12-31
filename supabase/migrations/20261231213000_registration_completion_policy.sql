-- Stage the new-registration policy without changing or blocking existing accounts.
-- A separate, explicit deployment cutover sets effective_at to the release instant.
create table public.sitguru_registration_policy (
  singleton boolean primary key default true check (singleton),
  effective_at timestamptz not null default 'infinity'
);
insert into public.sitguru_registration_policy(singleton) values (true);
alter table public.sitguru_registration_policy enable row level security;
revoke all on public.sitguru_registration_policy from anon, authenticated;
grant select, update on public.sitguru_registration_policy to service_role;

create table public.sitguru_registration_completions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_at timestamptz not null default now(),
  terms_accepted_at timestamptz not null,
  terms_version text not null default '2026-12-31'
);
alter table public.sitguru_registration_completions enable row level security;
revoke all on public.sitguru_registration_completions from anon, authenticated;
grant select on public.sitguru_registration_completions to service_role;

-- Only a trusted authentication creation timestamp determines grandfathering.
-- Staff invitations are not self-service marketplace registrations.
create function public.sitguru_registration_pending_for(p_user_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from auth.users u
    cross join public.sitguru_registration_policy p
    where u.id = p_user_id and p.singleton
      and u.created_at >= p.effective_at
      and u.invited_at is null
      and not exists (select 1 from public.sitguru_registration_completions c where c.user_id = u.id)
  );
$$;
revoke all on function public.sitguru_registration_pending_for(uuid) from public, anon, authenticated;
grant execute on function public.sitguru_registration_pending_for(uuid) to service_role;

create function public.sitguru_registration_pending()
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$ select public.sitguru_registration_pending_for(auth.uid()); $$;
revoke all on function public.sitguru_registration_pending() from public, anon;
grant execute on function public.sitguru_registration_pending() to authenticated, service_role;

-- A trusted API validates ZIP/city/state against the existing ZIP service.
-- Contact ownership is independently checked against Auth, not request metadata.
create function public.complete_sitguru_registration(
  p_user_id uuid, p_full_name text, p_city text, p_state text, p_zip text,
  p_terms_accepted boolean, p_latitude numeric, p_longitude numeric
) returns boolean language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  u auth.users%rowtype;
  full_name_clean text := regexp_replace(btrim(coalesce(p_full_name,'')), '\s+', ' ', 'g');
  normalized_phone text;
  contact_email text;
begin
  select * into u from auth.users where id=p_user_id for update;
  if not found then raise exception 'Registration session not found'; end if;
  if not public.sitguru_registration_pending_for(p_user_id) then return true; end if;
  contact_email := lower(btrim(coalesce(u.email,'')));
  normalized_phone := regexp_replace(coalesce(u.phone,''), '[^0-9]', '', 'g');
  if length(normalized_phone)=10 then normalized_phone := '1'||normalized_phone; end if;
  if u.email_confirmed_at is null or contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Verify your email address first';
  end if;
  if u.phone_confirmed_at is null or normalized_phone !~ '^1[2-9][0-9]{9}$' then
    raise exception 'Verify your US mobile number first';
  end if;
  if full_name_clean !~ '^[^[:space:]]+[[:space:]]+[^[:space:]]+' or length(full_name_clean)>160
    or coalesce(p_zip,'') !~ '^[0-9]{5}$' or nullif(btrim(p_city),'') is null
    or coalesce(p_state,'') !~ '^[A-Z]{2}$' or p_terms_accepted is distinct from true
    or (p_latitude is not null and p_latitude not between -90 and 90)
    or (p_longitude is not null and p_longitude not between -180 and 180) then
    raise exception 'Complete name, service location and terms before registration';
  end if;
  normalized_phone := '+'||normalized_phone;
  -- Register completion and sync canonical contact/location together atomically.
  insert into public.sitguru_registration_completions(user_id, terms_accepted_at)
    values (p_user_id, now()) on conflict (user_id) do nothing;
  update public.profiles set full_name=full_name_clean,
    first_name=split_part(full_name_clean,' ',1),last_name=substring(full_name_clean from position(' ' in full_name_clean)+1),
    email=contact_email,phone=normalized_phone,city=p_city,state=p_state,zip_code=p_zip,
    service_city=p_city,service_state=p_state,service_zip=p_zip,service_zip_code=p_zip,
    service_latitude=p_latitude,service_longitude=p_longitude,
    updated_at=now() where id=p_user_id or user_id=p_user_id;
  if not found then raise exception 'Registration profile unavailable'; end if;
  update public.gurus set email=contact_email,phone=normalized_phone,contact_phone=normalized_phone,
    mobile_phone=normalized_phone,phone_number=normalized_phone,city=p_city,state=p_state,
    zip_code=p_zip,postal_code=p_zip,service_city=p_city,service_state=p_state,
    service_zip=p_zip,service_zip_code=p_zip,service_latitude=p_latitude,service_longitude=p_longitude,
    latitude=p_latitude,longitude=p_longitude,updated_at=now()
    where (user_id=p_user_id or profile_id=p_user_id or id=p_user_id)
      and coalesce(status::text,'') not in ('archived','deleted','removed');
  update public.customers set email=contact_email,phone=normalized_phone,phone_number=normalized_phone,
    city=p_city,state=p_state,zip_code=p_zip,updated_at=now() where user_id=p_user_id or id=p_user_id;
  update public.ambassadors set email=contact_email,phone=normalized_phone,city=p_city,state=p_state,
    zip_code=p_zip,updated_at=now() where user_id=p_user_id or id=p_user_id;
  update auth.users set raw_user_meta_data=coalesce(raw_user_meta_data,'{}'::jsonb) ||
    jsonb_build_object('full_name',full_name_clean,'first_name',split_part(full_name_clean,' ',1),
      'last_name',substring(full_name_clean from position(' ' in full_name_clean)+1),
      'email',contact_email,'phone',normalized_phone,'zip_code',p_zip,'postal_code',p_zip,
      'service_city',p_city,'service_state',p_state,'service_zip',p_zip)
    where id=p_user_id;
  return true;
end;
$$;
revoke all on function public.complete_sitguru_registration(uuid,text,text,text,text,boolean,numeric,numeric) from public, anon, authenticated;
grant execute on function public.complete_sitguru_registration(uuid,text,text,text,text,boolean,numeric,numeric) to service_role;

-- Prevent public/booking eligibility from being enabled on a provisional account.
-- Existing profiles are grandfathered, regardless of current completeness.
create function public.enforce_sitguru_registration_publication()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  row_data jsonb := to_jsonb(new);
  owner_id uuid := coalesce(nullif(row_data->>'user_id','')::uuid,
    nullif(row_data->>'profile_id','')::uuid, nullif(row_data->>'id','')::uuid);
begin
  if public.sitguru_registration_pending_for(owner_id) and
    (coalesce((row_data->>'is_bookable')::boolean,false) or
     coalesce((row_data->>'is_public')::boolean,false) or
     coalesce((row_data->>'is_public_visible')::boolean,false) or
     coalesce(row_data->>'booking_status','')='bookable' or
     coalesce(row_data->>'public_status','')='public' or
     coalesce(row_data->>'approval_status','')='bookable') then
    raise exception 'Complete SitGuru registration before publishing or enabling bookings';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_sitguru_registration_publication() from public, anon, authenticated;
create trigger sitguru_registration_guru_publication before insert or update on public.gurus
for each row execute function public.enforce_sitguru_registration_publication();
create trigger sitguru_registration_profile_publication before insert or update on public.profiles
for each row execute function public.enforce_sitguru_registration_publication();
create trigger sitguru_registration_ambassador_publication before insert or update on public.ambassadors
for each row execute function public.enforce_sitguru_registration_publication();

-- Restrictive policies complement existing permissive RLS without widening access.
-- Pending self-service accounts cannot use direct authenticated booking writes.
create policy registration_complete_for_booking_insert on public.bookings
as restrictive for insert to authenticated with check (not public.sitguru_registration_pending());
create policy registration_complete_for_booking_update on public.bookings
as restrictive for update to authenticated using (not public.sitguru_registration_pending())
with check (not public.sitguru_registration_pending());
