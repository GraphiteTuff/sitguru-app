-- Consolidated public identity; historical attribution and financial rows are immutable.
begin;
set local lock_timeout='5s';
lock table public.pawperks_account_referral_codes,public.pawperks_referral_code_aliases,
 public.profiles,public.gurus,public.ambassadors,public.referral_profiles,public.partners,
 public.affiliates,public.creator_network_profiles,public.referral_codes in share row exclusive mode;

create temp table sg_before on commit drop as select
 (select count(*) from public.pawperks_referral_relationships) relationships,
 (select count(*) from public.pawperks_referral_events) events,
 (select count(*) from public.referral_rewards) rewards,
 (select coalesce(sum(amount),0) from public.referral_rewards) reward_total,
 (select coalesce(sum(earned_rewards),0) from public.referral_profiles) earned,
 (select coalesce(sum(pending_rewards),0) from public.referral_profiles) pending,
 (select coalesce(sum(paid_rewards),0) from public.referral_profiles) paid,
 (select coalesce(sum(available_credit),0) from public.referral_profiles) credit,
 (select coalesce(sum(lifetime_earnings),0) from public.affiliates) affiliate_earned;

-- Register current business and creator identities without changing their
-- program configuration, payout balances, public slugs or verified owners.
do $repair$
declare p record; a record; c record; new_code text; cid uuid;
begin
 for p in select * from public.partners where status='active' and length(referral_code)<>8 loop
  if p.owner_user_id is null or not exists(select 1 from auth.users u where u.id=p.owner_user_id)
   or exists(select 1 from public.pawperks_account_referral_codes x where x.normalized_code=public.normalize_sitguru_referral_code(p.referral_code))
   or exists(select 1 from public.pawperks_referral_code_aliases x where x.normalized_alias_code=public.normalize_sitguru_referral_code(p.referral_code))
   or exists(select 1 from public.referral_codes x where x.partner_id=p.id or x.slug=p.slug or public.normalize_sitguru_referral_code(x.code)=public.normalize_sitguru_referral_code(p.referral_code))
  then raise exception 'Unverified Partner claim'; end if;
  new_code:=public.sitguru_allocate_member_code(p.business_name);
  update public.partners set referral_code=new_code where id=p.id;
  insert into public.referral_codes(owner_user_id,owner_type,partner_id,code,normalized_code,slug,owner_name,campaign_type,program_type,status,source)
  values(p.owner_user_id,'partner',p.id,new_code,new_code,p.slug,p.business_name,'partner_referral','partner','active','partner_profile');
  select id into strict cid from public.pawperks_account_referral_codes x where x.code=new_code and x.partner_id=p.id and x.user_id=p.owner_user_id and x.status='active';
  insert into public.pawperks_referral_code_aliases(canonical_code_id,alias_code,normalized_alias_code,status,source)
  values(cid,p.referral_code,public.normalize_sitguru_referral_code(p.referral_code),'active','command_center_backfill');
 end loop;
 for c in select * from public.creator_network_profiles where active and nullif(trim(referral_code),'') is null loop
  new_code:=public.sitguru_allocate_member_code(coalesce(nullif(trim(c.organization),''),c.public_name));
  update public.creator_network_profiles set referral_code=new_code where slug=c.slug;
  if not exists(select 1 from public.pawperks_account_referral_codes x where x.code=new_code and x.owner_type='creator' and x.legacy_source_table='creator_network_profiles' and x.legacy_source_id=c.slug and x.status='active') then raise exception 'Creator registration failed'; end if;
 end loop;
 for a in select * from public.affiliates where status='active' and length(referral_code)<>8 loop
  if exists(select 1 from public.pawperks_account_referral_codes x where x.normalized_code=public.normalize_sitguru_referral_code(a.referral_code))
   or exists(select 1 from public.pawperks_referral_code_aliases x where x.normalized_alias_code=public.normalize_sitguru_referral_code(a.referral_code))
   or exists(select 1 from public.referral_codes x where public.normalize_sitguru_referral_code(x.code)=public.normalize_sitguru_referral_code(a.referral_code))
  then raise exception 'Unverified Affiliate claim'; end if;
  new_code:=public.sitguru_allocate_member_code(a.display_name);
  update public.affiliates set referral_code=new_code,
   customer_referral_url='https://www.sitguru.com/signup?ref='||new_code||'&type=customer',
   guru_referral_url='https://www.sitguru.com/signup?ref='||new_code||'&type=guru',
   partner_referral_url='https://www.sitguru.com/signup?ref='||new_code||'&type=partner' where id=a.id;
  select id into strict cid from public.pawperks_account_referral_codes x where x.code=new_code and x.owner_type='affiliate' and x.legacy_source_table='affiliates' and x.legacy_source_id=a.id::text and x.status='active';
  insert into public.pawperks_referral_code_aliases(canonical_code_id,alias_code,normalized_alias_code,status,source)
  values(cid,a.referral_code,public.normalize_sitguru_referral_code(a.referral_code),'active','command_center_backfill');
 end loop;
