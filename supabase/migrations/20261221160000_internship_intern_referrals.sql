-- Personal intern referral codes and signup credit.
-- Interns share a QR like Ambassadors. Signups stay pending until SitGuru verifies them.
-- Browser clients do not touch these tables.

begin;

alter table public.referral_codes
  drop constraint if exists referral_codes_owner_type_check;

alter table public.referral_codes
  add constraint referral_codes_owner_type_check
  check (
    owner_type = any (
      array[
        'admin'::text,
        'guru'::text,
        'guru_lead'::text,
        'pet_parent'::text,
        'customer'::text,
        'ambassador'::text,
        'ambassador_lead'::text,
        'partner'::text,
        'petperks'::text,
        'marketing'::text,
        'marketing_campaign'::text,
        'signup_lead'::text,
        'profile'::text,
        'lead'::text,
        'event'::text,
        'campaign'::text,
        'system'::text,
        'unknown'::text,
        'intern'::text
      ]
    )
  );

create table if not exists public.internship_intern_referral_codes (
  intern_id uuid primary key references public.internship_interns(id) on delete cascade,
  code text not null unique,
  referral_code_id uuid references public.referral_codes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.internship_intern_referral_signups (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references public.internship_interns(id) on delete cascade,
  referral_code text not null,
  referred_user_id uuid,
  referred_email text,
  referred_name text,
  referred_role text not null check (
    referred_role in ('pet_parent', 'guru', 'ambassador', 'creator', 'partner', 'both')
  ),
  source text not null default 'signup' check (
    source in ('signup', 'ambassador_apply', 'creator_apply', 'partner_apply')
  ),
  status text not null default 'pending_review' check (
    status in ('pending_review', 'verified', 'declined')
  ),
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by text
);

create unique index if not exists internship_intern_referral_signups_user_idx
  on public.internship_intern_referral_signups (intern_id, referred_user_id)
  where referred_user_id is not null;

create unique index if not exists internship_intern_referral_signups_email_idx
  on public.internship_intern_referral_signups (intern_id, lower(referred_email))
  where referred_email is not null and referred_email <> '';

create index if not exists internship_intern_referral_signups_intern_created_idx
  on public.internship_intern_referral_signups (intern_id, created_at desc);

create index if not exists internship_intern_referral_codes_referral_code_id_idx
  on public.internship_intern_referral_codes (referral_code_id);

alter table public.internship_intern_referral_codes enable row level security;
alter table public.internship_intern_referral_signups enable row level security;

revoke all on public.internship_intern_referral_codes from public, anon, authenticated, service_role;
revoke all on public.internship_intern_referral_signups from public, anon, authenticated, service_role;

grant select, insert, update on public.internship_intern_referral_codes to service_role;
grant select, insert, update on public.internship_intern_referral_signups to service_role;

commit;
