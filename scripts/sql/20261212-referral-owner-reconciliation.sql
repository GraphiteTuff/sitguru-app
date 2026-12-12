-- Reconcile prior approved duplicate-account merges and provision missing
-- PawPerks codes. Retire the disputed legacy claim rather than transfer it.
-- Rehearse with ROLLBACK before running in production.
begin;
set local lock_timeout='5s';
lock table public.pawperks_account_referral_codes,public.pawperks_referral_code_aliases,
public.referral_profiles,public.referral_codes,public.profiles,public.gurus,
public.ambassadors,public.partners,public.guru_referral_campaigns,public.ambassador_leads,
public.account_merge_aliases,public.affiliates,public.guru_leads,public.pawperks_referral_conflicts
in share row exclusive mode;
create temporary table sg_owner_plan(id uuid primary key,old_owner uuid not null,target_owner uuid not null,old_code text,new_code text,action text not null) on commit drop;
insert into sg_owner_plan(id,old_owner,target_owner,action) values
('07ec5a25-4f83-4de1-89cd-4b9c978f46b2','d43faacf-5e80-43e8-a013-47566e2e3e9c','2a75cc8f-4301-4a2d-b4e1-1275e89b6eef','merged_guru'),
('36436790-bd28-4cac-85f9-1964b5aa4932','dcc59f00-d601-45ee-be32-12c18191d9f6','dcc59f00-d601-45ee-be32-12c18191d9f6','merged_campaign'),
('d3dac142-69af-4e0d-977d-2c67b9e933c6','dcc59f00-d601-45ee-be32-12c18191d9f6','dcc59f00-d601-45ee-be32-12c18191d9f6','archived_duplicate'),
('b3c2d3c7-8d94-41cc-b843-387de8046a67','43a56a98-1b97-4681-89e5-958dbb95019d','43a56a98-1b97-4681-89e5-958dbb95019d','separate_unverified');
update sg_owner_plan m set old_code=c.normalized_code from public.pawperks_account_referral_codes c where c.id=m.id and c.user_id=m.old_owner and c.owner_type='guru' and c.status='active' and length(c.code)<>8;
do $$
begin
 if (select count(*) from sg_owner_plan where old_code is not null)<>4 then raise exception 'Expected four unresolved identities'; end if;
 if not exists(select 1 from public.account_merge_aliases where duplicate_user_id='d43faacf-5e80-43e8-a013-47566e2e3e9c' and canonical_user_id='2a75cc8f-4301-4a2d-b4e1-1275e89b6eef' and status='active')
 or not exists(select 1 from public.account_merge_aliases where duplicate_user_id='b3fa312c-6c7d-41a2-be75-e55426e6cd3f' and canonical_user_id='dcc59f00-d601-45ee-be32-12c18191d9f6' and status='active') then raise exception 'Approved merge evidence changed'; end if;
 if not exists(select 1 from public.gurus g join sg_owner_plan m on m.action='merged_guru' and m.old_code=public.normalize_sitguru_referral_code(g.referral_code) where g.id='628687b6-58ac-4fbf-85a6-49742d023b3b' and g.user_id=m.target_owner)
 or not exists(select 1 from public.guru_referral_campaigns g join sg_owner_plan m on m.action='merged_campaign' and m.old_code=public.normalize_sitguru_referral_code(g.referral_code) where g.id='31bf9507-7c10-4ba8-9d91-f90618051d0b' and g.guru_user_id='b3fa312c-6c7d-41a2-be75-e55426e6cd3f' and g.is_active)
 or not exists(select 1 from public.gurus g join sg_owner_plan m on m.action='separate_unverified' and m.old_code=public.normalize_sitguru_referral_code(g.referral_code) where g.id='d4d9a35e-d39a-4e39-972a-9e81ba07abe0' and g.user_id='09df0bbd-6687-4ce9-b4b0-8120d90b1ef0' and g.status='needs_setup' and not g.is_active and not g.is_public and not g.is_public_visible and not g.is_bookable)
 then raise exception 'Legacy ownership evidence changed'; end if;
 if exists(select 1 from sg_owner_plan m where
 exists(select 1 from public.pawperks_referral_relationships r where r.canonical_code_id=m.id or public.normalize_sitguru_referral_code(r.referral_code)=m.old_code)
 or exists(select 1 from public.pawperks_referral_events r where r.canonical_code_id=m.id or public.normalize_sitguru_referral_code(r.submitted_code)=m.old_code)
 or exists(select 1 from public.referrals r where public.normalize_sitguru_referral_code(r.referral_code)=m.old_code)
 or exists(select 1 from public.petperks_referrals r where public.normalize_sitguru_referral_code(r.referral_code)=m.old_code)
 or exists(select 1 from public.guru_referrals r where public.normalize_sitguru_referral_code(r.referral_code)=m.old_code)
 or exists(select 1 from public.referral_codes r where public.normalize_sitguru_referral_code(r.code)=m.old_code or public.normalize_sitguru_referral_code(r.slug)=m.old_code)
 or exists(select 1 from public.referral_profiles r where public.normalize_sitguru_referral_code(r.referral_code)=m.old_code)
 or exists(select 1 from public.pawperks_referral_code_aliases a where a.canonical_code_id=m.id or a.normalized_alias_code=m.old_code))
 then raise exception 'Existing attribution or alias found; manual review required'; end if;
