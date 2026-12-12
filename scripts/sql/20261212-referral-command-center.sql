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
  case when p.role='guru' and c.owner_type='guru' then 0
       when p.role='ambassador' and c.owner_type='ambassador' then 0
       when p.role in ('customer','pet_parent','pet_owner') and c.owner_type in ('customer','pet_parent') then 0 else 1 end,
  (p.referral_code=c.code) desc nulls last,c.is_default desc,c.created_at,c.id) rn
 from public.pawperks_account_referral_codes c join sg_eligible_members p on p.id=c.user_id
 where c.status='active' and length(c.code)=8 and c.code ~ '^[A-Z]{1,4}-[0-9]{3,6}$'
 and c.owner_type in ('customer','pet_parent','guru','ambassador','multi_role','profile') and c.partner_id is null
)
update public.pawperks_account_referral_codes c set member_primary=(r.rn=1) from ranked r where c.id=r.id and c.member_primary is distinct from (r.rn=1);
create unique index if not exists sitguru_one_primary_member_code on public.pawperks_account_referral_codes(user_id)
 where member_primary and status='active' and user_id is not null;

-- Synchronize the common member profile (used by both web and mobile).
-- Program-specific codes remain valid internally so existing rewards do not change.
update public.profiles p set referral_code=c.code
from public.pawperks_account_referral_codes c join sg_eligible_members m on m.id=c.user_id
where p.id=m.id and c.member_primary and c.status='active' and p.referral_code is distinct from c.code;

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

