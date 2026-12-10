# AI Search Intelligence
Admin: /admin/growth/ai-search-intelligence. Manager: /manager/ai-search-intelligence. Existing growth authorization applies to pages and private API routes.

- First-party recognized search referrals (referrer hostname or recognized UTM), matched Pet Parent signup within 24 hours, and deduplicated session conversion. Known paid tags are excluded; UTM/referrer signals can be spoofed. Data starts after release; no retroactive attribution.
- Crawler signals are sampled per instance from recognized user-agent tokens on public requests. They are not verified crawls, impressions or indexing. Googlebot and Bingbot are not Gemini/Copilot attribution.
- Team logs actual repeatable platform/city/service checks, including observed competitor mentions. Not automated ranking or universal visibility. No fabricated results.
- Google Search Console and Bing Webmaster Tools external links; API credentials/data feeds not configured in this change.
- Public directory coverage uses the prior organic-search PR and genuine published profiles. Empty combinations are recruitment opportunities, not demand estimates.
- Existing analytics_events storage, no schema or access changes. Only aggregate results displayed. No raw referrer URL, query, IP, prompt, or private profile identifier is written by the new collector. Staff observation writer uses existing growth authorization and production host only. Crawler and visit writes are best effort and production-host only. Existing signup workflow remains authoritative; search tracking does not grant rewards.
- Rogue uses aggregate read-only context, existing configured AI model and transparent rule-based fallback.
- Verify npm run typecheck, isolated build, SEO/AI model tests, role-denial checks, desktop/mobile pages, production robots/sitemap, then observe real referrals and test a controlled signup. Source limits: 12,000 events per type per selected period; incomplete datasets suppress totals/rates.

## Integrity
Only HMAC-signed server-written events enter AI search reporting. Existing general analytics endpoints reject the reserved namespace. Existing public INSERT policy is unchanged; forged unsigned rows are ignored. Configure a stable, dedicated `AI_SEARCH_EVENT_SIGNING_SECRET` before the first deployment if desired; otherwise the server derives a domain-separated signing key from the service-role credential. Rotating the signing key without retaining prior keys invalidates old event signatures. The key is never sent to browsers or stored in analytics. Crawler user-agent and referrer signals can still be spoofed and remain labeled as such.
