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

Booking reconciliation in Admin HQ can preview payment evidence for a completed, attributed booking. The preview requires one matching paid booking payment and either a settled Stripe processing record or verified PayPal capture evidence with a matching gross and net amount. Ambiguous first bookings, refunds, disputes, and existing commission records require review. Ledger posting, refund allocation, and payout settlement remain pending. Keep the production enrollment, referral tracking, accrual, and payout controls disabled through those release checks.