-- Current member-facing mirrors share a primary; historical ledger rows remain.
CREATE OR REPLACE FUNCTION public.upsert_canonical_referral_code_from_json(p_row jsonb, p_source_table text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  v_code text := '';
  v_owner_type text := 'unknown';
  v_primary_role text := null;
  v_status text := 'active';

  v_user_id uuid := null;
  v_profile_id uuid := null;
  v_legacy_referral_code_id uuid := null;
  v_ambassador_id uuid := null;
  v_guru_id uuid := null;
  v_partner_id uuid := null;

  v_source_id text := '';
  v_owner_display_name text := '';
  v_owner_email text := '';

  v_program_context text := '';
  v_program_type text := '';
  v_campaign_type text := '';

  v_is_default boolean := false;
  v_id uuid;
begin
  v_code := public.normalize_sitguru_referral_code(
    coalesce(
      p_row->>'normalized_code',
      p_row->>'referral_code',
      p_row->>'ambassador_code',
      p_row->>'code',
      p_row->>'slug',
      ''
    )
  );

  if char_length(v_code) < 2 then
    return null;
  end if;

  v_source_id := coalesce(p_row->>'id', '');

  v_owner_type := lower(
    coalesce(
      p_row->>'owner_type',
      p_row->>'primary_role',
      p_row->>'role',
      p_row->>'account_type',
      p_row->>'program_type',
      p_row->>'campaign_type',
      ''
    )
  );

  if p_source_table = 'ambassadors' then
    v_owner_type := 'ambassador';
  elsif p_source_table in ('gurus', 'guru_referral_campaigns') then
    v_owner_type := 'guru';
  elsif p_source_table in ('customers', 'pet_parents') then
    v_owner_type := 'pet_parent';
  elsif p_source_table = 'profiles' and v_owner_type in ('customer', 'pet_owner') then
    v_owner_type := 'pet_parent';
  end if;

  if v_owner_type in ('sitter','walker','caretaker') then v_owner_type:='guru'; end if;
  if v_owner_type='both' then v_owner_type:='multi_role'; end if;
  if v_owner_type = '' then
    v_owner_type := 'unknown';
  end if;

  v_primary_role := nullif(
    lower(
      coalesce(
        p_row->>'primary_role',
        p_row->>'role',
        p_row->>'account_type',
        v_owner_type
      )
    ),
    ''
  );

  v_status := lower(coalesce(p_row->>'status', 'active'));

  if v_status in ('archived', 'inactive', 'disabled', 'deleted', 'expired') then
    v_status := v_status;
  else
    v_status := 'active';
  end if;

  if p_source_table = 'profiles' then
    v_user_id := public.try_auth_user_id(
      coalesce(p_row->>'user_id', p_row->>'id', '')
    );
    v_profile_id := public.try_uuid(p_row->>'id');
  else
    v_user_id := public.try_auth_user_id(
      coalesce(
        p_row->>'owner_user_id',
        p_row->>'issued_to_user_id',
        p_row->>'guru_user_id',
        p_row->>'user_id',
        ''
      )
    );
    v_profile_id := public.try_uuid(
      coalesce(
        p_row->>'owner_profile_id',
        p_row->>'profile_id',
        ''
      )
    );
  end if;

  if p_source_table = 'referral_codes' then
    v_legacy_referral_code_id := public.try_uuid(p_row->>'id');
  else
    v_legacy_referral_code_id := public.try_uuid(
      p_row->>'legacy_referral_code_id'
    );
  end if;

  if p_source_table = 'ambassadors' then
    v_ambassador_id := public.try_uuid(p_row->>'id');
  else
    v_ambassador_id := public.try_uuid(p_row->>'ambassador_id');
  end if;

  if p_source_table = 'gurus' then
    v_guru_id := public.try_uuid(p_row->>'id');
  else
    v_guru_id := public.try_uuid(p_row->>'guru_id');
  end if;

  v_partner_id := public.try_uuid(p_row->>'partner_id');

  v_owner_display_name := coalesce(
    p_row->>'owner_display_name',
    p_row->>'display_name',
    p_row->>'full_name',
    p_row->>'name',
    p_row->>'business_name',
    ''
  );

  v_owner_email := lower(
    coalesce(
      p_row->>'owner_email',
      p_row->>'contact_email',
      p_row->>'login_email',
      p_row->>'email',
      ''
    )
  );

  v_program_context := coalesce(
    p_row->>'program_context',
    p_row->>'program',
    ''
  );

  v_program_type := coalesce(
    p_row->>'program_type',
    p_row->>'referral_type',
    ''
  );

  v_campaign_type := coalesce(
    p_row->>'campaign_type',
    p_row->>'campaign',
    ''
  );

  v_is_default := coalesce(
    public.try_boolean(p_row->>'is_default'),
    false
  );

  insert into public.pawperks_account_referral_codes (
    code,
    normalized_code,

    user_id,
    profile_id,

    owner_type,
    primary_role,

    owner_display_name,
    owner_email,

    program_context,
    program_type,
    campaign_type,

    legacy_referral_code_id,
    ambassador_id,
    guru_id,
    partner_id,

    legacy_source_table,
    legacy_source_id,

    status,
    is_default
  )
  values (
    v_code,
    v_code,

    v_user_id,
    v_profile_id,

    v_owner_type,
    v_primary_role,

    nullif(v_owner_display_name, ''),
    nullif(v_owner_email, ''),

    nullif(v_program_context, ''),
    nullif(v_program_type, ''),
    nullif(v_campaign_type, ''),

    v_legacy_referral_code_id,
    v_ambassador_id,
    v_guru_id,
    v_partner_id,

    p_source_table,
    nullif(v_source_id, ''),

    v_status,
    v_is_default
  )
  on conflict (normalized_code)
  do update
  set
    user_id = coalesce(
      public.pawperks_account_referral_codes.user_id,
      excluded.user_id
    ),
    profile_id = coalesce(
      public.pawperks_account_referral_codes.profile_id,
      excluded.profile_id
    ),
    owner_type = case
      when public.pawperks_account_referral_codes.owner_type in ('', 'unknown')
        then excluded.owner_type
      else public.pawperks_account_referral_codes.owner_type
    end,
    primary_role = coalesce(
      public.pawperks_account_referral_codes.primary_role,
      excluded.primary_role
    ),
    owner_display_name = coalesce(
      public.pawperks_account_referral_codes.owner_display_name,
      excluded.owner_display_name
    ),
    owner_email = coalesce(
      public.pawperks_account_referral_codes.owner_email,
      excluded.owner_email
    ),
    program_context = coalesce(
      public.pawperks_account_referral_codes.program_context,
      excluded.program_context
    ),
    program_type = coalesce(
      public.pawperks_account_referral_codes.program_type,
      excluded.program_type
    ),
    campaign_type = coalesce(
      public.pawperks_account_referral_codes.campaign_type,
      excluded.campaign_type
    ),
    legacy_referral_code_id = coalesce(
      public.pawperks_account_referral_codes.legacy_referral_code_id,
      excluded.legacy_referral_code_id
    ),
    ambassador_id = coalesce(
      public.pawperks_account_referral_codes.ambassador_id,
      excluded.ambassador_id
    ),
    guru_id = coalesce(
      public.pawperks_account_referral_codes.guru_id,
      excluded.guru_id
    ),
    partner_id = coalesce(
      public.pawperks_account_referral_codes.partner_id,
      excluded.partner_id
    ),
    status = case
      when public.pawperks_account_referral_codes.member_primary and p_source_table in ('gurus','ambassadors','referral_profiles')
        then public.pawperks_account_referral_codes.status
      when excluded.status in ('archived', 'inactive', 'disabled', 'deleted', 'expired')
        then excluded.status
      else public.pawperks_account_referral_codes.status
    end,
    updated_at = now()
  where (public.pawperks_account_referral_codes.user_id is null or excluded.user_id is null or public.pawperks_account_referral_codes.user_id=excluded.user_id)
    and (public.pawperks_account_referral_codes.guru_id is null or excluded.guru_id is null or public.pawperks_account_referral_codes.guru_id=excluded.guru_id)
    and (public.pawperks_account_referral_codes.ambassador_id is null or excluded.ambassador_id is null or public.pawperks_account_referral_codes.ambassador_id=excluded.ambassador_id)
    and (public.pawperks_account_referral_codes.partner_id is null or excluded.partner_id is null or public.pawperks_account_referral_codes.partner_id=excluded.partner_id)
    and (public.pawperks_account_referral_codes.legacy_source_table is null or public.pawperks_account_referral_codes.legacy_source_table not in ('creator_network_profiles','affiliates')
         or (public.pawperks_account_referral_codes.legacy_source_table=excluded.legacy_source_table and public.pawperks_account_referral_codes.legacy_source_id=excluded.legacy_source_id)
         or (public.pawperks_account_referral_codes.user_id is not null and public.pawperks_account_referral_codes.user_id=excluded.user_id))
  returning id into v_id;

  if v_id is null then raise exception 'Referral code already belongs to another account' using errcode='23505'; end if;
  return v_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.sitguru_validate_member_code_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare row_data jsonb:=to_jsonb(new); old_data jsonb; field_name text; code_value text; previous_code text; code_name text; old_state text; new_state text; member_uid uuid; stable_code text;
begin
  field_name:=case when tg_table_name='referral_codes' then 'code' else 'referral_code' end;
  code_value:=nullif(trim(row_data->>field_name),'');
  new_state:=lower(coalesce(row_data->>'status',case when row_data->>'active'='false' then 'inactive' else 'active' end));
  if tg_op='UPDATE' then
    old_data:=to_jsonb(old);
    previous_code:=nullif(trim(old_data->>field_name),'');
    old_state:=lower(coalesce(old_data->>'status',case when old_data->>'active'='false' then 'inactive' else 'active' end));
    if code_value is not distinct from previous_code and new_state=old_state then return new; end if;
  end if;
  -- Existing members retain their primary when they add a role.
  if tg_table_name in ('profiles','gurus','ambassadors','referral_profiles')
     and new_state not in ('archived','inactive','disabled','deleted','expired','suspended')
     and coalesce(row_data->>'is_archived','false')<>'true'
     and coalesce(row_data->>'is_test_account','false')<>'true'
     and has_table_privilege(current_user,'public.pawperks_account_referral_codes','SELECT') then
    member_uid:=public.try_uuid(case when tg_table_name='profiles' then coalesce(row_data->>'user_id',row_data->>'id') else row_data->>'user_id' end);
    if member_uid is not null then
      select c.code into stable_code from public.pawperks_account_referral_codes c
      where c.user_id=member_uid and c.member_primary and c.status='active';
      if stable_code is not null then
        code_value:=stable_code;
        new:=jsonb_populate_record(new,jsonb_build_object(field_name,stable_code));
        if tg_table_name='referral_profiles' then
          new:=jsonb_populate_record(new,jsonb_build_object('referral_link','https://www.sitguru.com/signup?ref='||stable_code||'&type=customer&source=pawperks'));
        elsif tg_table_name='ambassadors' then
          new:=jsonb_populate_record(new,jsonb_build_object('referral_link','https://www.sitguru.com/r/'||stable_code,'customer_referral_url','https://www.sitguru.com/r/'||stable_code||'/pet-parent','pet_parent_referral_url','https://www.sitguru.com/r/'||stable_code||'/pet-parent','guru_referral_url','https://www.sitguru.com/r/'||stable_code||'/guru','partner_referral_url','https://www.sitguru.com/partners?ref='||stable_code||'&source=ambassador'));
        end if;
      end if;
    end if;
  end if;
  if code_value is null and (tg_op='INSERT' or (old_state in ('pending','inactive','new') and new_state='active' and previous_code is null))
    and tg_table_name in ('ambassadors','partners','affiliates','creator_network_profiles')
    and new_state not in ('archived','inactive','disabled','deleted','expired')
    and coalesce(row_data->>'is_archived','false')<>'true'
    and coalesce(row_data->>'is_test_account','false')<>'true' then
    code_name:=coalesce(nullif(trim(row_data->>'business_name'),''),nullif(trim(row_data->>'organization'),''),nullif(trim(row_data->>'full_name'),''),nullif(trim(row_data->>'display_name'),''),nullif(trim(row_data->>'public_name'),''));
    code_value:=public.generate_referral_code(code_name);
    new:=jsonb_populate_record(new,jsonb_build_object(field_name,code_value));
    if tg_table_name='ambassadors' or tg_table_name='affiliates' then
      new:=jsonb_populate_record(new,jsonb_build_object('customer_referral_url','https://www.sitguru.com/signup?ref='||code_value||'&type=customer','guru_referral_url','https://www.sitguru.com/signup?ref='||code_value||'&type=guru','partner_referral_url','https://www.sitguru.com/signup?ref='||code_value||'&type=partner'));
      if tg_table_name='ambassadors' then
        new:=jsonb_populate_record(new,jsonb_build_object('referral_link','https://www.sitguru.com/signup?ref='||code_value,'pet_parent_referral_url','https://www.sitguru.com/signup?ref='||code_value||'&type=customer'));
      end if;
    end if;
  end if;
  if code_value is null then return new; end if;
  if tg_table_name='referral_codes' and (
    (row_data->>'source'='guru_profile_qr' and row_data->>'owner_type'='guru' and code_value ~ '^SGQR-[A-F0-9]{32}$')
    or (row_data->>'source'='affiliate_publisher' and new_state='inactive' and code_value ~ '^SGPUB-[A-F0-9]{24}$')
    ) then return new; end if;
  if new_state in ('inactive','archived','disabled','deleted','expired') and tg_op='UPDATE' and code_value=previous_code then return new; end if;
  if length(code_value)<>8 or upper(code_value) !~ '^[A-Z]{1,4}-[0-9]{3,6}$' then raise exception 'Personal referral codes must contain exactly eight characters' using errcode='23514'; end if;
  new:=jsonb_populate_record(new,jsonb_build_object(field_name,upper(code_value)));
  if tg_table_name='referral_codes' then new:=jsonb_populate_record(new,jsonb_build_object('normalized_code',upper(code_value))); end if;
  return new;
end $function$
;
create temporary table sg_guru_mirrors_before on commit drop as
select g.id,to_jsonb(g)-'referral_code'-'updated_at' snapshot
from public.gurus g join sg_eligible_members m on m.id=g.user_id
join public.pawperks_account_referral_codes c on c.user_id=g.user_id and c.member_primary and c.status='active'
where not coalesce(g.is_archived,false) and not coalesce(g.is_test_account,false) and coalesce(g.status,'active') not in ('archived','inactive','disabled','deleted','expired','suspended')
and g.referral_code is distinct from c.code;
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
        where c.code=new.referral_code and c.user_id=new.user_id and c.status='active' and c.member_primary
          and (c.guru_id is null or c.guru_id=new.id)
          and exists(select 1 from pg_temp.sg_eligible_members m where m.id=new.user_id)
      )
    then return new;
    end if;
  end if;
  if new.user_id is not null then$guard$);
  if patched_definition=normalized_definition then raise exception 'Readiness function changed; review migration'; end if;
  execute patched_definition;
