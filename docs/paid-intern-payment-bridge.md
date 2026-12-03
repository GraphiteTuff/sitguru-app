# Paid intern payment bridge

The intern timekeeper is the source of worked hours. The existing staff payment ledger is the source of payable/approved/paid status. Payment snapshots retain the source UUID; submission, approval, return and confirmed bank reconciliation are separate operations. No migration seeds or approves real worker payments.

## Release sequence
1. On isolated staging, verify the Timekeeper schema and staff atomic finance RPCs exist. Staging baseline was restored on 2026-12-03 using only schema/category data; no production employee records were copied.
2. Apply `20261203041627_paid_intern_payment_bridge.sql` before activating the app.
3. Verify service-role-only execution, RLS on Timekeeper, positive effective rates, submitted/returned/approved transitions, exact rounding, duplicate exclusion, historical periods, no self-approval and rollback on invalid input.
4. Run the repository typecheck/build and existing intern and staff workflow tests. Exercise both own-account and HR accounts in an isolated preview (including paid/unpaid interns, timer correction and notification/authorization paths).
5. Deploy only to sitguru-main after checks. Apply the versioned migration to production before publishing the app.

## Operator steps
Confirm applicable classification with authorized HR review in Admin HQ > HR > Onboarding; use compliant employee payroll rather than this contractor ACH workflow if classification is employee. Keep academic internship start separate from compensable work dates. Intern opens My Hours > My Payments & Hours, fixes unfinished timers, verifies actual dates/hours and submits each weekly period. HR opens their workspace or Hours & Payments, reviews the submitted snapshot, requests corrections or approves. Record ACH confirmation only after the actual bank transfer has completed.

## Notes
Payment submission does not change academic status. A submitted snapshot is frozen; changes or late work after submission require reconciliation before additional payment, not resubmission of a paid period. The new flow uses the current staff ledger; no automatic transfer or classification is performed.
