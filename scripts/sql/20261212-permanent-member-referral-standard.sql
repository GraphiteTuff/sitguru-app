-- SitGuru permanent personal referral-code standard.
-- Eight uppercase characters total, name prefix + hyphen + digits. Legacy aliases,
-- existing balances and the separate internal QR/publisher tokens are retained.
begin;
set local lock_timeout='5s';

create or replace function public.sitguru_member_code_candidate(p_name text)
returns text language plpgsql volatile set search_path='' as $$
declare prefix text; width integer;
begin
  prefix:=case when coalesce(p_name,'') like '%@%' or lower(trim(coalesce(p_name,''))) in ('pet parent','customer','unknown','guru','user','member','sitguru member','unnamed affiliate') then 'PAW'
    else coalesce(nullif(left(upper(regexp_replace(split_part(trim(coalesce(p_name,'')),' ',1),'[^A-Za-z]','','g')),4),''),'PAW') end;
  width:=7-length(prefix);
  return prefix||'-'||lpad(floor(random()*power(10,width))::integer::text,width,'0');
end $$;
create or replace function public.sitguru_allocate_member_code(p_name text)
returns text language plpgsql volatile security invoker set search_path='' as $$
declare candidate text; attempt integer;
begin
  -- Signup RPC and trusted server writers share this lock. Existing unique
  -- constraints and canonical owner checks cover other concurrent writers.
  perform pg_advisory_xact_lock(882019,812);
  for attempt in 1..128 loop
    candidate:=public.sitguru_member_code_candidate(p_name);
    if not exists(select 1 from public.pawperks_account_referral_codes c where c.normalized_code=candidate)
      and not exists(select 1 from public.pawperks_referral_code_aliases a where a.normalized_alias_code=candidate)
      and not exists(select 1 from public.referral_codes r where upper(r.code)=candidate or upper(r.slug)=candidate)
      and not exists(select 1 from public.referral_profiles r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.profiles r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.gurus r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.guru_referral_campaigns r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.ambassadors r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.ambassador_leads r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.guru_leads r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.partners r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.affiliates r where upper(r.referral_code)=candidate)
      and not exists(select 1 from public.network_program_participants r where upper(r.referral_code)=candidate)
    then return candidate; end if;
  end loop;
  raise exception 'Unable to allocate a unique personal referral code' using errcode='23505';
end $$;
revoke all on function public.sitguru_allocate_member_code(text) from public,anon,authenticated;
grant execute on function public.sitguru_allocate_member_code(text) to service_role,postgres;
create or replace function public.generate_referral_code(input_name text)
returns text language plpgsql volatile security invoker set search_path='' as $$
begin
  if current_user in ('postgres','service_role') then return public.sitguru_allocate_member_code(input_name); end if;
  return public.sitguru_member_code_candidate(input_name);
end $$;
create or replace function public.generate_guru_referral_code(input_name text,input_user_id uuid)
returns text language plpgsql volatile security invoker set search_path='' as $$
declare existing_code text;
begin
  if current_user in ('postgres','service_role') then
    select c.code into existing_code from public.pawperks_account_referral_codes c where c.user_id=input_user_id and c.owner_type='guru' and c.status='active' and length(c.code)=8 order by c.is_default desc,c.id limit 1;
    if existing_code is not null then return existing_code; end if;
    return public.sitguru_allocate_member_code(input_name);
  end if;
  return public.sitguru_member_code_candidate(input_name);
end $$;
create or replace function public.set_profile_referral_code()
returns trigger language plpgsql security invoker set search_path='' as $$
declare code_name text; existing_code text;
begin
  if nullif(trim(new.referral_code),'') is null
    and lower(coalesce(new.role,'')) in ('customer','pet_parent','pet_owner','guru','sitter','walker','caretaker','ambassador','partner','affiliate','creator','both')
    and not coalesce(new.is_archived,false) and not coalesce(new.is_test_account,false) then
    select p.referral_code into existing_code from public.profiles p where p.id=new.id and length(p.referral_code)=8;
    code_name:=coalesce(nullif(trim(new.first_name),''),nullif(trim(new.full_name),''));
    if code_name is null and current_user in ('postgres','service_role') then
      select coalesce(nullif(trim(u.raw_user_meta_data->>'first_name'),''),nullif(trim(u.raw_user_meta_data->>'full_name'),'')) into code_name from auth.users u where u.id=new.id;
    end if;
    new.referral_code:=coalesce(existing_code,public.generate_referral_code(code_name));
  end if;
  return new;