end $install_guard$;


update public.gurus g set referral_code=c.code
from public.pawperks_account_referral_codes c,sg_guru_mirrors_before b
where g.id=b.id and c.user_id=g.user_id and c.member_primary and c.status='active';
-- Restore the exact original function; no permanent bypass is introduced.
do $restore_guard$
declare original_definition text;
begin
  select definition into strict original_definition from sg_original_readiness_guard;
  execute original_definition;
  if pg_get_functiondef('public.enforce_new_guru_service_area_required()'::regprocedure) is distinct from original_definition
  then raise exception 'Original readiness policy was not restored'; end if;
end $restore_guard$;

do $guru_mirrors$
begin
 if exists(select 1 from sg_guru_mirrors_before b join public.gurus g on g.id=b.id where b.snapshot is distinct from to_jsonb(g)-'referral_code'-'updated_at') then raise exception 'Guru identity mirror changed unrelated fields'; end if;
end $guru_mirrors$;
update public.referral_profiles r set referral_code=c.code,
 referral_link='https://www.sitguru.com/signup?ref='||c.code||'&type=customer&source=pawperks'
from public.pawperks_account_referral_codes c,sg_eligible_members m
where r.user_id=m.id and c.user_id=m.id and c.member_primary and c.status='active' and r.referral_code is distinct from c.code;
update public.ambassadors a set referral_code=c.code,
 referral_link='https://www.sitguru.com/r/'||c.code,
 customer_referral_url='https://www.sitguru.com/r/'||c.code||'/pet-parent',
 pet_parent_referral_url='https://www.sitguru.com/r/'||c.code||'/pet-parent',
 guru_referral_url='https://www.sitguru.com/r/'||c.code||'/guru',
 partner_referral_url='https://www.sitguru.com/partners?ref='||c.code||'&source=ambassador'