end $repair$;

-- An orphaned administrative referral row is not an eligible member. Retire
-- its unclaimed code only when there is no financial or attribution history.
-- Leave the original account row and all balances untouched.
do $orphan$
declare r record;
begin
 for r in select rp.id referral_profile_id,rp.user_id,rp.referral_code,c.id canonical_id from public.referral_profiles rp
  join public.profiles p on p.id=rp.user_id join public.pawperks_account_referral_codes c on c.normalized_code=public.normalize_sitguru_referral_code(rp.referral_code)
  where p.role='admin' and c.user_id is null and c.status='active' and not exists(select 1 from auth.users u where u.id=rp.user_id)
  and rp.available_credit=0 and rp.earned_rewards=0 and rp.pending_rewards=0 and rp.paid_rewards=0
  and not exists(select 1 from public.pawperks_referral_relationships x where x.canonical_code_id=c.id or x.referrer_user_id=rp.user_id)
  and not exists(select 1 from public.pawperks_referral_events x where x.canonical_code_id=c.id or x.referrer_user_id=rp.user_id)
  and not exists(select 1 from public.referrals x where x.referrer_user_id=rp.user_id or x.referral_code=rp.referral_code)
  and not exists(select 1 from public.referral_codes x where x.code=rp.referral_code)
  and not exists(select 1 from public.pawperks_referral_code_aliases x where x.canonical_code_id=c.id)
 loop
  update public.pawperks_account_referral_codes set status='inactive' where id=r.canonical_id and user_id is null;
  insert into public.pawperks_referral_conflicts(referral_code,conflict_key,conflict_type,status,notes,metadata)
  values(r.referral_code,'command-center-orphan:'||r.referral_profile_id::text,'missing_owner','resolved','Retired zero-balance administrative code with no verified login. No ownership or rewards transferred.',jsonb_build_object('referral_profile_id',r.referral_profile_id,'canonical_code_id',r.canonical_id));
 end loop;
end $orphan$;

alter table public.pawperks_account_referral_codes add column if not exists member_primary boolean not null default false;
create temp table sg_eligible_members on commit drop as
 select p.id,p.role,p.first_name,p.full_name,p.referral_code from public.profiles p join auth.users u on u.id=p.id
 where p.role in ('customer','pet_parent','pet_owner','guru','ambassador','both')
 and p.account_status='active' and not coalesce(p.is_archived,false) and not coalesce(p.is_test_account,false)
 and not exists(select 1 from public.account_merge_aliases a where a.duplicate_user_id=p.id and a.status='active');

-- Backfill verified members without a registered, human-readable code.
do $members$
declare p record; candidate text;
begin
 for p in select * from sg_eligible_members loop
  if not exists(select 1 from public.pawperks_account_referral_codes c
    where c.user_id=p.id and c.status='active' and length(c.code)=8 and c.code ~ '^[A-Z]{1,4}-[0-9]{3,6}$'
    and c.owner_type in ('customer','pet_parent','guru','ambassador','multi_role','profile') and c.partner_id is null) then
   candidate:=public.sitguru_allocate_member_code(coalesce(nullif(trim(p.first_name),''),p.full_name));
   insert into public.pawperks_account_referral_codes(code,normalized_code,user_id,profile_id,owner_type,primary_role,owner_display_name,program_context,program_type,campaign_type,status,is_default)
   values(candidate,candidate,p.id,p.id,case when p.role in ('customer','pet_parent','pet_owner') then 'pet_parent' when p.role='both' then 'multi_role' else p.role end,
     p.role,p.full_name,'pawperks','account_referral','member_referral','active',true);
  end if;
 end loop;
end $members$;
with ranked as (
 select c.id,row_number() over(partition by c.user_id order by
  c.member_primary desc,
  (p.referral_code=c.code) desc nulls last,
  case when p.role='guru' and c.owner_type='guru' then 0
       when p.role='ambassador' and c.owner_type='ambassador' then 0
       when p.role in ('customer','pet_parent','pet_owner') and c.owner_type in ('customer','pet_parent') then 0 else 1 end,
  c.is_default desc,c.created_at,c.id) rn
 from public.pawperks_account_referral_codes c join sg_eligible_members p on p.id=c.user_id
 where c.status='active' and length(c.code)=8 and c.code ~ '^[A-Z]{1,4}-[0-9]{3,6}$'
 and c.owner_type in ('customer','pet_parent','guru','ambassador','multi_role','profile') and c.partner_id is null
)
update public.pawperks_account_referral_codes c set member_primary=(r.rn=1) from ranked r where c.id=r.id and c.member_primary is distinct from (r.rn=1);
create unique index if not exists sitguru_one_primary_member_code on public.pawperks_account_referral_codes(user_id)
 where member_primary and status='active' and user_id is not null;