end $$;
create or replace function public.set_sitter_referral_code()
returns trigger language plpgsql security invoker set search_path='' as $$
declare existing_code text;
begin
  if nullif(trim(new.referral_code),'') is null then
    select p.referral_code into existing_code from public.profiles p where p.id=new.user_id and lower(p.role) in ('guru','sitter','walker','caretaker','both') and length(p.referral_code)=8;
    new.referral_code:=coalesce(existing_code,public.generate_referral_code(coalesce(nullif(trim(new.full_name),''),new.display_name)));
  end if;
  return new;
end $$;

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
      when excluded.status in ('archived', 'inactive', 'disabled', 'deleted', 'expired')
        then excluded.status
      else public.pawperks_account_referral_codes.status
    end,
    updated_at = now()
  where (public.pawperks_account_referral_codes.user_id is null or excluded.user_id is null or public.pawperks_account_referral_codes.user_id=excluded.user_id)
    and (public.pawperks_account_referral_codes.guru_id is null or excluded.guru_id is null or public.pawperks_account_referral_codes.guru_id=excluded.guru_id)
    and (public.pawperks_account_referral_codes.ambassador_id is null or excluded.ambassador_id is null or public.pawperks_account_referral_codes.ambassador_id=excluded.ambassador_id)
    and (public.pawperks_account_referral_codes.partner_id is null or excluded.partner_id is null or public.pawperks_account_referral_codes.partner_id=excluded.partner_id)
  returning id into v_id;

  if v_id is null then raise exception 'Referral code already belongs to another account' using errcode='23505'; end if;
  return v_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.sync_legacy_referral_code_to_canonical()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
