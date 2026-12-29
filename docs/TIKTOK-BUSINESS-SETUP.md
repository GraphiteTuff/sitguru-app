# SitGuru TikTok Business Accounts API (preparation)

This read-only provider client is independent of the existing TikTok Login Kit/Display API and sandbox. It makes no requests on import and is not wired to a route or scheduled job. The app review remains pending; tests use synthetic responses only.

## Activate only after approval

1. In TikTok for Business Developers > My Apps > SitGuru Social Intelligence, verify the app is approved and the TikTok Accounts permissions are approved: basic account information, account insights, and account media. The account holder authorization URL is under App Detail > Basic Information. Confirm actual granted scopes and URL shape against the approved app.
2. Add the app ID and secret as dedicated encrypted server environment variables in the production Vercel project, and a separate 32-byte random encryption key. Never paste secrets into chat, GitHub or URLs. Configure the exact account-holder redirect URI: `https://www.sitguru.com/api/integrations/tiktok-business/callback`.
3. Implement a founder-only start and callback route with a short-lived, secure HttpOnly state cookie, timing-safe state check, no-store responses, and sanitized redirects; validate provider-supplied code parameter against the current Accounts API documentation. Use the portal's **account holder** URL, not advertiser authorization. Verify the returned profile is @sitguruofficial; pin the app-scoped open_id (not the Business Center account ID). Encrypt tokens at rest in a separate service-role-only table; never overwrite the legacy TikTok credential. Serialize refreshes and account authorization; recheck the identity with every sync.
4. Integrate the verified provider output with the existing Social Intelligence post and follower snapshot persistence; label the source TikTok Business Accounts API, retain nulls for unavailable metrics, keep sandbox and paid content out of official organic reporting, cap refreshes, and exclude usage from automatic X calls. Run TypeScript checks, isolated staging and live owner-authorized smoke tests before enabling.
5. Keep publishing, direct messages, comments, ads and write permissions disabled in the API until separately granted and tested. Business Center roles do not by themselves authorize an application to act.

## Test

Run `npx tsx --test lib/tiktok/business-accounts.test.ts`. Fixtures cover precise redirect binding, token exchange, missing scopes, rotation/account substitution, wrong account, bounded organic post imports, missing metrics, and sanitized errors.

Provider contract references:
- https://business-api.tiktok.com/portal/docs/accounts-api-faqs/v1.3
- https://business-api.tiktok.com/portal/docs/authenticate-tiktok-social-mcp-server-requests-with-an-api-access-token-in-a-custom-agent/v1.3
- https://business-api.tiktok.com/portal/docs/available-tools-in-tiktok-social-mcp-server/v1.3

Do not enable this preparation branch in production until an approved app and the remaining integration steps have been verified.
