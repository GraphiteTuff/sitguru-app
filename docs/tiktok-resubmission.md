# TikTok for Developers resubmission pack

This pack is for Jason. Do not submit the TikTok review from an agent. Do not set `SOCIAL_STUDIO_TIKTOK_APPROVED` or invent credentials. Production TikTok stays gated until TikTok actually approves the app.

## Why the last review failed

TikTok rejected **SitGuru Social Analytics** as an internal tool for `@sitguruofficial`, and the demo did not show member OAuth or the requested scopes.

The member product is **Social Studio** at `/social-studio`. Each signed-in SitGuru member connects **their own** TikTok account. Official brand analytics stay on the founder-only `/api/integrations/tiktok/start` flow and must not appear in the resubmission demo.

## App name

The current portal name **SitGuru Social Analytics** describes an internal analytics tool. Rename the TikTok app to **SitGuru** so it matches the public website `https://www.sitguru.com`.

## Products and scopes

Keep only scopes the demo will show. Remove unused scopes rather than leaving them undemonstrated.

| Scope | Product | Social Studio use |
| --- | --- | --- |
| `user.info.basic` | Login Kit | Show the connected member’s display name |
| `user.info.stats` | Login Kit / user info | Show follower, like, following, and video counts when TikTok returns them |
| `video.list` | **Display API** | List the member’s public videos |
| `video.upload` | Content Posting API | Send an original MP4 to the member’s TikTok inbox as a draft |
| `video.publish` | Content Posting API | Direct-post only with explicit consent and commercial disclosure |

The founder previously listed **Login Kit** and **Content Posting API**. `video.list` is a Display API scope. **Add Display API** if `video.list` stays requested. If Display API cannot be added, remove `video.list` from the review instead of leaving it undemonstrated.

`user.info.stats` must also be selected if the demo shows follower or like counts.

## Required URLs

Website URL (must match the demo domain):

- Production: `https://www.sitguru.com`
- Social Studio: `https://www.sitguru.com/social-studio`
- Privacy Policy: `https://www.sitguru.com/privacy`
- Terms of Service: `https://www.sitguru.com/terms`

Privacy and Terms are linked in the public footer and on `/social-studio` without opening a menu.

Redirect URIs to register on Login Kit:

- Sandbox / isolated staging: `https://sitguru-tiktok-staging-jason-graffs-projects.vercel.app/api/social-studio/tiktok/callback`
- Production: `https://www.sitguru.com/api/social-studio/tiktok/callback`

Do **not** use the founder callback `/api/integrations/tiktok/callback` for this member review.

First-time approval requires a **sandbox** demo. The demo domain must match the website URL registered on the app. Record the sandbox demo on the isolated staging host after that host is the registered website URL, or register the production website only after `/social-studio` is live there.

## Revised app review explanation (under 1000 characters)

```
SitGuru Social Studio is a free public product at https://www.sitguru.com/social-studio for independent members: Pet Gurus, creators, partners, ambassadors, and pet parents. Each signed-in member connects their own TikTok account through Login Kit. Member connections are separate from SitGuru’s official @sitguruofficial brand analytics.

Members can view their own profile and stats, list public videos, upload original videos to their TikTok inbox, and direct-post only with explicit consent and TikTok commercial-content disclosure. Production TikTok access stays off until this app is approved.

Privacy: https://www.sitguru.com/privacy
Terms: https://www.sitguru.com/terms
```

## Sandbox demo shot list

Record one continuous screen capture. Do not cut away from the TikTok consent screen. Use a registered sandbox target user, not `@sitguruofficial`.

1. Open the registered website URL and go to `/social-studio` while signed out. Show the product description, audience, Privacy Policy, and Terms of Service.
2. Sign in as a SitGuru member (Guru, creator, partner, ambassador, or pet parent).
3. Open `/social-studio` again. Show Privacy and Terms still visible.
4. Click **Connect TikTok**. Show the real TikTok OAuth consent screen, including every requested scope.
5. Approve consent and return to Social Studio.
6. `user.info.basic`: show the connected display name.
7. `user.info.stats`: show follower, like, following, and video counts from TikTok. If a metric is unavailable, leave it unavailable. Do not invent numbers.
8. `video.list`: show the member’s public videos, or the empty state returned by TikTok.
9. `video.upload`: choose an original MP4, confirm consent, send it to the TikTok inbox, then open TikTok and show the draft.
10. `video.publish` (only if this scope stays requested): switch to Direct post, select privacy (`SELF_ONLY` in sandbox), leave commercial disclosure off or complete Your brand / Branded content, confirm Music Usage Confirmation / Branded Content Policy text, post, and show TikTok’s processing result.
11. Disconnect TikTok from Social Studio.

If a scope cannot be demonstrated, remove it from the portal before resubmitting.

## What Jason must click in the developer portal

1. Open the TikTok for Developers app currently named **SitGuru Social Analytics**.
2. Rename the app to **SitGuru**.
3. Set the website URL to the same domain used in the demo video.
4. Confirm Privacy Policy `https://www.sitguru.com/privacy` and Terms `https://www.sitguru.com/terms`.
5. Add **Display API** if `video.list` remains requested.
6. Keep Login Kit and Content Posting API only for the scopes the demo shows.
7. Remove any unused scopes.
8. Register the member redirect URI for the demo environment. Keep the founder callback separate.
9. Add sandbox target users who are SitGuru members, not only the official brand account.
10. Paste the revised explanation above.
11. Upload the sandbox screen recording that shows OAuth and each remaining scope.
12. Submit for review only after `/social-studio` is reachable on the registered website URL.

Do not enable production flags until TikTok approval is actually granted:

- `SOCIAL_STUDIO_TIKTOK_APPROVED=true`
- production `SOCIAL_STUDIO_TIKTOK_CLIENT_KEY` / `SOCIAL_STUDIO_TIKTOK_CLIENT_SECRET` / `SOCIAL_STUDIO_TIKTOK_ENCRYPTION_KEY`
- `SOCIAL_STUDIO_TIKTOK_DIRECT_AUDITED=true` only after Direct Post audit

Sandbox still needs `SOCIAL_STUDIO_TIKTOK_ENABLED=true`, `SOCIAL_STUDIO_TIKTOK_MODE=sandbox`, `SITGURU_ISOLATED_STAGING=true`, and sandbox credentials. Direct post in sandbox also needs `SOCIAL_STUDIO_TIKTOK_DIRECT_ENABLED=true` and stays `SELF_ONLY`.

## Other networks (status only)

- Facebook and Instagram already import for official analytics.
- X paid API stays off until founder budget approval.
- YouTube has no verified Data/Analytics connector.
- LinkedIn waits for Community Management API approval and founder OAuth for Company Page 146968607.

Do not fake connections or seed fictional analytics.
