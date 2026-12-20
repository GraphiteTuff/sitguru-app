begin;
create table public.community_sms_consent (
 id bigint generated always as identity primary key,
 member uuid not null references auth.users on delete cascade,
 phone text not null, service boolean not null, promotions boolean not null,
 source text not null, recorded timestamptz not null default now()
);
create index on public.community_sms_consent(member,id desc);
create table public.community_sms_stop(phone text primary key, stopped timestamptz default now());
create table public.community_sms_assignments(
 member uuid primary key references auth.users on delete cascade,
 agent uuid not null references auth.users on delete cascade, assigned_by uuid not null, assigned_at timestamptz default now()
);
create table public.community_sms (
 id uuid primary key default gen_random_uuid(), batch uuid not null default gen_random_uuid(),
 member uuid not null references auth.users on delete cascade, phone text not null,
 actor uuid, sender_role text, author text not null, body text not null, promo boolean not null default false,
 approval text, reviewer uuid, state text not null, sid text unique, cost numeric, currency text,
 due timestamptz not null default now(), created timestamptz not null default now(),
 unique(batch,member)
);
create index on public.community_sms(state,due);
create index on public.community_sms(member,created desc);
alter table public.community_sms enable row level security;
alter table public.community_sms_assignments enable row level security;
alter table public.community_sms_stop enable row level security;
alter table public.community_sms_consent enable row level security;
revoke all on public.community_sms,public.community_sms_assignments,public.community_sms_stop,public.community_sms_consent from public,anon,authenticated;
grant all on public.community_sms,public.community_sms_assignments,public.community_sms_stop,public.community_sms_consent to service_role;

create view public.community_sms_directory with (security_barrier=true) as
select p.id, coalesce(nullif(trim(p.full_name),''),nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),'Member') as name,
 array_remove(array[
 case when p.role in ('customer','pet_parent') then 'Pet Parents' end,
 case when p.role='guru' or exists(select 1 from public.gurus g where g.user_id=p.id and g.is_active is true) then 'Gurus' end,
 case when p.role='ambassador' or exists(select 1 from public.ambassadors a where a.user_id=p.id and a.archived_at is null) then 'Ambassadors' end,
 case when exists(select 1 from public.partners b where b.owner_user_id=p.id) then 'Partners' end,
 case when exists(select 1 from public.creator_network_profiles c where c.owner_user_id=p.id) then 'Creators' end,
 case when p.role='admin' or exists(select 1 from public.internship_interns i where i.user_id=p.id and i.portal_enabled and i.status='active') then 'Staff' end
 ],null) as groups, f.phone, a.agent, s.phone is not null as blocked,
 coalesce(c.service and n.sms_enabled and n.sms_consent_at is not null and n.sms_opted_out_at is null and n.transactional_enabled is true and s.phone is null,false) as service,
 coalesce(c.promotions and s.phone is null,false) as promotions
from public.profiles p join auth.users u on p.id=u.id
cross join lateral (select case when u.phone_confirmed_at is not null and u.phone ~ '^\+?1[0-9]{10}$' then '+'||ltrim(u.phone,'+') end phone) f
left join lateral (select * from public.community_sms_consent where member=p.id order by id desc limit 1) c on c.phone=f.phone
left join public.notification_preferences n on n.user_id=p.id
left join public.community_sms_stop s on s.phone=f.phone
left join public.community_sms_assignments a on a.member=p.id
where p.is_active is not false and p.is_archived is not true and p.is_test_account is not true and p.is_demo is not true
 and p.suspended_at is null and p.deleted_at is null and p.deactivated_at is null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now());
revoke all on public.community_sms_directory from public,anon,authenticated;
grant select on public.community_sms_directory to service_role;

create function public.community_sms_choice(uid uuid, number_e164 text, service_ok boolean, promo_ok boolean, origin_key text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtext(number_e164));
 if origin_key='STOP' then
   insert into public.community_sms_stop(phone) values(number_e164) on conflict do nothing;
   update public.community_sms set state='cancelled' where phone=number_e164 and state in ('queued','review');
 elsif origin_key='START' then
   delete from public.community_sms_stop where phone=number_e164;
   return;
 elsif not exists(select from public.community_sms_directory where id=uid and phone=number_e164 and not blocked) then
   raise exception 'Phone unavailable';
 end if;
 if uid is null then return; end if;
 insert into public.community_sms_consent(member,phone,service,promotions,source) values(uid,number_e164,service_ok,promo_ok,origin_key);
 insert into public.notification_preferences(user_id,sms_enabled,sms_consent_at,sms_opted_out_at,transactional_enabled)
 values(uid,service_ok,case when service_ok then now() end,case when not service_ok then now() end,true)
 on conflict(user_id) do update set sms_enabled=excluded.sms_enabled,sms_consent_at=excluded.sms_consent_at,
 sms_opted_out_at=excluded.sms_opted_out_at,updated_at=now();
 update public.community_sms set state='cancelled' where member=uid and state in ('queued','review') and
 (phone<>number_e164 or (promo and not promo_ok) or (not promo and not service_ok));
end $$;
revoke execute on function public.community_sms_choice(uuid,text,boolean,boolean,text) from public,anon,authenticated;
grant execute on function public.community_sms_choice(uuid,text,boolean,boolean,text) to service_role;
commit;
