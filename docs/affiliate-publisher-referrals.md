# Affiliate publisher referral links

Approved publisher accounts can create campaign links after the verified account owner accepts the latest agreement and authorized staff activate the account. An authorized administrator can pause the account immediately. Activation and pausing do not change the program controls.

Campaigns reuse the existing `referral_codes` registry and `referral_clicks` event table. An inactive registry entry reserves each opaque publisher code and keeps it outside the member referral and rewards flows. The publisher landing page resolves that entry only when referral tracking is enabled and the publisher remains eligible. Visitors choose whether to record a referral visit before continuing to Find Care.

Publisher visit recording requires `AFFILIATE_REFERRAL_HASH_KEY`. Set a random secret of at least 32 characters in the isolated deployment's server environment. Vercel's forwarding header supplies the visitor IP, which is used to compute a campaign-specific and date-specific keyed fingerprint. The visit row stores the fingerprint, campaign, and channel. The dashboard reports consented visits and QR visits over 30 days. Those figures measure visits, including return visits outside the short deduplication window.

## Attribution precedence for the booking integration

1. Preserve an existing valid customer referral or historical reward obligation. If existing systems disagree, retain their records and send the conflict to review.
2. Give a valid customer-entered legacy referral priority during new account setup. Invalid codes and existing accounts cannot claim a publisher commission.
3. In the absence of a valid existing or explicit referral, use the first eligible consented publisher visit within the applicable signed agreement window. Bind it to the verified new Pet Parent account in a transaction and preserve the agreement version. Use the visit ID to break ties with the same timestamp.
4. Check that the new customer and resulting booking have at most one compensable acquisition claim across programs. Use payment and completed booking records for qualification and retain append-only adjustments for refunds and reversals.

The publisher landing page records a consented visit and keeps a first-party, HTTP-only claim cookie for the signed agreement window. Verified new Pet Parent signup paths can redeem that claim once into the existing conversion table. The conversion references the visit and the agreement. Unknown, expired, paused, previously attributed, and self-referral claims do not become publisher conversions.

## Finance review and activation

Booking reconciliation in Admin HQ previews a completed, attributed booking. It requires one paid booking payment backed by either a settled Stripe processing record or a verified PayPal capture with matching gross and net amounts. Ambiguous first bookings, refunds, disputes, and existing compensation require review.

Finance can post one pending commission per booking and signup conversion. Posting snapshots the agreement, source payment, Marketplace Support, processing cost, and integer-cents amount. The shared commission register and financial ledger record the liability. The agreement hold starts at posting and must elapse before approval. An unresolved partial refund or dispute puts the commission on hold and cancels an unpaid batch. A documented full refund or full chargeback adds a reversal. For a paid commission, the reversal records a recoverable amount and keeps the original payment record.

Finance approves eligible monthly batches in the existing partner payout register after the signed minimum is reached. A second reviewer records the exact amount and reference from a confirmed transfer through an authorized workflow. This action never moves money. Automatic payouts remain disabled. If a transfer and refund cross in flight, Finance must reconcile the transfer and reversal as an exception before issuing another payment.

## Release checks

The legacy `/partners/affiliates` and `/affiliate-program` URLs show the closed-applications page while public visibility is off. When visibility is on, both forward to `/affiliates`. Only enabled enrollment exposes the application links in the Partner Network. The general partnership inquiry and the publisher application have separate forms and submission paths.

Profile roles do not grant HQ or Finance access. The 13 legacy admin profiles reviewed for this release had no matching Auth user by ID or email and no staff approval history. The verified owner accounts and Ava's active Growth assignment are available for staff verification.

SitGuru Staging (`ehdvngkqddttcwhjubwu`) has a schema-only baseline for the shared affiliate, referral and Finance tables. Apply the program migrations there in order and run the rollback-only tests in `supabase/tests`. The staging baseline limits access to the server role and contains no copied production records or legacy integration automation.

The protected affiliate Preview requires branch-scoped staging Supabase credentials, `SITGURU_ENABLE_SAFE_PREVIEW=true`, `SITGURU_ISOLATED_BACKEND=true`, `SITGURU_PREVIEW_SUPABASE_REF=ehdvngkqddttcwhjubwu`, and `SITGURU_PREVIEW_RELEASE_SHA` set to the approved commit. Provision the staging publishable and service-role credentials directly in Vercel and keep payment and notification credentials out of Preview.

Run the migrations and end-to-end checks in a production-shaped isolated environment. Verify staff assignments, authorized publisher and customer signup, Stripe and PayPal events, refunds, and an approved synthetic payout. Apply this release with public enrollment, tracking, accrual, and payouts disabled. After approval, authorized staff can enable public enrollment separately. A Super Admin can enable referral tracking, then accrual, then manual payout processing in Program controls. Configure the server tracking key before enabling tracking.
