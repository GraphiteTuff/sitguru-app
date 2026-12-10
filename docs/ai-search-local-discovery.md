# Organic search discovery
- Explicit OAI-SearchBot policy mirrors wildcard crawl boundaries; GPTBot policy unchanged.
- Local discovery at /pet-care with city/service pages. No geographic coverage or pricing claims without published data. Empty pages noindex; sitemap lists only populated pages.
- Guru URLs use a safe persisted slug, genuine public listing and location. Demo, blocked and incomplete records are excluded; private/owner-only views stay noindex.
- Existing public search data/visibility pipeline is reused; no database schema, auth, RLS or service permissions changes.
- Verify after deployment: robots.txt, sitemap.xml, /pet-care, populated/empty service location page metadata, public and demo Guru metadata. Test anonymous visits and avoid indexing any sensitive fields.
- Suggested checks: npx tsx --test lib/seo/local-care.test.ts; npx tsc --noEmit; npm run build.
