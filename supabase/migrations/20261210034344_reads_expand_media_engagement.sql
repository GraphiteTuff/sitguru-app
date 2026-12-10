alter table public.reads_reading_engagement
 drop constraint reads_reading_engagement_content_type_check,
 drop constraint reads_reading_engagement_check,
 add constraint reads_reading_engagement_content_type_check check(content_type in ('book','magazine','video','author','expert')),
 add constraint reads_reading_engagement_check check(
 (kind='follow' and content_type='magazine' and target_key like 'publication:%') or
 (kind='follow' and content_type in ('author','expert') and target_key=content_type||':'||content_slug) or
 (kind in ('like','save') and target_key=content_type||':'||content_slug));
alter table public.reads_reading_suggestions
 drop constraint reads_reading_suggestions_content_type_check,
 add constraint reads_reading_suggestions_content_type_check check(content_type in ('book','magazine','video','podcast')),
 add column if not exists member_source text not null default 'member' check(member_source in ('member','guru','pet_parent'));
create index if not exists reads_reading_suggestions_source_idx on public.reads_reading_suggestions(member_source,status,created_at desc);
