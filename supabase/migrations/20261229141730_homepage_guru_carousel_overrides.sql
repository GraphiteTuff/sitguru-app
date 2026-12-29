-- Carousel placement is independent from a Guru's public profile and bookings.
-- No override means automatically included when the profile is eligible.
create table if not exists public.homepage_guru_carousel_overrides (
  guru_id uuid primary key references public.gurus(id) on delete cascade,
  included boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.homepage_guru_carousel_overrides enable row level security;

-- The browser only needs a visible Guru's inclusion preference, never the
-- administrator's identity or timestamp. All writes go through server-side
-- authorized admin actions using the service role.
revoke all on public.homepage_guru_carousel_overrides from public, anon, authenticated;
grant select (guru_id, included) on public.homepage_guru_carousel_overrides to anon, authenticated;
grant select, insert, update, delete on public.homepage_guru_carousel_overrides to service_role;

create policy homepage_carousel_visible_preferences
on public.homepage_guru_carousel_overrides for select
to anon, authenticated
using (
  exists (
    select 1 from public.gurus as g
    where g.id = homepage_guru_carousel_overrides.guru_id
      and g.is_active is true and g.is_public is true
  )
);

create index if not exists homepage_guru_carousel_overrides_updated_by_idx
  on public.homepage_guru_carousel_overrides(updated_by);

notify pgrst, 'reload schema';
