# Reads & Listens 2.0 — first implementation pass

User-approved December 3, 2026 concept: clean compact heroes and cards, consistent navigation, original URLs and official Plus Jakarta Sans (root font). Primary green #166534, deep green #102417, light green #CFE6D5, navy #0F2744, teal #0D5C3A, action blue #2563EB; purple #7C3AED and lavender #FAF8FF for podcast media. Visual design reference provided by founder; sample mockup publications, episodes and contributor profiles are not approved content.

Ten routes use a common navigation. The hub, podcasts, four category browse pages, three recommendations pages and partner page have updated customer-facing layouts; existing data, editorial workflows, search routes and provider integrations are preserved. The hub and podcast directory use the same validated published-episode projection as the homepage ticker, with Coach T prioritized and explicitly marked Coming soon when no public episode exists. The approved existing founder book selection and Ava's editorial book remain available. Other fixture content is opt-in for local development only.

Phase 2 (not yet implemented): authorized RSS feed storage + scheduled sync, safe fetching and moderation, creator profile/following, creator subscriptions, consent + entitlement management, Express Pay and ledger integration, approval email, complete accessibility and responsive browser QA. Do not publish fictional episode artwork or enable charging/payouts without verified provider capability and full tests.

## Native audio foundation
The shared root player supports explicitly approved public HTTPS audio file URLs already stored in the existing podcast media field, and uses allowlisted provider embeds as a fallback. The 64px native control bar provides actual time, seeking, rewind, play/pause, playback speed, sharing, minimized/expanded details, resume position and supported lock-screen controls. Floating customer controls receive the measured player-height offset. Embedded provider controls cannot be represented as verified playback progress. No feed crawler or private feed import is included; an actual creator-approved audio URL is necessary. Full build, authenticated and responsive browser verification are still required. No money movement or subscription features are enabled.


## Approved homepage layout — December 3, 2026

Preserve the founder-approved desktop and mobile web-app mockups as the homepage acceptance criteria for all future Reads & Listens and Creator Network changes.

- Desktop: existing navigation and pet-care search hero, then the single compact lavender On the Mic strip, then Meet Pet Gurus near you. Do not insert a new desktop PawReport banner between the hero and the ticker.
- Mobile web app: existing navigation and pet-care search hero, compact green PawReport Live shortcut, compact lavender On the Mic strip, then Meet Pet Gurus near you.
- Keep the service selector, ZIP field, See Gurus Near Me, search/booking workflow, existing hero media and local Guru cards unchanged.
- The ticker uses a small microphone icon, On the Mic heading, brief description where space permits, Share Your Podcast and Explore links, and one horizontally swipeable row of rounded show capsules with real artwork. Target roughly 80–100 CSS pixels in height at rest, adapting for accessibility. Long titles may wrap to two lines; allow horizontal scrolling rather than shrinking controls to fit an arbitrary number of capsules.
- Coach T occupies the first position. Use the supplied creator assets once integrated and authorized. Do not create fictional episodes, logos or Guru profiles to fill the strip. Coming Soon is not playable; NEW reflects a recent published episode; LIVE requires a verified live broadcast. Only playable episodes receive the gentle fading purple play affordance, with reduced-motion support.
- Open the shared sticky audio player only on explicit listener selection, without replacing the homepage content or blocking search, navigation or Rogue.
- Full creator profiles, follows, memberships, payment controls, books, videos, and other media belong on the existing Reads & Listens routes and creator profiles, not in expanded homepage sections. Native SitGuru subscriptions only; do not add external payment/subscription buttons.
- Verify desktop and mobile layouts against the supplied visual references during browser QA. The mockup's example shows are illustrative, not approved content.

## Creator entry point
The homepage-first release is separately tracked by PR #348. The larger redesign reuses the same approved red-background avatar and founding creator profile, linked from the homepage, hub, podcasts and Authors & Creators. The profile contains the supplied mission, confirmed social links, organizations and program names; no unverified book titles, event dates, external payment buttons or live subscription claims. Native memberships remain coming soon. General multi-creator onboarding, persisted brand/show relations, following, RSS synchronization and financial systems are still separate work.

## Phase 2 release
Rebased onto deployed homepage 9ab927c. The homepage, root audio player, avatar and booking flow are unchanged. Ten library routes share compact branding, editorial filtering and existing approved picks. Creator profile discovery is connected. Paid memberships, generalized creator accounts, automatic RSS synchronization, and financial infrastructure are not enabled by this release.

## Podcast recruitment topics
Founder-approved additional homepage scope: empty slots in the compact four-card rail are clickable topic invitations labeled Future creator, not fictional shows. Coach T remains first and real published shows replace unused slots. The initial three topic invitations are Pet Wellness, Training & Behavior and Inside the Pack; all 13 short labels appear in the dedicated podcast directory and intake topic selector. Links carry an allowlisted topic slug; the chosen category is submitted using the existing partnership topics field and private message. Existing moderation and spam controls remain. No automated RSS or payment behavior is enabled by these changes.

## Eight-slot homepage carousel
The approved initial order is founding creator, Pet Wellness, Training & Behavior, Inside the Pack, Vet & Health Tips, Cat Life & Care, Pet Nutrition, Rescue & Adoption. Keep all 13 recruitment categories in the directory. Existing intake slug vet-pet-health is preserved. Assign a published show to a slot via an exact existing topic slug or editorial tag podcast-topic:<slug>; never guess a slot from a show title. The first matched show replaces its own category, additional shows append. Retain single-row compact layout, genuine avatar, purple play for supported media only, topic-prefilled applications and existing click tracking. Desktop scroll buttons supplement touch and keyboard scrolling. No schema, payment or deployment-protection changes.
