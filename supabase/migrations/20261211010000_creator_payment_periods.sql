create table public.creator_payment_periods (
  creator_slug text not null references public.creator_network_profiles(slug),
  period date not null check (extract(day from period) = 1),
  due_date date not null,
  base_cents integer not null check (base_cents >= 0),
  membership_count integer not null default 0 check (membership_count between 0 and 1000000),
  membership_rate_cents integer not null default 55,
  approved_at timestamptz,
  approved_by uuid,
  paid_at timestamptz,
  paid_by uuid,
  paypal_reference text unique,
  primary key (creator_slug, period),
  check ((approved_at is null) = (approved_by is null)),
  check ((paid_at is null) = (paid_by is null) and (paid_at is null) = (paypal_reference is null)),
  check (paid_at is null or approved_at is not null)
);
alter table public.creator_payment_periods enable row level security;
revoke all on public.creator_payment_periods from public, anon, authenticated;
grant select, insert, update on public.creator_payment_periods to service_role;

create function public.ensure_wave_payment_periods() returns void
language sql security invoker set search_path = '' as $$
  insert into public.creator_payment_periods (creator_slug, period, due_date, base_cents)
  select 'coach-t', m::date, (m + interval '1 month 4 days')::date, 1500
  from generate_series(timestamp '2026-12-01', date_trunc('month', now() at time zone 'America/New_York'), interval '1 month') m
  on conflict (creator_slug, period) do nothing;
$$;
revoke all on function public.ensure_wave_payment_periods() from public, anon, authenticated;
grant execute on function public.ensure_wave_payment_periods() to service_role;
select public.ensure_wave_payment_periods();
