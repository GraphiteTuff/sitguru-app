-- Rotate active member codes without changing financial history or account ownership.
-- Run only AFTER alias-aware application code is live. Use a rollback rehearsal first.
-- Existing technical tokens, system records, archived accounts and ambiguous owners remain untouched.
begin;
set local lock_timeout = '5s';
lock table public.pawperks_account_referral_codes, public.pawperks_referral_code_aliases,
  public.referral_profiles, public.referral_codes, public.profiles, public.gurus,
  public.ambassadors, public.partners, public.guru_referral_campaigns, public.ambassador_leads
  in share row exclusive mode;

-- Permit a validated referral-only rotation within this transaction. This is not
-- a waiver of public-readiness rules: all other fields must be unchanged,
-- and the replacement must be registered to the same Guru with an active alias.
-- Restore the original function before committing, leaving the policy unchanged.
create temporary table sg_original_readiness_guard on commit drop as
select pg_get_functiondef('public.enforce_new_guru_service_area_required()'::regprocedure) definition;
do $install_guard$
declare original_definition text; normalized_definition text; patched_definition text;
begin
  select definition into strict original_definition from sg_original_readiness_guard;
  normalized_definition := replace(original_definition,chr(13),'');
  patched_definition := replace(normalized_definition,
    E'begin\n  if new.user_id is not null then',
    $guard$begin
  if TG_OP = 'UPDATE' then
    if new.referral_code is distinct from old.referral_code
      and length(new.referral_code)=8
      and (to_jsonb(new)-'referral_code'-'updated_at')=(to_jsonb(old)-'referral_code'-'updated_at')
      and exists (
        select 1 from public.pawperks_account_referral_codes c
        join public.pawperks_referral_code_aliases a on a.canonical_code_id=c.id
        where c.normalized_code=public.normalize_sitguru_referral_code(new.referral_code)
          and a.normalized_alias_code=public.normalize_sitguru_referral_code(old.referral_code)
          and c.status='active' and a.status='active' and a.source='eight_character_rollout'
          and ((c.user_id=new.user_id and (c.guru_id is null or c.guru_id=new.id))
               or (c.guru_id=new.id and c.user_id is null))
      )
    then return new;
    end if;
  end if;
  if new.user_id is not null then$guard$);
  if patched_definition=normalized_definition then raise exception 'Readiness function changed; review migration'; end if;
  execute patched_definition;
end $install_guard$;

create temporary table sg_short_referral_map on commit drop as
with source_owners as (
  select public.normalize_sitguru_referral_code(referral_code) code, coalesce(user_id,id) uid from public.profiles where referral_code is not null
  union all select public.normalize_sitguru_referral_code(referral_code),user_id from public.gurus where referral_code is not null
  union all select public.normalize_sitguru_referral_code(referral_code),user_id from public.ambassadors where referral_code is not null
  union all select public.normalize_sitguru_referral_code(referral_code),owner_user_id from public.partners where referral_code is not null
  union all select public.normalize_sitguru_referral_code(referral_code),user_id from public.referral_profiles
  union all select public.normalize_sitguru_referral_code(referral_code),guru_user_id from public.guru_referral_campaigns where referral_code is not null
  union all select public.normalize_sitguru_referral_code(code),coalesce(owner_user_id,issued_to_user_id) from public.referral_codes
), ownership as (
  select s.code,array_agg(distinct u.id) uids from source_owners s join auth.users u on u.id=s.uid group by 1
), eligible as (
  select c.id,c.normalized_code old_code,c.owner_type,c.user_id original_uid,coalesce(c.user_id,o.uids[1]) uid,
    coalesce(nullif(trim(p.first_name),''),nullif(trim(p.full_name),''),nullif(trim(c.owner_display_name),''),nullif(trim(rc.owner_name),''),'') display_name
  from public.pawperks_account_referral_codes c left join ownership o on o.code=c.normalized_code
  left join public.profiles p on p.id=coalesce(c.user_id,o.uids[1])
  left join public.referral_codes rc on rc.id=c.legacy_referral_code_id
  where c.status='active' and length(c.code)<>8 and c.owner_type<>'system' and c.code !~ '^(SGQR|SGPUB)-'
    and coalesce(cardinality(o.uids),0)<=1 and (c.user_id is null or o.uids is null or c.user_id=any(o.uids))
), named as (
  select *,coalesce(nullif(left(upper(regexp_replace(split_part(case
    when display_name like '%@%' or lower(display_name) in ('pet parent','customer','unknown','guru','user','member')
      then 'PAW' else trim(display_name) end,' ',1),'[^A-Za-z]','','g')),4),''),'PAW') prefix
  from eligible
), targets as (
  select *,row_number() over(partition by prefix order by id) rn from named
), occupied as (
  select normalized_code code from public.pawperks_account_referral_codes
  union select normalized_alias_code from public.pawperks_referral_code_aliases
  union select code from source_owners
  union select public.normalize_sitguru_referral_code(slug) from public.referral_codes where slug is not null
  union select public.normalize_sitguru_referral_code(referral_code) from public.affiliates
  union select public.normalize_sitguru_referral_code(referral_code) from public.guru_leads
  union select public.normalize_sitguru_referral_code(referral_code) from public.ambassador_leads
), pool as (
  select p.prefix,p.prefix||'-'||lpad(n::text,7-length(p.prefix),'0') code from (select distinct prefix from targets)p cross join generate_series(0,999)n
), available as (
  select prefix,code,row_number() over(partition by prefix order by md5(code),code) rn from pool
  where not exists(select 1 from occupied o where o.code=pool.code)
)
select t.id,t.owner_type,t.old_code,a.code new_code,t.uid,t.original_uid
from targets t left join available a on a.prefix=t.prefix and a.rn=t.rn;