from public.pawperks_account_referral_codes c,sg_eligible_members m
where a.user_id=m.id and c.user_id=m.id and c.member_primary and c.status='active'
and not coalesce(a.is_archived,false) and not coalesce(a.is_test_account,false) and coalesce(a.status,'active') not in ('archived','inactive','disabled','deleted','expired','suspended')
and a.referral_code is distinct from c.code;
-- Provisioning uses the stable primary code instead of allocating by role.
CREATE OR REPLACE FUNCTION public.provision_sitguru_account(p_user_id uuid, p_intent text, p_full_name text DEFAULT NULL::text, p_email text DEFAULT NULL::text, p_phone text DEFAULT NULL::text, p_zip_code text DEFAULT NULL::text, p_service_area text DEFAULT NULL::text, p_ambassador_referral_code text DEFAULT NULL::text, p_source text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_now timestamptz := now();
  v_intent text;
  v_profile_role text;
  v_roles text[];
  v_role text;
  v_expected_role_count integer;
  v_saved_role_count integer := 0;

  v_auth_email text;
  v_auth_phone text;
  v_auth_metadata jsonb := '{}'::jsonb;
  v_email_confirmed_at timestamptz;

  v_full_name text;
  v_first_name text;
  v_last_name text;
  v_email text;
  v_phone text;
  v_zip_code text;
  v_service_area text;
  v_source text;
  v_program text;

  v_referral_code text := null;
  v_customer_code text;
  v_referral_name text;
  v_referral_base text;
  v_referral_suffix text;
  v_candidate_code text;
  v_candidate_number integer := 0;
  v_code_owner_column text;
  v_code_lookup_column text;
  v_code_exists boolean := false;
  v_code_table regclass;

  v_slug_base text;
  v_workspace_slug text;
  v_site_url text := 'https://www.sitguru.com';

  v_profile_exists boolean := false;
  v_role_rows_ready boolean := false;
  v_guru_ready boolean := true;
  v_ambassador_ready boolean := true;
  v_workspace_ready boolean := false;
  v_requires_email_verification boolean := false;

  v_public_users_table regclass;
  v_public_users_conflict text[];
  v_profiles_conflict text[];
begin
  if p_user_id is null then
    raise exception 'A SitGuru Auth user ID is required.' using errcode = '22023';
  end if;

  v_intent := lower(
    regexp_replace(
      coalesce(trim(p_intent), ''),
      '[[:space:]-]+',
      '_',
      'g'
    )
  );

  if v_intent in ('customer', 'petparent', 'pet_owner', 'petowner', 'parent') then
    v_intent := 'pet_parent';
  elsif v_intent in ('future_guru', 'pet_guru', 'provider', 'sitter', 'walker') then
    v_intent := 'guru';
  elsif v_intent in ('partner', 'community_ambassador', 'student_ambassador') then
    v_intent := 'ambassador';
  end if;

  if v_intent not in ('pet_parent', 'guru', 'ambassador', 'both') then
    raise exception 'Unsupported SitGuru account intent: %',
      coalesce(p_intent, '')
      using errcode = '22023';
  end if;

  select
    lower(coalesce(users.email, '')),
    coalesce(users.phone, ''),
    coalesce(users.raw_user_meta_data, '{}'::jsonb),
    users.email_confirmed_at
  into
    v_auth_email,
    v_auth_phone,
    v_auth_metadata,
    v_email_confirmed_at
  from auth.users users
  where users.id = p_user_id;

  if not found then
    raise exception 'The SitGuru Auth account could not be found.'
      using errcode = 'P0002';
  end if;

  v_email := lower(
    coalesce(
      nullif(trim(p_email), ''),
      nullif(v_auth_email, ''),
      ''
    )
  );

  v_phone := coalesce(
    nullif(trim(p_phone), ''),
    nullif(v_auth_phone, ''),
    ''
  );

  v_full_name := coalesce(
    nullif(
      regexp_replace(
        trim(coalesce(p_full_name, '')),
        '[[:space:]]+',
        ' ',
        'g'
      ),
      ''
    ),
    nullif(
      regexp_replace(
        trim(coalesce(v_auth_metadata ->> 'full_name', '')),
        '[[:space:]]+',
        ' ',
        'g'
      ),
      ''
    ),
    nullif(
      regexp_replace(
        trim(
          concat_ws(
            ' ',
            nullif(v_auth_metadata ->> 'first_name', ''),
            nullif(v_auth_metadata ->> 'last_name', '')
          )
        ),
        '[[:space:]]+',
        ' ',
        'g'
      ),
      ''
    ),
    nullif(split_part(v_email, '@', 1), ''),
    'SitGuru Member'
  );

  -- Never use an email address or its local part as a referral name fallback.
  v_referral_name := coalesce(nullif(trim(p_full_name), ''),nullif(trim(v_auth_metadata->>'full_name'),''),nullif(trim(v_auth_metadata->>'first_name'),''),'');
  v_first_name := nullif(split_part(v_full_name, ' ', 1), '');
  v_last_name := nullif(
    trim(
      regexp_replace(
        v_full_name,
        '^[^[:space:]]+[[:space:]]*',
        ''
      )
    ),
    ''
  );

  v_zip_code := coalesce(
    nullif(trim(p_zip_code), ''),
    nullif(trim(v_auth_metadata ->> 'zip_code'), ''),
    nullif(trim(v_auth_metadata ->> 'postal_code'), ''),
    ''
  );

  v_service_area := coalesce(
    nullif(trim(p_service_area), ''),
    nullif(trim(v_auth_metadata ->> 'service_area'), ''),
    nullif(trim(v_auth_metadata ->> 'community_area'), ''),
    nullif(v_zip_code, ''),
    ''
  );

  v_source := coalesce(
    nullif(trim(p_source), ''),
    'sitguru_signup_api'
  );

  v_program := coalesce(
    nullif(trim(v_auth_metadata ->> 'ambassador_program'), ''),
    nullif(trim(v_auth_metadata ->> 'program'), ''),
    nullif(trim(v_auth_metadata ->> 'candidate_path'), ''),
    ''
  );

  case v_intent
    when 'pet_parent' then
      v_profile_role := 'customer';
      v_roles := array['customer']::text[];
    when 'guru' then
      v_profile_role := 'guru';
      v_roles := array['guru']::text[];
    when 'ambassador' then
      v_profile_role := 'ambassador';
      v_roles := array['ambassador']::text[];
    when 'both' then
      v_profile_role := 'both';
      v_roles := array['customer', 'guru']::text[];
  end case;

  v_expected_role_count := cardinality(v_roles);

  v_slug_base := lower(
    regexp_replace(v_full_name, '[^A-Za-z0-9]+', '-', 'g')
  );
  v_slug_base := trim(both '-' from v_slug_base);
  v_workspace_slug :=
    coalesce(nullif(v_slug_base, ''), 'sitguru')
    || '-'
    || lower(left(replace(p_user_id::text, '-', ''), 8));

  -- -------------------------------------------------------------------------
  -- CORE ACCOUNT PROVISIONING
  -- These writes happen before referral-code creation. A referral/FK mismatch
  -- must never prevent a real member from receiving a SitGuru workspace.
  -- -------------------------------------------------------------------------

  v_public_users_table := to_regclass('public.users');

  if v_public_users_table is not null then
    begin
      if public.sitguru_table_has_column(v_public_users_table, 'id') then
        v_public_users_conflict := array['id'];
      elsif public.sitguru_table_has_column(v_public_users_table, 'user_id') then
        v_public_users_conflict := array['user_id'];
      else
        v_public_users_conflict := null;
      end if;

      if v_public_users_conflict is not null then
        perform public.sitguru_upsert_known_columns(
          v_public_users_table,
          jsonb_strip_nulls(
            jsonb_build_object(
              'id', p_user_id,
              'user_id', p_user_id,
              'auth_user_id', p_user_id,
              'full_name', v_full_name,
              'display_name', v_full_name,
              'name', v_full_name,
              'first_name', v_first_name,
              'last_name', v_last_name,
              'email', nullif(v_email, ''),
              'phone', nullif(v_phone, ''),
              'role', v_profile_role,
              'account_type', v_profile_role,
              'status', 'active',
              'source', v_source,
              'created_at', v_now,
              'updated_at', v_now
            )
          ),
          v_public_users_conflict,
          array[
            'full_name',
            'display_name',
            'name',
            'first_name',
            'last_name',
            'email',
            'phone',
            'role',
            'account_type',
            'status',
            'source',
            'updated_at'
          ]
        );
      end if;
    exception
      when others then
        -- Log the compatibility failure but continue. The core profiles/gurus
        -- tables may not depend on public.users in every environment.
        raise warning 'SitGuru public.users compatibility repair failed for %: %',
          p_user_id,
          sqlerrm;
    end;
  end if;

  if public.sitguru_table_has_column('public.profiles'::regclass, 'id') then
    v_profiles_conflict := array['id'];
  else
    v_profiles_conflict := array['user_id'];
  end if;

  perform public.sitguru_upsert_known_columns(
    'public.profiles'::regclass,
    jsonb_strip_nulls(
      jsonb_build_object(
        'id', p_user_id,
        'user_id', p_user_id,
        'auth_user_id', p_user_id,
        'full_name', v_full_name,
        'display_name', v_full_name,
        'name', v_full_name,
        'first_name', v_first_name,
        'last_name', v_last_name,
        'email', nullif(v_email, ''),
        'phone', nullif(v_phone, ''),
        'role', v_profile_role,
        'account_type', v_profile_role,
        'source', v_source,
        'zip_code', nullif(v_zip_code, ''),
        'postal_code', nullif(v_zip_code, ''),
        'service_area', nullif(v_service_area, ''),
        'ambassador_referral_code',
          nullif(upper(trim(p_ambassador_referral_code)), ''),
        'account_status', 'active',
        'status', 'active',
        'is_archived', false,
        'is_test_account', false,
        'created_at', v_now,
        'updated_at', v_now
      )
    ),
    v_profiles_conflict,
    array[
      'user_id',
      'auth_user_id',
      'full_name',
      'display_name',
      'name',
      'first_name',
      'last_name',
      'email',
      'phone',
      'role',
      'account_type',
      'source',
      'zip_code',
      'postal_code',
      'service_area',
      'ambassador_referral_code',
      'account_status',
      'status',
      'is_archived',
      'is_test_account',
      'updated_at'
    ]
  );

  foreach v_role in array v_roles
  loop
    perform public.sitguru_upsert_known_columns(
      'public.user_roles'::regclass,
      jsonb_build_object(
        'user_id', p_user_id,
        'role', v_role,
        'created_at', v_now,
        'updated_at', v_now
      ),
      array['user_id', 'role'],
      array['updated_at']
    );
  end loop;

  if v_intent in ('guru', 'both') then
    perform public.sitguru_upsert_known_columns(
      'public.gurus'::regclass,
      jsonb_strip_nulls(
        jsonb_build_object(
          'user_id', p_user_id,
          'profile_id', p_user_id,
          'display_name', v_full_name,
          'full_name', v_full_name,
          'name', v_full_name,
          'email', nullif(v_email, ''),
          'phone', nullif(v_phone, ''),
          'slug', v_workspace_slug,
          'zip_code', nullif(v_zip_code, ''),
          'postal_code', nullif(v_zip_code, ''),
          'service_area', nullif(v_service_area, ''),
          'source', v_source,
          'ambassador_referral_code',
            nullif(upper(trim(p_ambassador_referral_code)), ''),
          'status', 'pending_setup',
          'is_public', false,
          'booking_status', 'not_listed',
          'application_status', 'pending',
          'admin_status', 'pending_setup',
          'profile_quality_status', 'needs_setup',
          'is_public_visible', false,
          'is_bookable', false,
          'is_archived', false,
          'is_test_account', false,
          'missing_requirements', jsonb_build_array(
            'services offered',
            'rates/pricing',
            'availability',
            'bio/about',
            'profile photo',
            'admin approved'
          ),
          'onboarding_completed', false,
          'profile_completed', false,
          'created_at', v_now,
          'updated_at', v_now
        )
      ),
      array['user_id'],
      array[
        'profile_id',
        'display_name',
        'full_name',
        'name',
        'email',
        'phone',
        'slug',
        'zip_code',
        'postal_code',
        'service_area',
        'source',
        'ambassador_referral_code',
        'is_archived',
        'is_test_account',
        'updated_at'
      ]
    );
  end if;

  if v_intent = 'ambassador' then
    perform public.sitguru_upsert_known_columns(
      'public.ambassadors'::regclass,
      jsonb_strip_nulls(
        jsonb_build_object(
          'user_id', p_user_id,
          'profile_id', p_user_id,
          'full_name', v_full_name,
          'display_name', v_full_name,
          'name', v_full_name,
          'email', nullif(v_email, ''),
          'contact_email', nullif(v_email, ''),
          'login_email', nullif(v_email, ''),
          'phone', nullif(v_phone, ''),
          'status', 'new',
          'referral_status', 'active',
          'admin_status', 'application_received',
          'profile_quality_status', 'needs_setup',
          'is_public_visible', false,
          'is_bookable', false,
          'is_archived', false,
          'is_test_account', false,
          'missing_requirements', jsonb_build_array(
            'admin approved',
            'training completion'
          ),
          'onboarding_status', 'started',
          'training_status', 'not_started',
          'dashboard_enabled', true,
          'login_enabled', true,
          'dashboard_slug', v_workspace_slug,
          'base_zip_code', nullif(v_zip_code, ''),
          'zip_code', nullif(v_zip_code, ''),
          'service_area', nullif(v_service_area, ''),
          'source', v_source,
          'program', nullif(v_program, ''),
          'internal_role', 'ambassador',
          'created_at', v_now,
          'updated_at', v_now
        )
      ),
      array['user_id'],
      array[
        'profile_id',
        'full_name',
        'display_name',
        'name',
        'email',
        'contact_email',
        'login_email',
        'phone',
        'dashboard_slug',
        'base_zip_code',
        'zip_code',
        'service_area',
        'source',
        'program',
        'internal_role',
        'dashboard_enabled',
        'login_enabled',
        'is_archived',
        'is_test_account',
        'updated_at'
      ]
    );

    update public.ambassadors
    set
      dashboard_enabled = true,
      login_enabled = true,
      referral_status = case
        when referral_status is null
          or trim(referral_status) in ('', 'pending')
          then 'active'
        else referral_status
      end,
      updated_at = v_now
    where user_id = p_user_id
      and lower(coalesce(status, '')) not in (
        'archived',
        'inactive',
        'suspended'
      );
  end if;

  -- Verify the core workspace before any referral code is attempted.
  select exists (
    select 1
    from public.profiles profiles
    where profiles.id = p_user_id
       or profiles.user_id = p_user_id
  )
  into v_profile_exists;

  select count(distinct roles.role)
  into v_saved_role_count
  from public.user_roles roles
  where roles.user_id = p_user_id
    and roles.role = any(v_roles);

  v_role_rows_ready := v_saved_role_count = v_expected_role_count;

  if v_intent in ('guru', 'both') then
    select exists (
      select 1
      from public.gurus gurus
      where gurus.user_id = p_user_id
    )
    into v_guru_ready;
  end if;

  if v_intent = 'ambassador' then
    select exists (
      select 1
      from public.ambassadors ambassadors
      where ambassadors.user_id = p_user_id
        and ambassadors.dashboard_enabled is true
        and ambassadors.login_enabled is true
        and lower(coalesce(ambassadors.status, '')) <> 'archived'
    )
    into v_ambassador_ready;
  end if;

  v_workspace_ready :=
    v_profile_exists
    and v_role_rows_ready
    and v_guru_ready
    and v_ambassador_ready;

  if not v_workspace_ready then
    return jsonb_build_object(
      'ok', false,
      'user_id', p_user_id,
      'intent', v_intent,
      'profile_role', v_profile_role,
      'roles', to_jsonb(v_roles),
      'referral_code', null,
      'workspace_ready', false,
      'requires_email_verification',
        v_auth_email <> '' and v_email_confirmed_at is null,
      'diagnostics', jsonb_build_object(
        'profile_exists', v_profile_exists,
        'role_rows_ready', v_role_rows_ready,
        'guru_ready', v_guru_ready,
        'ambassador_ready', v_ambassador_ready,
        'saved_role_count', v_saved_role_count,
        'expected_role_count', v_expected_role_count
      )
    );
  end if;

  -- -------------------------------------------------------------------------
  -- REQUIRED REGISTERED REFERRAL CODE
  -- Legacy compatibility writes are isolated, then the final invariant
  -- requires successful registration before provisioning reports success.
  -- -------------------------------------------------------------------------
  begin
    v_code_table := to_regclass('public.pawperks_account_referral_codes');

    if v_code_table is not null then
      if public.sitguru_table_has_column(v_code_table, 'user_id') then
        v_code_owner_column := 'user_id';
      elsif public.sitguru_table_has_column(v_code_table, 'account_id') then
        v_code_owner_column := 'account_id';
      else
        v_code_owner_column := null;
      end if;

      if public.sitguru_table_has_column(v_code_table, 'normalized_code') then
        v_code_lookup_column := 'normalized_code';
      elsif public.sitguru_table_has_column(v_code_table, 'code_normalized') then
        v_code_lookup_column := 'code_normalized';
      elsif public.sitguru_table_has_column(v_code_table, 'code') then
        v_code_lookup_column := 'code';
      else
        v_code_lookup_column := null;
      end if;

      if v_code_owner_column is not null then
        execute format(
          'select code from %s where %I = $1 and status = ''active'' and char_length(code) = 8 and member_primary and owner_type in (''customer'',''pet_parent'',''guru'',''ambassador'',''multi_role'',''profile'') order by id limit 1',
          v_code_table,
          v_code_owner_column
        )
        into v_referral_code
        using p_user_id;
      end if;

      if v_referral_code is null and v_code_lookup_column is not null then
        v_candidate_code := public.sitguru_allocate_member_code(v_referral_name);

        -- Never upsert ownership by a newly allocated code. If a concurrent
        -- writer acquired the candidate, retry the whole provisioning request.
        insert into public.pawperks_account_referral_codes(
          code,normalized_code,user_id,profile_id,owner_type,primary_role,
          owner_display_name,owner_email,program_context,program_type,campaign_type,status,is_default
        ) values (
          v_candidate_code,v_candidate_code,p_user_id,p_user_id,
          case v_intent when 'pet_parent' then 'pet_parent' when 'guru' then 'guru' when 'ambassador' then 'ambassador' else 'multi_role' end,
          v_profile_role,v_full_name,nullif(v_email,''),'pawperks','account_referral','member_referral','active',true
        );

        v_referral_code := v_candidate_code;
      end if;
    end if;
  exception
    when others then
      v_referral_code := null;
      raise warning 'SitGuru referral code creation was skipped for %: %',
        p_user_id,
        sqlerrm;
  end;

  if v_referral_code is not null then
    begin
      perform public.sitguru_upsert_known_columns(
        'public.profiles'::regclass,
        jsonb_build_object(
          'id', p_user_id,
          'user_id', p_user_id,
          'referral_code', v_referral_code,
          'updated_at', v_now
        ),
        v_profiles_conflict,
        array['referral_code', 'updated_at']
      );

      if v_intent in ('pet_parent','both') and not exists(select 1 from public.referral_profiles where user_id=p_user_id) then
        v_customer_code:=v_referral_code;
        insert into public.referral_profiles(user_id,role,referral_code,referral_link)
        values(p_user_id,'customer',v_customer_code,v_site_url||'/signup?ref='||v_customer_code||'&type=customer')
        on conflict(user_id) do nothing;
      end if;

      if v_intent = 'ambassador' then
        perform public.sitguru_upsert_known_columns(
          'public.ambassadors'::regclass,
          jsonb_build_object(
            'user_id', p_user_id,
            'referral_code', v_referral_code,
            'referral_link', v_site_url || '/r/' || v_referral_code,
            'pet_parent_referral_url',
              v_site_url || '/r/' || v_referral_code || '?role=pet_parent',
            'guru_referral_url',
              v_site_url || '/r/' || v_referral_code || '?role=guru',
            'updated_at', v_now
          ),
          array['user_id'],
          array[
            'referral_code',
            'referral_link',
            'pet_parent_referral_url',
            'guru_referral_url',
            'updated_at'
          ]
        );
      end if;
    exception
      when others then
        raise warning 'SitGuru referral code workspace update failed for %: %',
          p_user_id,
          sqlerrm;
    end;
  end if;

  -- A successful signup must have a registered, same-owner member code.
  if v_referral_code is null or length(v_referral_code)<>8 or not exists(
    select 1 from public.pawperks_account_referral_codes c
    where c.code=v_referral_code and c.status='active' and c.user_id=p_user_id
  ) then raise exception 'SitGuru could not register a personal referral code; retry provisioning' using errcode='40001'; end if;
  if v_intent in ('pet_parent','both') and not exists(
    select 1 from public.referral_profiles r
    join public.pawperks_account_referral_codes c on c.normalized_code=public.normalize_sitguru_referral_code(r.referral_code)
    where r.user_id=p_user_id and c.user_id=p_user_id and c.status='active' and length(r.referral_code)=8
  ) then raise exception 'SitGuru could not register the Pet Parent referral profile; retry provisioning' using errcode='40001'; end if;

  -- New registrations and role additions must also have a tracked share URL.
  insert into public.referral_codes(owner_user_id,owner_type,ambassador_id,code,normalized_code,slug,owner_name,campaign_type,program_type,status,source)
select c.user_id,case when c.ambassador_id is not null then 'ambassador' when c.guru_id is not null then 'guru' else 'pet_parent' end,
 c.ambassador_id,c.code,c.code,lower(c.code),c.owner_display_name,
 case when c.ambassador_id is not null then 'ambassador' when c.guru_id is not null then 'guru_referral' else 'customer_referral' end,
 case when c.ambassador_id is not null then 'ambassador_referral' when c.guru_id is not null then 'guru_referral' else 'pet_parent_referral' end,
 'active','member_primary_registry'
from public.pawperks_account_referral_codes c
where c.member_primary and c.status='active' and c.user_id=p_user_id and c.code=v_referral_code and not exists(select 1 from public.referral_codes r where r.code=c.code);
  if not exists(select 1 from public.referral_codes r where r.code=v_referral_code and r.owner_user_id=p_user_id and r.status='active') then
    raise exception 'SitGuru could not register the tracked referral link' using errcode='40001';
  end if;

  v_requires_email_verification :=
    v_auth_email <> ''
    and v_email_confirmed_at is null;

  return jsonb_build_object(
    'ok', true,
    'user_id', p_user_id,
    'intent', v_intent,
    'profile_role', v_profile_role,
    'roles', to_jsonb(v_roles),
    'referral_code', v_referral_code,
    'workspace_ready', true,
    'requires_email_verification', v_requires_email_verification,
    'diagnostics', jsonb_build_object(
      'profile_exists', v_profile_exists,
      'role_rows_ready', v_role_rows_ready,
      'guru_ready', v_guru_ready,
      'ambassador_ready', v_ambassador_ready
    )
  );
exception
  when others then
    raise log 'provision_sitguru_account failed for user %: %',
      p_user_id,
      sqlerrm;
    raise;
end;
$function$
;

-- Register current personal share codes for the existing /r link and QR
-- tracking routes. Never replace a prior registry row or payout.
insert into public.referral_codes(owner_user_id,owner_type,ambassador_id,code,normalized_code,slug,owner_name,campaign_type,program_type,status,source)
select c.user_id,case when c.ambassador_id is not null then 'ambassador' when c.guru_id is not null then 'guru' else 'pet_parent' end,
 c.ambassador_id,c.code,c.code,lower(c.code),c.owner_display_name,
 case when c.ambassador_id is not null then 'ambassador' when c.guru_id is not null then 'guru_referral' else 'customer_referral' end,
 case when c.ambassador_id is not null then 'ambassador_referral' when c.guru_id is not null then 'guru_referral' else 'pet_parent_referral' end,
 'active','member_primary_registry'
from public.pawperks_account_referral_codes c
where c.member_primary and c.status='active' and not exists(select 1 from public.referral_codes r where r.code=c.code);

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
