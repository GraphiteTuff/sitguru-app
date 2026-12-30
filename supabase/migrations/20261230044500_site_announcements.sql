-- Shared private announcement inbox. Legacy internship_announcements remain readable.
begin;
create table public.site_announcements (
  id uuid primary key,
  published_by uuid not null,
  publisher_role text not null check (publisher_role in ('manager','supervisor')),
  sender_name text not null,
  title text not null check (char_length(btrim(title)) between 1 and 140),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  category text not null,
  audience_label text not null,
  pinned boolean not null default false,
  requires_ack boolean not null default false,
  publish_at timestamptz not null default now(),
  due_at timestamptz check (due_at is null or due_at >= publish_at),
  expires_at timestamptz check (expires_at is null or expires_at > publish_at),
  resource_href text,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.site_announcement_recipients (
  announcement_id uuid not null references public.site_announcements(id) on delete cascade,
  target_kind text not null check (target_kind in ('intern','member')),
  target_id uuid not null,
  recipient_name text not null,
  user_id uuid,
  read_at timestamptz,
  acknowledged_at timestamptz,
  notified_at timestamptz,
  reminded_at timestamptz,
  primary key (announcement_id,target_kind,target_id)
);
create index site_announcement_inbox_idx on public.site_announcement_recipients(target_kind,target_id,announcement_id);
create index site_announcement_pending_idx on public.site_announcement_recipients(announcement_id) where notified_at is null;
create index site_announcement_publisher_idx on public.site_announcements(published_by,created_at desc);
alter table public.site_announcements enable row level security;
alter table public.site_announcement_recipients enable row level security;
revoke all on public.site_announcements,public.site_announcement_recipients from public,anon,authenticated,service_role;
grant select,insert,update on public.site_announcements,public.site_announcement_recipients to service_role;
create function public.publish_site_announcement(p_message jsonb,p_recipients jsonb) returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.site_announcements select * from jsonb_populate_record(null::public.site_announcements,p_message) on conflict(id) do nothing;
  if not found then return; end if;
  insert into public.site_announcement_recipients(announcement_id,target_kind,target_id,recipient_name,user_id)
  select (p_message->>'id')::uuid,r.kind,r.id,r.name,r."userId" from jsonb_to_recordset(p_recipients) as r(kind text,id uuid,name text,"userId" uuid);
  if not found then raise exception 'No recipients'; end if;
end $$;
revoke all on function public.publish_site_announcement(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.publish_site_announcement(jsonb,jsonb) to service_role;
-- Deliver only currently visible targeted announcements, atomically marking delivery.
create function public.dispatch_site_announcements(p_limit int default 250) returns int language plpgsql security invoker set search_path = '' as $$
declare delivered int;
begin
  with pending as (
    select r.announcement_id,r.target_kind,r.target_id,
      case when r.target_kind='intern' then i.user_id else r.user_id end as recipient_id
    from public.site_announcement_recipients r join public.site_announcements a on a.id=r.announcement_id
    left join public.internship_interns i on r.target_kind='intern' and i.id=r.target_id
    where r.notified_at is null and a.archived_at is null and a.publish_at<=now() and (a.expires_at is null or a.expires_at>now())
      and ((r.target_kind='intern' and i.portal_enabled and i.status in ('active','accepted','approved') and i.user_id is not null) or (r.target_kind='member' and r.user_id is not null))
    order by a.publish_at limit greatest(1,least(p_limit,500)) for update of r skip locked
  ), notifications_inserted as (
    insert into public.notifications(user_id,title,body,type,href,link,is_read,created_at)
    select distinct on(announcement_id,recipient_id) recipient_id,'New SitGuru announcement','Open your announcement center to read the update.','workspace:announcement',case when target_kind='intern' then '/intern/announcements' else '/announcements' end,case when target_kind='intern' then '/intern/announcements' else '/announcements' end,false,now() from pending order by announcement_id,recipient_id,target_kind returning user_id
  ), marked as (
    update public.site_announcement_recipients r set notified_at=now() from pending p where r.announcement_id=p.announcement_id and r.target_kind=p.target_kind and r.target_id=p.target_id returning r.announcement_id
  ) select count(*) into delivered from marked;
  return delivered;
end $$;
revoke all on function public.dispatch_site_announcements(int) from public,anon,authenticated;
grant execute on function public.dispatch_site_announcements(int) to service_role;
-- A manual reminder cannot re-notify acknowledged recipients or send repeatedly within 24 hours.
create function public.remind_site_announcement(p_id uuid,p_actor uuid,p_supervisor boolean) returns int language plpgsql security invoker set search_path = '' as $$
declare delivered int;
begin
  with pending as (
    select r.announcement_id,r.target_kind,r.target_id,case when r.target_kind='intern' then i.user_id else r.user_id end recipient_id
    from public.site_announcement_recipients r join public.site_announcements a on a.id=r.announcement_id
    left join public.internship_interns i on r.target_kind='intern' and i.id=r.target_id
    where a.id=p_id and (p_supervisor or a.published_by=p_actor) and a.requires_ack and a.archived_at is null and a.publish_at<=now() and (a.expires_at is null or a.expires_at>now())
      and r.acknowledged_at is null and r.notified_at is not null and (r.reminded_at is null or r.reminded_at<now()-interval '24 hours')
      and ((r.target_kind='intern' and i.portal_enabled and i.status in ('active','accepted','approved') and i.user_id is not null) or (r.target_kind='member' and r.user_id is not null))
    for update of r skip locked
  ), notifications_inserted as (
    insert into public.notifications(user_id,title,body,type,href,link,is_read,created_at)
    select distinct on (recipient_id) recipient_id,'Announcement acknowledgment requested','Please review your SitGuru announcement center.','workspace:announcement',case when target_kind='intern' then '/intern/announcements' else '/announcements' end,case when target_kind='intern' then '/intern/announcements' else '/announcements' end,false,now() from pending order by recipient_id,target_kind returning user_id
  ), marked as (
    update public.site_announcement_recipients r set reminded_at=now() from pending p where r.announcement_id=p.announcement_id and r.target_kind=p.target_kind and r.target_id=p.target_id returning r.announcement_id
  ) select count(*) into delivered from marked;
  return delivered;
end $$;
revoke all on function public.remind_site_announcement(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.remind_site_announcement(uuid,uuid,boolean) to service_role;
commit;
