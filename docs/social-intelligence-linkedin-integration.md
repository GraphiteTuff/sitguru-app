# SitGuru Social Intelligence — LinkedIn Company Page authorization

Production branch: `sitguru-main` (not `main`).
Official public Company Page: https://www.linkedin.com/company/sitguru/\nLinkedIn organization ID: 146968607. Public URLs and API identity are distinct.
Verified organization ID: `146968607`.

## 1. Set up LinkedIn developer authorization (founder action)
1. Sign in as the SitGuru LinkedIn Company Page **Super admin** and open https://www.linkedin.com/developers/apps.
2. Create a developer app linked to the SitGuru Company Page (or select the existing approved app). Verify the organization, business email, website, and Company Page association.
3. On the application's **Products** page, request **Community Management API — Development Tier**. This is a vetted product; authorization cannot be bypassed. The required post-read member permission is `r_organization_social`. Do not add write permissions unless SitGuru explicitly needs publishing later.
4. In the LinkedIn app's **Auth** settings, register **exactly**:
   `https://www.sitguru.com/api/integrations/linkedin/callback`
5. After LinkedIn approves access, add `LINKEDIN_CLIENT_ID` (sensitive) and `LINKEDIN_CLIENT_SECRET` (sensitive) to Vercel project `sitguru_main`, target **Production** only. Redeploy `sitguru-main` to activate new environment variables. Do not paste credentials into chat or commit them to GitHub.
6. SitGuru's server-side settings `LINKEDIN_ORGANIZATION_ID` = `146968607`, `LINKEDIN_OAUTH_CALLBACK_URL`, `LINKEDIN_TOKEN_ENCRYPTION_KEY`, and `LINKEDIN_SOCIAL_SYNC_ENABLED` are already provisioned in Vercel Production.
7. Sign in to SitGuru's **Admin HQ** as a founder, open `/admin/growth/social-intelligence?view=social-intelligence`, and click **Connect LinkedIn Company Page**. LinkedIn authorizes `r_organization_social` via 3-legged OAuth, and the server verifies the pinned Company Page before encrypting and storing the member token. Afterwards click **Sync LinkedIn**.

## What is currently enabled
- LinkedIn channel, official public profile link, and the pinned Company Page ID.
- Founder-only connect callback with random, expiring, HTTP-only OAuth state, replay validation, and no token disclosure.
- AES-256-GCM encrypted OAuth access token in the already existing RLS-protected `growth_social_connections` table. Only server-side service-role code accesses the token; browser users see only safe connection status.
- Expiring tokens cause the page to request reauthorization. A refresh token is used only if LinkedIn actually grants one.
- Production-only daily synchronization is enabled **but no LinkedIn request occurs** before a founder authorized the correct page and the token is unexpired.
- Posted official LinkedIn entries can be imported into `growth_social_publications` and appear in all Social Intelligence catalogs. Views, reach, reactions, comments and follower counts are **not fabricated** when analytics endpoints have not been authorized or integrated.
- Manual/previous Facebook, Instagram, TikTok, X, and YouTube functionality is preserved.
- Authorizing LinkedIn does **not** grant SitGuru permission to post to LinkedIn; access is read-only.

## Troubleshooting
- **Connect returns setup required**: LinkedIn Developer app credentials are missing from Vercel Production or authorization encryption key is missing.
- **LinkedIn shows access denied**: Community Management API not approved, `r_organization_social` unavailable in the LinkedIn developer application's Auth tab, or the member lacks Page admin access.
- **OAuth callback fails**: Check exact redirect URL, page admin role, CSRF state/cookies, app client ID/secret, and server logs. Never log authorization codes or access tokens.
- **LinkedIn posts not imported**: Check provider post read permission, token expiry, and correct organization ID. Data reported as unavailable is not zero.
- **Token expires**: Click Connect LinkedIn again. Unless LinkedIn returns a usable refresh token, expiry requires interactive reauthorization.
- If access to `r_organization_social` is not granted yet, maintain manual published links in SitGuru Content Studio without inventing metrics.

Reference: LinkedIn Community Management API docs, 3-legged OAuth code flow, and /rest/posts API documentation.
