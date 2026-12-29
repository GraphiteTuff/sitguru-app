-- Add official public YouTube subscriber snapshots and organic LinkedIn post metrics.
ALTER TABLE public.social_platform_metrics DROP CONSTRAINT IF EXISTS social_platform_metrics_platform_check;
ALTER TABLE public.social_platform_metrics ADD CONSTRAINT social_platform_metrics_platform_check CHECK (platform IN ('facebook','instagram','tiktok','x','linkedin','youtube'));
ALTER TABLE public.growth_social_post_metrics
  ADD COLUMN IF NOT EXISTS impressions bigint CHECK (impressions >= 0),
  ADD COLUMN IF NOT EXISTS unique_impressions bigint CHECK (unique_impressions >= 0),
  ADD COLUMN IF NOT EXISTS provider_clicks bigint CHECK (provider_clicks >= 0),
  ADD COLUMN IF NOT EXISTS engagement_rate double precision CHECK (engagement_rate >= 0);
