# Unified Social Intelligence — Six-Network Auto Sync

**Production branch:** `sitguru-main` only. Do not deploy `main`.
**Admin:** https://www.sitguru.com/admin/growth/social-intelligence?view=social-intelligence

## Operation
- One **Sync All Socials** action checks Facebook, Instagram, TikTok, X, YouTube and LinkedIn, in one authorization-protected POST (`/api/social-intelligence/sync-all`). Manager/admin roles only; interns cannot initiate it.
- One hourly Vercel Cron (`/api/cron/social-intelligence-sync`, authenticated by `CRON_SECRET`) runs the exact same provider-aware workflow. Legacy per-platform cron URLs remain for compatibility but are no longer independently scheduled.
- Real post records are upserted by provider post ID; metrics are captured only when actually returned by the provider. Every platform's latest status is recorded in the server-only `growth_social_auto_sync_status` table; the UI displays per-network result and last verified timestamp.
- Provider failures are isolated so successful Meta data and historical post records remain available. Short cooldown prevents duplicate manual requests.
- **Facebook/Instagram:** existing official Meta Graph imports run when `META_SOCIAL_SYNC_ENABLED=true`, preserving current permissions.
- **TikTok:** sandbox auth is never shown as production data. Production requires an approved TikTok developer app, `TIKTOK_OAUTH_MODE=production`, pinned `TIKTOK_EXPECTED_OPEN_ID`, `TIKTOK_SOCIAL_SYNC_ENABLED=true`, official @sitguruofficial OAuth authorization. Existing `user.info.stats` provides account statistics; published videos need approved `video.list`, Display API product and renewed consent. `video.upload` remains separate.
- **LinkedIn:** waits for reviewed Community Management access and founder OAuth authorization to organization `146968607`. No premature API request or fabricated analytics.
- **X:** auto-sync is disabled because the API is metered. A future dedicated approval/budgeted workflow would be required. The unified workflow must never call the billable X API.
- **YouTube:** no authenticated YouTube Data/Analytics API connector exists yet; status is `needs_connection`, never an invented zero. Existing Content Studio published links remain available.
- Non-authorized channels remain visible, and the dashboard shows a truthful status rather than reporting a successful sync.

## How to activate official TikTok production
1. Go to https://developers.tiktok.com, click profile picture > **Manage apps** and select the existing SitGuru app.
2. Toggle from **Sandbox** to **Production**. Under **Products**, ensure **Login Kit**, **Display API**, and optionally **Content Posting API** are present.
3. Under **Scopes**, request `user.info.basic`, `user.info.stats`, and `video.list`; keep `video.upload` for draft uploads.
4. Add the Login Kit redirect URL `https://www.sitguru.com/api/integrations/tiktok/callback`.
5. Under **App review**, record a complete end-to-end demonstration of SitGuru.com logging in and showing verified TikTok account content and statistics, and submit the required review/revision.
6. Only after TikTok approves Production and the requested scopes, configure `TIKTOK_OAUTH_MODE=production`, `TIKTOK_EXPECTED_OPEN_ID` (verify official account; never guess), `TIKTOK_VIDEO_LIST_SCOPE_APPROVED=true`, and the approved app credentials in Vercel Production. Redeploy the production branch so the new environment is active.
7. Reauthorize @sitguruofficial from the official `/api/integrations/tiktok/start` flow. Then use **Sync All Socials**. Verify matching official `open_id`, imported media and timestamp, never rely on sandbox records.

Source: https://developers.tiktok.com/docs/en/getting-started-create-an-app and https://developers.tiktok.com/docs/en/display-api-get-started