-- The existing primary is stable when a member adds another role.
create or replace function public.sitguru_set_member_primary()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.user_id is null or new.status<>'active' or length(new.code)<>8 or
    new.code !~ '^[A-Z]{1,4}-[0-9]{3,6}$' or
    new.owner_type not in ('customer','pet_parent','guru','ambassador','multi_role','profile') or new.partner_id is not null then
   new.member_primary:=false;
   return new;
 end if;
 if tg_op='UPDATE' then
   if old.user_id=new.user_id and old.status=new.status and old.owner_type=new.owner_type and old.code=new.code and old.partner_id is not distinct from new.partner_id then
     new.member_primary:=old.member_primary;
     return new;
   end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,9131));
 new.member_primary:=not exists(select 1 from public.pawperks_account_referral_codes c
   where c.user_id=new.user_id and c.member_primary and c.status='active' and c.id<>new.id);
 return new;
end $$;
drop trigger if exists zzz_sitguru_member_primary on public.pawperks_account_referral_codes;
create trigger zzz_sitguru_member_primary before insert or update on public.pawperks_account_referral_codes
for each row execute function public.sitguru_set_member_primary();

-- Service-only account-level view. Historical program codes remain in the
-- same identity group, never displayed as additional personal codes.
create or replace view public.sitguru_referral_identity_directory with (security_invoker=true) as
with base as (
 select c.*,case
   when c.partner_id is not null then 'partner:'||c.partner_id::text
   when c.owner_type in ('creator','affiliate') then c.owner_type||':'||coalesce(c.legacy_source_id,c.id::text)
   when c.user_id is not null then 'member:'||c.user_id::text
   else 'record:'||c.id::text end identity_key
 from public.pawperks_account_referral_codes c
 where c.status='active' and c.owner_type<>'system' and length(c.code)=8
), ranked as (
 select b.*,row_number() over(partition by identity_key order by member_primary desc,is_default desc,created_at,id) rn from base b
), aliases as (
 select b.identity_key,count(*) alias_count from base b join public.pawperks_referral_code_aliases a on a.canonical_code_id=b.id and a.status='active' group by b.identity_key
), stats as (
 select b.identity_key,count(distinct r.referred_user_id) signups,
 count(distinct r.referred_user_id) filter(where r.first_booking_at is not null) bookings
 from base b join public.pawperks_referral_relationships r on r.canonical_code_id=b.id group by b.identity_key
), grouped as (
 select identity_key,array_agg(distinct owner_type order by owner_type) programs,count(*) code_count,bool_or(user_id is not null) linked_login
 from ranked group by identity_key
)
select g.identity_key,r.id primary_code_id,r.code primary_code,
 coalesce(nullif(trim(p.full_name),''),nullif(trim(r.owner_display_name),''),r.code) display_name,
 r.user_id,r.owner_type,g.programs,g.code_count,g.linked_login,
 coalesce(a.alias_count,0) alias_count,coalesce(s.signups,0) confirmed_signups,
 coalesce(s.bookings,0) confirmed_first_bookings,
 case when g.identity_key like 'member:%' and not r.member_primary then 'primary_review'
      when not g.linked_login and r.owner_type not in ('partner','creator','ambassador_lead','guru_lead') then 'login_review'
      when not g.linked_login then 'no_linked_login'
      else 'registered' end health,
 r.created_at
from grouped g join ranked r on r.identity_key=g.identity_key and r.rn=1
left join public.profiles p on p.id=r.user_id
left join aliases a on a.identity_key=g.identity_key
left join stats s on s.identity_key=g.identity_key;
revoke all on public.sitguru_referral_identity_directory from public,anon,authenticated;
grant select on public.sitguru_referral_identity_directory to service_role;

do $verify$
begin
 if exists(select 1 from sg_eligible_members m where not exists(select 1 from public.pawperks_account_referral_codes c where c.user_id=m.id and c.status='active' and c.member_primary and length(c.code)=8)) then raise exception 'Missing primary member code'; end if;
 if exists(select 1 from sg_before b where b.relationships<>(select count(*) from public.pawperks_referral_relationships)
 or b.events<>(select count(*) from public.pawperks_referral_events) or b.rewards<>(select count(*) from public.referral_rewards)
 or b.reward_total<>(select coalesce(sum(amount),0) from public.referral_rewards)
 or b.earned<>(select coalesce(sum(earned_rewards),0) from public.referral_profiles)
 or b.pending<>(select coalesce(sum(pending_rewards),0) from public.referral_profiles)
 or b.paid<>(select coalesce(sum(paid_rewards),0) from public.referral_profiles)
 or b.credit<>(select coalesce(sum(available_credit),0) from public.referral_profiles)
 or b.affiliate_earned<>(select coalesce(sum(lifetime_earnings),0) from public.affiliates))
 then raise exception 'Referral history or money changed unexpectedly'; end if;
end $verify$;
commit;