begin
  -- Public profile slugs are not personal referral codes.
  if tg_table_name <> 'referral_codes' and nullif(trim(to_jsonb(new)->>'referral_code'),'') is null then
    return new;
  end if;
  if tg_table_name='partners' then
    perform public.upsert_canonical_referral_code_from_json(to_jsonb(new)||jsonb_build_object('owner_type','partner','partner_id',new.id),tg_table_name);
  elsif tg_table_name='affiliates' then
    perform public.upsert_canonical_referral_code_from_json(to_jsonb(new)||jsonb_build_object('owner_type','affiliate'),tg_table_name);
  elsif tg_table_name='creator_network_profiles' then
    perform public.upsert_canonical_referral_code_from_json(to_jsonb(new)||jsonb_build_object('id',new.slug,'owner_type','creator','display_name',new.public_name,'status',case when new.active then 'active' else 'inactive' end),tg_table_name);
  else
    perform public.upsert_canonical_referral_code_from_json(to_jsonb(new),tg_table_name);
  end if;

  return new;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.normalize_canonical_referral_code_row()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.code := public.normalize_sitguru_referral_code(new.code);
  new.normalized_code := public.normalize_sitguru_referral_code(
    coalesce(new.normalized_code, new.code)
  );

  if new.code = '' then
    new.code := new.normalized_code;
  end if;

  if new.normalized_code = '' then
    raise exception 'Referral code cannot be blank.';
  end if;

  new.owner_email := nullif(lower(trim(coalesce(new.owner_email, ''))), '');
  new.owner_type := lower(trim(coalesce(new.owner_type, 'unknown')));
  new.primary_role := nullif(lower(trim(coalesce(new.primary_role, ''))), '');
  new.status := lower(trim(coalesce(new.status, 'active')));
  new.updated_at := now();
  -- Keep technical campaign tokens separate from public personal referral codes.
  if tg_op='UPDATE' and new.code=old.code and new.normalized_code=old.normalized_code and new.status=old.status then
    return new;
  end if;
  if new.code<>new.normalized_code then
    raise exception 'Referral code and normalized code must agree' using errcode='23514';
  end if;
  if new.status='active' and new.owner_type<>'system' and (length(new.code)<>8 or new.code !~ '^[A-Z]{1,4}-[0-9]{3,6} 
    and not (new.code ~ '^SGQR-[A-F0-9]{32}$' and new.owner_type='guru' and exists(
      select 1 from public.referral_codes r where r.id=new.legacy_referral_code_id and r.code=new.code and r.source='guru_profile_qr' and r.status='active' and r.owner_user_id=new.user_id))
  then raise exception 'Personal referral codes must have exactly eight characters' using errcode='23514'; end if;
  if exists(select 1 from public.pawperks_referral_code_aliases a where a.normalized_alias_code=new.normalized_code and a.canonical_code_id<>new.id)
  then raise exception 'Referral code reserved by a previous referral link' using errcode='23505'; end if;
  return new;
end;
$function$
;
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
  -- BEST-EFFORT REFERRAL CODE
  -- Any error here is logged and isolated. It cannot roll back the valid
  -- profile, role, Guru, or Ambassador workspace created above.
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
          'select code from %s where %I = $1 and status = ''active'' and char_length(code) = 8 and owner_type <> ''system'' order by case when ($2 = ''pet_parent'' and owner_type in (''pet_parent'',''customer'')) or ($2 = ''guru'' and owner_type = ''guru'') or ($2 = ''ambassador'' and owner_type = ''ambassador'') or ($2 = ''both'' and owner_type in (''guru'',''multi_role'')) then 0 else 1 end, is_default desc, id limit 1',
          v_code_table,
          v_code_owner_column
        )
        into v_referral_code
        using p_user_id, v_intent;
      end if;

      if v_referral_code is null and v_code_lookup_column is not null then
        v_candidate_code := public.sitguru_allocate_member_code(v_referral_name);

        perform public.sitguru_upsert_known_columns(
          v_code_table,
          jsonb_strip_nulls(
            jsonb_build_object(
              'account_id', p_user_id,
              'user_id', p_user_id,
              'profile_id', p_user_id,
              'code', v_candidate_code,
              'normalized_code', upper(v_candidate_code),
              'code_normalized', lower(v_candidate_code),
              'owner_type',
                case
                  when v_intent = 'pet_parent' then 'pet_parent'
                  when v_intent = 'guru' then 'guru'
                  when v_intent = 'ambassador' then 'ambassador'
                  else 'multi_role'
                end,
              'primary_role', v_profile_role,
              'owner_display_name', v_full_name,
              'owner_email', nullif(v_email, ''),
              'program_context', 'pawperks',
              'program_type', 'account_referral',
              'campaign_type', 'member_referral',
              'program', 'pawperks',
              'status', 'active',
              'is_default', true,
              'source', 'signup',
              'metadata', jsonb_build_object(
                'role', v_profile_role,
                'intent', v_intent,
                'signup_source', v_source
              ),
              'created_at', v_now,
              'updated_at', v_now
            )
          ),
          array['code'],
          array[
            'normalized_code',
            'code_normalized',
            'user_id',
            'account_id',
            'profile_id',
            'owner_type',
            'primary_role',
            'owner_display_name',
            'owner_email',
            'program_context',
            'program_type',
            'campaign_type',
            'program',
            'status',
            'is_default',
            'source',
            'metadata',
            'updated_at'
          ]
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
        select c.code into v_customer_code from public.pawperks_account_referral_codes c
        where c.user_id=p_user_id and c.status='active' and c.owner_type in ('customer','pet_parent') and char_length(c.code)=8
        order by c.is_default desc,c.id limit 1;
        if v_customer_code is null then
          v_customer_code:=public.sitguru_allocate_member_code(v_referral_name);
        end if;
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

-- Creator profiles currently use a slug, not a personal referral-code field.
-- Add a distinct code without replacing the public creator URL or earnings program.
alter table public.creator_network_profiles add column if not exists referral_code text;
-- Source-level guard preserves existing values on unrelated updates and blocks
-- new malformed personal codes, including writes from older mobile clients.
create or replace function public.sitguru_validate_member_code_write()
returns trigger language plpgsql security invoker set search_path='' as $$
declare row_data jsonb:=to_jsonb(new); old_data jsonb; field_name text; code_value text; previous_code text; code_name text; old_state text; new_state text;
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
  if length(code_value)<>8 or upper(code_value) !~ '^[A-Z]{1,4}-[0-9]{3,6} raise exception 'Personal referral codes must contain exactly eight characters' using errcode='23514'; end if;
  new:=jsonb_populate_record(new,jsonb_build_object(field_name,upper(code_value)));
  if tg_table_name='referral_codes' then new:=jsonb_populate_record(new,jsonb_build_object('normalized_code',upper(code_value))); end if;
  return new;
end $$;
do $$
declare tbl text;
begin
 foreach tbl in array array['profiles','gurus','ambassadors','partners','affiliates','referral_profiles','guru_referral_campaigns','referral_codes','creator_network_profiles'] loop
  execute format('drop trigger if exists zz_sitguru_member_code_standard on public.%I',tbl);
  execute format('create trigger zz_sitguru_member_code_standard before insert or update on public.%I for each row execute function public.sitguru_validate_member_code_write()',tbl);
 end loop;
 foreach tbl in array array['partners','affiliates','creator_network_profiles'] loop
  execute format('drop trigger if exists sitguru_referral_code_sync_trg on public.%I',tbl);
  execute format('create trigger sitguru_referral_code_sync_trg after insert or update on public.%I for each row execute function public.sync_legacy_referral_code_to_canonical()',tbl);
 end loop;
end $$;
-- These routines only operate on member code records, not role authorization.
-- No new security-definer RPC or client grants are introduced.
-- Verify generation, fallback, namespace reservation, and signup function shape.
do $$
declare n text; candidate text;
begin
 foreach n in array array['Emma Smith','Jayden','WAVE','Baldwin Grooming','Li','someone@example.invalid',''] loop
   for i in 1..10 loop
      candidate:=public.sitguru_member_code_candidate(n);
      if length(candidate)<>8 or candidate !~ '^[A-Z]{1,4}-[0-9]{3,6}$' then raise exception 'Invalid generated code'; end if;
      if n like '%@%' and candidate !~ '^PAW-' then raise exception 'Email-derived prefix'; end if;
   end loop;
 end loop;
 if public.generate_referral_code('Emma Smith') !~ '^EMMA-[0-9]{3}$' then raise exception 'Legacy generator failed'; end if;
 if public.generate_guru_referral_code('Jayden','00000000-0000-4000-8000-000000000001') !~ '^JAYD-[0-9]{3}$' then raise exception 'Guru generator failed'; end if;
end $$;
-- RESULT / COMMIT POINT
commit;
 then raise exception 'Personal referral codes must contain exactly eight characters' using errcode='23514'; end if;
  new:=jsonb_populate_record(new,jsonb_build_object(field_name,upper(code_value)));
  if tg_table_name='referral_codes' then new:=jsonb_populate_record(new,jsonb_build_object('normalized_code',upper(code_value))); end if;
  return new;
end $$;
do $$
declare tbl text;
begin
 foreach tbl in array array['profiles','gurus','ambassadors','partners','affiliates','referral_profiles','guru_referral_campaigns','referral_codes','creator_network_profiles'] loop
  execute format('drop trigger if exists zz_sitguru_member_code_standard on public.%I',tbl);
  execute format('create trigger zz_sitguru_member_code_standard before insert or update on public.%I for each row execute function public.sitguru_validate_member_code_write()',tbl);
 end loop;
 foreach tbl in array array['partners','affiliates','creator_network_profiles'] loop
  execute format('drop trigger if exists sitguru_referral_code_sync_trg on public.%I',tbl);
  execute format('create trigger sitguru_referral_code_sync_trg after insert or update on public.%I for each row execute function public.sync_legacy_referral_code_to_canonical()',tbl);
 end loop;
end $$;
-- These routines only operate on member code records, not role authorization.
-- No new security-definer RPC or client grants are introduced.
-- Verify generation, fallback, namespace reservation, and signup function shape.
do $$
declare n text; candidate text;
begin
 foreach n in array array['Emma Smith','Jayden','WAVE','Baldwin Grooming','Li','someone@example.invalid',''] loop
   for i in 1..10 loop
      candidate:=public.sitguru_member_code_candidate(n);
      if length(candidate)<>8 or candidate !~ '^[A-Z]{1,4}-[0-9]{3,6}$' then raise exception 'Invalid generated code'; end if;
      if n like '%@%' and candidate !~ '^PAW-' then raise exception 'Email-derived prefix'; end if;
   end loop;
 end loop;
 if public.generate_referral_code('Emma Smith') !~ '^EMMA-[0-9]{3}$' then raise exception 'Legacy generator failed'; end if;
 if public.generate_guru_referral_code('Jayden','00000000-0000-4000-8000-000000000001') !~ '^JAYD-[0-9]{3}$' then raise exception 'Guru generator failed'; end if;
end $$;
-- RESULT / COMMIT POINT
commit;
) 
    and not (new.code ~ '^SGQR-[A-F0-9]{32}$' and new.owner_type='guru' and exists(
      select 1 from public.referral_codes r where r.id=new.legacy_referral_code_id and r.code=new.code and r.source='guru_profile_qr' and r.status='active' and r.owner_user_id=new.user_id))
  then raise exception 'Personal referral codes must have exactly eight characters' using errcode='23514'; end if;
  if exists(select 1 from public.pawperks_referral_code_aliases a where a.normalized_alias_code=new.normalized_code and a.canonical_code_id<>new.id)
  then raise exception 'Referral code reserved by a previous referral link' using errcode='23505'; end if;
  return new;
