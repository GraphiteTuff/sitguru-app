-- Six-platform social sync control-plane. No OAuth tokens or profile data.
-- Only the server-side service_role can read or write operational sync status.
CREATE TABLE IF NOT EXISTS public.growth_social_auto_sync_status (
  platform text PRIMARY KEY CHECK (platform IN ('facebook','instagram','tiktok','x','youtube','linkedin')),
  status text NOT NULL DEFAULT 'needs_connection',
  posts integer CHECK (posts IS NULL OR posts >= 0),
  metric_snapshots integer CHECK (metric_snapshots IS NULL OR metric_snapshots >= 0),
  note text NOT NULL DEFAULT '',
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.growth_social_auto_sync_status ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.growth_social_auto_sync_status FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.growth_social_auto_sync_status TO service_role;
CREATE INDEX IF NOT EXISTS growth_social_auto_sync_status_recent_idx
  ON public.growth_social_auto_sync_status (updated_at DESC);