end $$;
create temporary table sg_before on commit drop as select
(select count(*) from public.pawperks_referral_relationships) relationships,
(select count(*) from public.pawperks_referral_events) events,
(select count(*) from public.referral_rewards) rewards,
(select count(*) from public.referral_conversions) conversions,
(select count(*) from public.referrals) referrals,
(select count(*) from public.guru_referrals) guru_referrals,
(select count(*) from public.petperks_referrals) petperks,
(select coalesce(sum(available_credit),0) from public.referral_profiles) available_credit,
(select coalesce(sum(earned_rewards),0) from public.referral_profiles) earned,
(select coalesce(sum(pending_rewards),0) from public.referral_profiles) pending,
(select coalesce(sum(paid_rewards),0) from public.referral_profiles) paid;
create function pg_temp.sg_short_code(p_name text,p_seed text) returns text language plpgsql as $$
declare prefix text; candidate text;
begin
 prefix:=case when coalesce(p_name,'') like '%@%' or lower(trim(coalesce(p_name,''))) in ('pet parent','customer','unknown','guru','user','member') then 'PAW'
 else coalesce(nullif(left(upper(regexp_replace(split_part(trim(coalesce(p_name,'')),' ',1),'[^A-Za-z]','','g')),4),''),'PAW') end;
 for candidate in select prefix||'-'||lpad(n::text,7-length(prefix),'0') from generate_series(0,999) n order by md5(p_seed||':'||n::text) loop
 if not exists(select 1 from public.pawperks_account_referral_codes c where c.normalized_code=candidate)
 and not exists(select 1 from public.pawperks_referral_code_aliases a where a.normalized_alias_code=candidate)
 and not exists(select 1 from public.referral_codes r where public.normalize_sitguru_referral_code(r.code)=candidate or public.normalize_sitguru_referral_code(r.slug)=candidate)
 and not exists(select 1 from public.referral_profiles r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.profiles r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.gurus r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.guru_referral_campaigns r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.ambassadors r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.partners r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.ambassador_leads r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.guru_leads r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 and not exists(select 1 from public.affiliates r where public.normalize_sitguru_referral_code(r.referral_code)=candidate)
 then return candidate; end if;
 end loop;
 raise exception 'Short referral namespace exhausted';
end $$;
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
          and c.status='active' and a.status='active' and a.source='eight_character_owner_reconciliation'
          and ((c.user_id=new.user_id and (c.guru_id is null or c.guru_id=new.id))
               or (c.guru_id=new.id and c.user_id is null))
      )
    then return new;
    end if;
    if new.id='d4d9a35e-d39a-4e39-972a-9e81ba07abe0'::uuid
      and new.user_id='09df0bbd-6687-4ce9-b4b0-8120d90b1ef0'::uuid
      and new.status='needs_setup' and not new.is_active and not new.is_public
      and not new.is_public_visible and not new.is_bookable
      and new.referral_code is null and old.referral_code is not null
      and (to_jsonb(new)-'referral_code'-'updated_at')=(to_jsonb(old)-'referral_code'-'updated_at')
    then return new;
    end if;
  end if;
  if new.user_id is not null then$guard$);
  if patched_definition=normalized_definition then raise exception 'Readiness function changed; review migration'; end if;
  execute patched_definition;
end $install_guard$;


