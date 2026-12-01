# SitGuru unified Social Intelligence — LinkedIn and Facebook insights

Production branch: `sitguru-main` (not `main`).

## Current supported capabilities
- Facebook and Instagram: published post imports; Facebook `post_media_view` only where Meta's Page post insights endpoint authorizes it. Unsupported metrics stay `null`, not 0.
- TikTok, X, YouTube: existing connection/import policy unchanged.
- LinkedIn: sixth channel in Social Intelligence, filters, channel status and published post catalog. An admin/manager can invoke `POST /api/social-intelligence/sync-linkedin`; absent provider credentials returns 503 without changing data. No personal feed scraping.
- Database: production and staging migrations `social_intelligence_linkedin_channels_20261201` applied 2026-11-30, extending `growth_social_publications`, `growth_social_connections`, and `social_platform_metrics` allowed platform values. The Supabase migration history is authoritative.

## Required before enabling live LinkedIn imports
1. Confirm SitGuru organization LinkedIn Page ID and that the OAuth member is an authorized Page administrator.
2. Create/configure a LinkedIn Developer app with approved organization read permissions, including `r_organization_social` as appropriate. LinkedIn's product/API approval is required. Do not infer that posting permissions grant analytics permissions.
3. Set server-side Vercel production environment variables `LINKEDIN_ORGANIZATION_ID` (numeric) and `LINKEDIN_ACCESS_TOKEN` (valid authorized member token). Never prefix these with `NEXT_PUBLIC_`. Deploy `sitguru-main` to activate changes. Do not paste tokens into source code or logs.
4. Test `Sync LinkedIn` with owner access. Confirm an imported official post matches the authorized organization, and verify publication and metric rows. LinkedIn engagement analytics are not yet integrated and must remain unavailable until properly authorized.
5. Implement a secure token refresh/reconnect flow before relying on the LinkedIn integration for unattended operations.

## Quality and safety
- New tests: `lib/social-intelligence/facebook-insights.test.ts`, `lib/social-intelligence/linkedin-posts.test.ts`.
- `npm run test:meta-social` executes both alongside existing Meta API tests.
- Do not invent Facebook reach, post saves, or engagement counts; do not convert empty Graph insights into zero.
- Existing posts remain untouched by adding LinkedIn or by unavailable API responses.
