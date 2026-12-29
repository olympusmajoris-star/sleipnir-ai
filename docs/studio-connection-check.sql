-- Run with the existing authorized Supabase connection. No data changes.
-- A database result only describes the connected database role.
with wanted(id) as (
  values ('asgard_sky'),('raven_dial'),('raven_directory'),
         ('sleipnir_ragnarok_home_draft_v1'),('navigation')
), shared as (
  select count(d.id) as visible_designs,
         jsonb_object_agg(w.id, d.updated_at) as revisions
  from wanted w left join public.studio_designs d on d.id=w.id
), baseline as (
  select count(*) as private_baselines
  from public.studio_preview_defaults where snapshot->'docs' ?& array[
    'asgard_sky','raven_dial','raven_directory','navigation','sleipnir_ragnarok_home_draft_v1']
), photos as (
  select count(distinct name) as private_samples,
    coalesce(bool_or(name='sample-bike' and length(webp_base64)>0),false) as bike
  from public.studio_preview_art
  where name in ('sample-bike','sample-post','sample-avatar','sample-market','sample-coffee','sample-sunset')
), actions as (
  select count(distinct name) as post_actions
  from public.asgard_post_art where name in ('hail','speak','share','keep')
)
select shared.*, baseline.*, photos.*, actions.*,
  has_table_privilege(current_user,'public.studio_designs','UPDATE') as has_update_grant
from shared cross join baseline cross join photos cross join actions;