do $$
declare m record; new_value text; target_name text; target_email text; n integer;
begin
 for m in select * from sg_owner_plan order by id loop
 select coalesce(nullif(trim(pr.first_name),''),nullif(trim(pr.full_name),'')),u.email into target_name,target_email
 from public.profiles pr join auth.users u on u.id=pr.id where pr.id=m.target_owner and not coalesce(pr.is_archived,false) and not coalesce(pr.is_test_account,false);
 if not found then raise exception 'Active owner profile is missing'; end if;
 new_value:=pg_temp.sg_short_code(target_name,m.id::text);
 update sg_owner_plan set new_code=new_value where id=m.id;
 insert into public.pawperks_referral_code_aliases(canonical_code_id,alias_code,normalized_alias_code,status,source)
 values(m.id,m.old_code,m.old_code,case when m.action='separate_unverified' then 'inactive' else 'active' end,'eight_character_owner_reconciliation');
 update public.pawperks_account_referral_codes c set code=new_value,normalized_code=new_value,user_id=m.target_owner,
 profile_id=case when m.action in ('merged_guru','separate_unverified') then m.target_owner else c.profile_id end,
 owner_email=case when m.action in ('merged_guru','separate_unverified') then target_email else c.owner_email end,
 guru_id=case when m.action='separate_unverified' then null else c.guru_id end,
 legacy_source_table=case when m.action='separate_unverified' then 'profiles' else c.legacy_source_table end,
 legacy_source_id=case when m.action='separate_unverified' then m.target_owner::text else c.legacy_source_id end
 where c.id=m.id and c.normalized_code=m.old_code;
 if m.action='merged_guru' then
 update public.gurus set referral_code=new_value where id='628687b6-58ac-4fbf-85a6-49742d023b3b' and user_id=m.target_owner and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Merged Guru claim changed'; end if;
 update public.profiles set referral_code=null where id=m.old_owner and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Duplicate profile claim changed'; end if;
 elsif m.action='merged_campaign' then
 update public.guru_referral_campaigns set guru_user_id=m.target_owner,referral_code=new_value,referral_url=replace(replace(referral_url,m.old_code,new_value),lower(m.old_code),new_value)
 where id='31bf9507-7c10-4ba8-9d91-f90618051d0b' and guru_user_id='b3fa312c-6c7d-41a2-be75-e55426e6cd3f' and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Merged campaign claim changed'; end if;
 elsif m.action='archived_duplicate' then
 update public.profiles set referral_code=null where id='b3fa312c-6c7d-41a2-be75-e55426e6cd3f' and is_archived and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Archived profile claim changed'; end if;
 elsif m.action='separate_unverified' then
 update public.profiles set referral_code=new_value where id=m.target_owner and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Independent profile claim changed'; end if;
 update public.gurus set referral_code=null where id='d4d9a35e-d39a-4e39-972a-9e81ba07abe0' and status='needs_setup' and not is_active and public.normalize_sitguru_referral_code(referral_code)=m.old_code;
 get diagnostics n=row_count; if n<>1 then raise exception 'Stale setup claim changed'; end if;
 -- The legacy sync trigger falls back to the slug when referral_code is null.
 -- Retire only that generated record, never an unrelated or previously shared code.
 update public.pawperks_account_referral_codes c set status='inactive'
 from public.gurus g
 where g.id='d4d9a35e-d39a-4e39-972a-9e81ba07abe0' and g.user_id='09df0bbd-6687-4ce9-b4b0-8120d90b1ef0'
 and g.status='needs_setup' and not g.is_active and not g.is_public and g.referral_code is null
 and c.legacy_source_table='gurus' and c.legacy_source_id=g.id::text and c.guru_id=g.id and c.user_id=g.user_id
 and c.normalized_code=public.normalize_sitguru_referral_code(g.slug)
 and not exists(select 1 from public.pawperks_referral_events e where e.canonical_code_id=c.id)
 and not exists(select 1 from public.pawperks_referral_relationships e where e.canonical_code_id=c.id)
 and not exists(select 1 from public.pawperks_referral_code_aliases a where a.canonical_code_id=c.id);
 insert into public.pawperks_referral_conflicts(referral_code,conflict_key,conflict_type,status,notes,metadata)
 values(m.old_code,'eight-character-owner-review:'||m.id::text,'duplicate','open','Disputed legacy claim disabled; existing profile owner retained. No new account merge or payout reassignment.',
 jsonb_build_object('canonical_code_id',m.id,'profile_owner',m.target_owner,'setup_stub_owner','09df0bbd-6687-4ce9-b4b0-8120d90b1ef0','new_code',new_value));
 end if;
 end loop;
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

