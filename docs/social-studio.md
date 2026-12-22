# Member Social Studio

External-facing, free workspace at /social-studio. Independent members can save private content ideas; planned dates are reminders, not a posting queue. Member social connections are separate from @SitGuruOfficial growth analytics.

## TikTok review
Register the exact callback URL in the TikTok Login Kit first:
* Sandbox: https://sitguru-tiktok-staging-jason-graffs-projects.vercel.app/api/social-studio/tiktok/callback
* Production: https://www.sitguru.com/api/social-studio/tiktok/callback

Use the separate staging project and registered sandbox target users. Configure SOCIAL_STUDIO_TIKTOK_ENABLED=true, SOCIAL_STUDIO_TIKTOK_MODE=sandbox, SOCIAL_STUDIO_TIKTOK_CLIENT_KEY, SOCIAL_STUDIO_TIKTOK_CLIENT_SECRET, SOCIAL_STUDIO_TIKTOK_ENCRYPTION_KEY (32 random bytes, base64). Never commit secrets. Direct post additionally requires SOCIAL_STUDIO_TIKTOK_DIRECT_ENABLED=true; sandbox direct posts are SELF_ONLY. Record actual OAuth consent, account metrics, public video listing, inbox draft flow and explicit direct-post workflow. Do not claim a successful result without verifying TikTok's actual account or inbox.

Production remains disabled without SOCIAL_STUDIO_TIKTOK_APPROVED=true and production-specific credentials. Direct public publishing also requires SOCIAL_STUDIO_TIKTOK_DIRECT_AUDITED=true. Confirm the current platform guidelines and approved scopes before enabling these settings. Do not set flags until actual approval is obtained. Uploads accept MP4 up to 3.5 MB to fit Vercel's request body limit. Larger media requires a private-storage/chunked-upload workflow.

Member planner rows and encrypted OAuth credentials are private and accessed only by server routes with verified user identity. Account deletion cascades locally. Unlink in Studio or revoke access from TikTok settings.