create temporary table sg_rotation_results(id uuid primary key, outcome text not null) on commit drop;
create temporary table sg_referral_before on commit drop as
select (select count(*) from public.pawperks_account_referral_codes) canonical_count,
 (select count(*) from public.referral_profiles) profile_count,
 (select coalesce(sum(available_credit),0) from public.referral_profiles) credit_total,
 (select coalesce(sum(earned_rewards),0) from public.referral_profiles) earned_total,
 (select coalesce(sum(pending_rewards),0) from public.referral_profiles) pending_total,
 (select coalesce(sum(paid_rewards),0) from public.referral_profiles) paid_total,
 (select count(*) from public.referral_codes) registry_count,
 (select count(*) from public.pawperks_referral_relationships) relationships,
 (select count(*) from public.referral_rewards) rewards,
 (select count(*) from public.referral_conversions) conversions;

do $$
declare m record; guru_before jsonb; guru_after jsonb;
begin
  if exists(select 1 from sg_short_referral_map where new_code is null or length(new_code)<>8 or new_code !~ '^[A-Z]{1,4}-[0-9]{3,6}$')
    or (select count(*) from sg_short_referral_map)<>(select count(distinct new_code) from sg_short_referral_map) then
    raise exception 'Short code allocation failed';
  end if;

  for m in select * from sg_short_referral_map order by id loop
    begin
      select coalesce(jsonb_object_agg(g.id,to_jsonb(g)-'referral_code'-'updated_at'),'{}'::jsonb)
        into guru_before from public.gurus g where public.normalize_sitguru_referral_code(g.referral_code)=m.old_code;
      insert into public.pawperks_referral_code_aliases(canonical_code_id,alias_code,normalized_alias_code,status,source)
        values(m.id,m.old_code,m.old_code,'active','eight_character_rollout');
      update public.pawperks_account_referral_codes c set code=m.new_code,normalized_code=m.new_code
        where c.id=m.id and c.normalized_code=m.old_code;
      update public.referral_profiles r set referral_code=m.new_code,
        referral_link=coalesce(replace(replace(r.referral_link,m.old_code,m.new_code),lower(m.old_code),m.new_code),'https://www.sitguru.com/signup?ref='||m.new_code||'&type=customer')
        where public.normalize_sitguru_referral_code(r.referral_code)=m.old_code;
      update public.referral_codes r set code=m.new_code,normalized_code=m.new_code,
        landing_path=replace(replace(r.landing_path,m.old_code,m.new_code),lower(m.old_code),m.new_code),
        landing_url=replace(replace(r.landing_url,m.old_code,m.new_code),lower(m.old_code),m.new_code)
        where public.normalize_sitguru_referral_code(r.code)=m.old_code and r.status='active';
      update public.profiles p set referral_code=m.new_code
        where public.normalize_sitguru_referral_code(p.referral_code)=m.old_code and not coalesce(p.is_archived,false) and not coalesce(p.is_test_account,false);
      update public.gurus g set referral_code=m.new_code
        where public.normalize_sitguru_referral_code(g.referral_code)=m.old_code and not coalesce(g.is_archived,false) and not coalesce(g.is_test_account,false)
        and coalesce(g.status,'active') not in ('archived','inactive','disabled','deleted','expired');
      select coalesce(jsonb_object_agg(g.id,to_jsonb(g)-'referral_code'-'updated_at'),'{}'::jsonb)
        into guru_after from public.gurus g where guru_before ? g.id::text;
      if guru_before is distinct from guru_after then
        raise exception using errcode='P0001',message='Referral-only update changed other Guru fields';
      end if;
      update public.ambassadors a set referral_code=m.new_code,
        referral_link=replace(replace(a.referral_link,m.old_code,m.new_code),lower(m.old_code),m.new_code),
        customer_referral_url=replace(replace(a.customer_referral_url,m.old_code,m.new_code),lower(m.old_code),m.new_code),
        pet_parent_referral_url=replace(replace(a.pet_parent_referral_url,m.old_code,m.new_code),lower(m.old_code),m.new_code),
        guru_referral_url=replace(replace(a.guru_referral_url,m.old_code,m.new_code),lower(m.old_code),m.new_code),
        partner_referral_url=replace(replace(a.partner_referral_url,m.old_code,m.new_code),lower(m.old_code),m.new_code)
        where public.normalize_sitguru_referral_code(a.referral_code)=m.old_code and not coalesce(a.is_archived,false) and not coalesce(a.is_test_account,false)
        and coalesce(a.status,'active') not in ('archived','inactive','disabled','deleted','expired');
      update public.partners p set referral_code=m.new_code where public.normalize_sitguru_referral_code(p.referral_code)=m.old_code and p.status='active';
      update public.guru_referral_campaigns g set referral_code=m.new_code,
        referral_url=replace(replace(g.referral_url,m.old_code,m.new_code),lower(m.old_code),m.new_code)
        where public.normalize_sitguru_referral_code(g.referral_code)=m.old_code and g.is_active
        and not exists(select 1 from public.profiles p where p.id=g.guru_user_id and coalesce(p.is_archived,false));
      update public.ambassador_leads a set referral_code=m.new_code,
        referral_link=replace(replace(a.referral_link,m.old_code,m.new_code),lower(m.old_code),m.new_code)
        where m.owner_type='ambassador_lead' and public.normalize_sitguru_referral_code(a.referral_code)=m.old_code;
      if not exists(select 1 from public.pawperks_account_referral_codes c
        join public.pawperks_referral_code_aliases a on a.canonical_code_id=c.id
        where c.id=m.id and c.code=m.new_code and c.status='active' and a.normalized_alias_code=m.old_code and a.status='active'
        and (c.user_id is not distinct from m.original_uid or (m.original_uid is null and c.user_id=m.uid))) then
        raise exception 'Canonical owner, code, status or alias verification failed';
      end if;
      insert into sg_rotation_results values(m.id,'rotated');
    exception when raise_exception then
      if SQLERRM like 'Guru cannot become publicly visible,%' or SQLERRM='Referral-only update changed other Guru fields' then
        insert into sg_rotation_results values(m.id,'guru_readiness_review');
      else raise;
      end if;
    end;
  end loop;

  if exists(select 1 from sg_referral_before b where
    b.canonical_count<>(select count(*) from public.pawperks_account_referral_codes)
    or b.profile_count<>(select count(*) from public.referral_profiles)
    or b.registry_count<>(select count(*) from public.referral_codes)
    or b.credit_total<>(select coalesce(sum(available_credit),0) from public.referral_profiles)
    or b.earned_total<>(select coalesce(sum(earned_rewards),0) from public.referral_profiles)
    or b.pending_total<>(select coalesce(sum(pending_rewards),0) from public.referral_profiles)
    or b.paid_total<>(select coalesce(sum(paid_rewards),0) from public.referral_profiles)
    or b.relationships<>(select count(*) from public.pawperks_referral_relationships)
    or b.rewards<>(select count(*) from public.referral_rewards)
    or b.conversions<>(select count(*) from public.referral_conversions))
  then raise exception 'Referral counts or reward balances changed unexpectedly'; end if;
end $$;
-- Restore the exact original function; no permanent bypass is introduced.
do $restore_guard$
declare original_definition text;
begin
  select definition into strict original_definition from sg_original_readiness_guard;
  execute original_definition;
  if pg_get_functiondef('public.enforce_new_guru_service_area_required()'::regprocedure) is distinct from original_definition
  then raise exception 'Original readiness policy was not restored'; end if;
end $restore_guard$;
-- RESULT / COMMIT POINT: substitute a deliberate exception for commit during rehearsal.
commit;