end;
$function$
;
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
  -- BEST-EFFORT REFERRAL CODE
  -- Any error here is logged and isolated. It cannot roll back the valid
  -- profile, role, Guru, or Ambassador workspace created above.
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
          'select code from %s where %I = $1 and status = ''active'' and char_length(code) = 8 and owner_type <> ''system'' order by case when ($2 = ''pet_parent'' and owner_type in (''pet_parent'',''customer'')) or ($2 = ''guru'' and owner_type = ''guru'') or ($2 = ''ambassador'' and owner_type = ''ambassador'') or ($2 = ''both'' and owner_type in (''guru'',''multi_role'')) then 0 else 1 end, is_default desc, id limit 1',
          v_code_table,
          v_code_owner_column
        )
        into v_referral_code
        using p_user_id, v_intent;
      end if;

      if v_referral_code is null and v_code_lookup_column is not null then
        v_candidate_code := public.sitguru_allocate_member_code(v_referral_name);

        perform public.sitguru_upsert_known_columns(
          v_code_table,
          jsonb_strip_nulls(
            jsonb_build_object(
              'account_id', p_user_id,
              'user_id', p_user_id,
              'profile_id', p_user_id,
              'code', v_candidate_code,
              'normalized_code', upper(v_candidate_code),
              'code_normalized', lower(v_candidate_code),
              'owner_type',
                case
                  when v_intent = 'pet_parent' then 'pet_parent'
                  when v_intent = 'guru' then 'guru'
                  when v_intent = 'ambassador' then 'ambassador'
                  else 'multi_role'
                end,
              'primary_role', v_profile_role,
              'owner_display_name', v_full_name,
              'owner_email', nullif(v_email, ''),
              'program_context', 'pawperks',
              'program_type', 'account_referral',
              'campaign_type', 'member_referral',
              'program', 'pawperks',
              'status', 'active',
              'is_default', true,
              'source', 'signup',
              'metadata', jsonb_build_object(
                'role', v_profile_role,
                'intent', v_intent,
                'signup_source', v_source
              ),
              'created_at', v_now,
              'updated_at', v_now
            )
          ),
          array['code'],
          array[
            'normalized_code',
            'code_normalized',
            'user_id',
            'account_id',
            'profile_id',
            'owner_type',
            'primary_role',
            'owner_display_name',
            'owner_email',
            'program_context',
            'program_type',
            'campaign_type',
            'program',
            'status',
            'is_default',
            'source',
            'metadata',
            'updated_at'
          ]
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
        select c.code into v_customer_code from public.pawperks_account_referral_codes c
        where c.user_id=p_user_id and c.status='active' and c.owner_type in ('customer','pet_parent') and char_length(c.code)=8
        order by c.is_default desc,c.id limit 1;
        if v_customer_code is null then
          v_customer_code:=public.sitguru_allocate_member_code(v_referral_name);
        end if;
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

-- Creator profiles currently use a slug, not a personal referral-code field.
-- Add a distinct code without replacing the public creator URL or earnings program.
alter table public.creator_network_profiles add column if not exists referral_code text;
-- Source-level guard preserves existing values on unrelated updates and blocks
-- new malformed personal codes, including writes from older mobile clients.
create or replace function public.sitguru_validate_member_code_write()
returns trigger language plpgsql security invoker set search_path='' as $$
declare row_data jsonb:=to_jsonb(new); old_data jsonb; field_name text; code_value text; previous_code text; code_name text; old_state text; new_state text;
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
  if length(code_value)<>8 or upper(code_value) !~ '^[A-Z]{1,4}-[0-9]{3,6} raise exception 'Personal referral codes must contain exactly eight characters' using errcode='23514'; end if;
  new:=jsonb_populate_record(new,jsonb_build_object(field_name,upper(code_value)));
  if tg_table_name='referral_codes' then new:=jsonb_populate_record(new,jsonb_build_object('normalized_code',upper(code_value))); end if;
  return new;
end $$;
do $$
declare tbl text;
begin
 foreach tbl in array array['profiles','gurus','ambassadors','partners','affiliates','referral_profiles','guru_referral_campaigns','referral_codes','creator_network_profiles'] loop
  execute format('drop trigger if exists zz_sitguru_member_code_standard on public.%I',tbl);
  execute format('create trigger zz_sitguru_member_code_standard before insert or update on public.%I for each row execute function public.sitguru_validate_member_code_write()',tbl);
 end loop;
 foreach tbl in array array['partners','affiliates','creator_network_profiles'] loop
  execute format('drop trigger if exists sitguru_referral_code_sync_trg on public.%I',tbl);
  execute format('create trigger sitguru_referral_code_sync_trg after insert or update on public.%I for each row execute function public.sync_legacy_referral_code_to_canonical()',tbl);
 end loop;
end $$;
-- These routines only operate on member code records, not role authorization.
-- No new security-definer RPC or client grants are introduced.
-- Verify generation, fallback, namespace reservation, and signup function shape.
do $$
declare n text; candidate text;
begin
 foreach n in array array['Emma Smith','Jayden','WAVE','Baldwin Grooming','Li','someone@example.invalid',''] loop
   for i in 1..10 loop
      candidate:=public.sitguru_member_code_candidate(n);
      if length(candidate)<>8 or candidate !~ '^[A-Z]{1,4}-[0-9]{3,6}$' then raise exception 'Invalid generated code'; end if;
      if n like '%@%' and candidate !~ '^PAW-' then raise exception 'Email-derived prefix'; end if;
   end loop;
 end loop;
 if public.generate_referral_code('Emma Smith') !~ '^EMMA-[0-9]{3}$' then raise exception 'Legacy generator failed'; end if;
 if public.generate_guru_referral_code('Jayden','00000000-0000-4000-8000-000000000001') !~ '^JAYD-[0-9]{3}$' then raise exception 'Guru generator failed'; end if;
end $$;
-- RESULT / COMMIT POINT
commit;
 then raise exception 'Personal referral codes must contain exactly eight characters' using errcode='23514'; end if;
  new:=jsonb_populate_record(new,jsonb_build_object(field_name,upper(code_value)));
  if tg_table_name='referral_codes' then new:=jsonb_populate_record(new,jsonb_build_object('normalized_code',upper(code_value))); end if;
  return new;
end $$;
do $$
declare tbl text;
begin
 foreach tbl in array array['profiles','gurus','ambassadors','partners','affiliates','referral_profiles','guru_referral_campaigns','referral_codes','creator_network_profiles'] loop
  execute format('drop trigger if exists zz_sitguru_member_code_standard on public.%I',tbl);
  execute format('create trigger zz_sitguru_member_code_standard before insert or update on public.%I for each row execute function public.sitguru_validate_member_code_write()',tbl);
 end loop;
 foreach tbl in array array['partners','affiliates','creator_network_profiles'] loop
  execute format('drop trigger if exists sitguru_referral_code_sync_trg on public.%I',tbl);
  execute format('create trigger sitguru_referral_code_sync_trg after insert or update on public.%I for each row execute function public.sync_legacy_referral_code_to_canonical()',tbl);
 end loop;
end $$;
-- These routines only operate on member code records, not role authorization.
-- No new security-definer RPC or client grants are introduced.
-- Verify generation, fallback, namespace reservation, and signup function shape.
do $$
declare n text; candidate text;
begin
 foreach n in array array['Emma Smith','Jayden','WAVE','Baldwin Grooming','Li','someone@example.invalid',''] loop
   for i in 1..10 loop
      candidate:=public.sitguru_member_code_candidate(n);
      if length(candidate)<>8 or candidate !~ '^[A-Z]{1,4}-[0-9]{3,6}$' then raise exception 'Invalid generated code'; end if;
      if n like '%@%' and candidate !~ '^PAW-' then raise exception 'Email-derived prefix'; end if;
   end loop;
 end loop;
 if public.generate_referral_code('Emma Smith') !~ '^EMMA-[0-9]{3}$' then raise exception 'Legacy generator failed'; end if;
 if public.generate_guru_referral_code('Jayden','00000000-0000-4000-8000-000000000001') !~ '^JAYD-[0-9]{3}$' then raise exception 'Guru generator failed'; end if;
end $$;
-- RESULT / COMMIT POINT
commit;