create temporary table sg_provisioned(user_id uuid primary key,code text not null) on commit drop;
do $$
declare member_row record; candidate text;
begin
 for member_row in select pr.id,pr.first_name,pr.full_name from public.profiles pr join auth.users u on u.id=pr.id
 where pr.role in ('customer','pet_parent','pet_owner') and not coalesce(pr.is_archived,false) and not coalesce(pr.is_test_account,false) and pr.account_status='active'
 and not exists(select 1 from public.referral_profiles r where r.user_id=pr.id)
 and not exists(select 1 from public.account_merge_aliases a where a.duplicate_user_id=pr.id and a.status='active') order by pr.id loop
 candidate:=null;
 select c.code into candidate from public.pawperks_account_referral_codes c where c.user_id=member_row.id and c.status='active' and c.owner_type in ('customer','pet_parent') and length(c.code)=8
 and not exists(select 1 from public.referral_profiles r where public.normalize_sitguru_referral_code(r.referral_code)=c.normalized_code)
 and not exists(select 1 from public.profiles pr where public.normalize_sitguru_referral_code(pr.referral_code)=c.normalized_code and coalesce(pr.user_id,pr.id)<>member_row.id)
 order by c.is_default desc,c.id limit 1;
 if candidate is null then candidate:=pg_temp.sg_short_code(coalesce(nullif(trim(member_row.first_name),''),member_row.full_name),member_row.id::text); end if;
 insert into public.referral_profiles(user_id,role,referral_code,referral_link) values(member_row.id,'customer',candidate,'https://www.sitguru.com/signup?ref='||candidate||'&type=customer');
 insert into sg_provisioned values(member_row.id,candidate);
 if not exists(select 1 from public.pawperks_account_referral_codes c where c.normalized_code=candidate and c.user_id=member_row.id and c.status='active') then raise exception 'New code is not correctly registered'; end if;
 end loop;
end $$;
do $$
begin
 if exists(select 1 from sg_owner_plan m left join public.pawperks_account_referral_codes c on c.id=m.id left join public.pawperks_referral_code_aliases a on a.canonical_code_id=m.id and a.normalized_alias_code=m.old_code
 where c.code is distinct from m.new_code or c.user_id is distinct from m.target_owner or c.status is distinct from 'active' or length(c.code)<>8 or a.status is distinct from (case when m.action='separate_unverified' then 'inactive' else 'active' end)) then raise exception 'Reconciliation verification failed'; end if;
 if exists(select 1 from sg_owner_plan m where exists(select 1 from public.profiles pr where public.normalize_sitguru_referral_code(pr.referral_code)=m.old_code)
 or exists(select 1 from public.gurus g where public.normalize_sitguru_referral_code(g.referral_code)=m.old_code)
 or exists(select 1 from public.guru_referral_campaigns g where public.normalize_sitguru_referral_code(g.referral_code)=m.old_code)) then raise exception 'Unresolved legacy claim'; end if;
 if exists(select 1 from sg_before b where b.relationships<>(select count(*) from public.pawperks_referral_relationships) or b.events<>(select count(*) from public.pawperks_referral_events)
 or b.rewards<>(select count(*) from public.referral_rewards) or b.conversions<>(select count(*) from public.referral_conversions)
 or b.referrals<>(select count(*) from public.referrals) or b.guru_referrals<>(select count(*) from public.guru_referrals) or b.petperks<>(select count(*) from public.petperks_referrals)
 or b.available_credit<>(select coalesce(sum(available_credit),0) from public.referral_profiles) or b.earned<>(select coalesce(sum(earned_rewards),0) from public.referral_profiles)
 or b.pending<>(select coalesce(sum(pending_rewards),0) from public.referral_profiles) or b.paid<>(select coalesce(sum(paid_rewards),0) from public.referral_profiles)) then raise exception 'Referral history or balances changed'; end if;
 if exists(select 1 from public.pawperks_account_referral_codes c where c.status='active' and c.owner_type='guru' and length(c.code)<>8) then raise exception 'Remaining long active Guru code'; end if;
end $$;
drop function pg_temp.sg_short_code(text,text);
-- RESULT / COMMIT POINT
commit;
