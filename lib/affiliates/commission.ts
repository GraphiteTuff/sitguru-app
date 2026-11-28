/** Calculates whole cents from verified, transaction-level inputs. */
export interface AffiliateCommissionInput {
  enabled: boolean;
  agreementActive: boolean;
  attributionVerified: boolean;
  firstCompletedBooking: boolean;
  paymentSettled: boolean;
  refundedOrDisputed: boolean;
  selfReferral: boolean;
  platformRevenueCents: number;
  processingCostCents: number;
  approvedDeductionsCents?: number;
  rateBasisPoints: number;
}

export function calculateAffiliateCommission(input: AffiliateCommissionInput): number {
  const {
    platformRevenueCents,
    processingCostCents,
    approvedDeductionsCents = 0,
    rateBasisPoints,
  } = input;
  const amounts = [platformRevenueCents, processingCostCents, approvedDeductionsCents, rateBasisPoints];
  if (amounts.some((cents) => !Number.isSafeInteger(cents) || cents < 0) || rateBasisPoints > 10_000) {
    throw new RangeError("Invalid commission inputs");
  }

  if (
    input.enabled !== true ||
    input.agreementActive !== true ||
    input.attributionVerified !== true ||
    input.firstCompletedBooking !== true ||
    input.paymentSettled !== true ||
    input.refundedOrDisputed !== false ||
    input.selfReferral !== false
  ) return 0;

  const eligibleCents = BigInt(platformRevenueCents) - BigInt(processingCostCents) - BigInt(approvedDeductionsCents);
  if (eligibleCents <= BigInt(0)) return 0;

  return Number(eligibleCents * BigInt(rateBasisPoints) / BigInt(10_000));
}

/** Proposed terms for review. Signed agreements supply the actual terms. */
export const proposedAffiliateDefaults = Object.freeze({
  publicEnrollmentEnabled: false,
  commissionsEnabled: false,
  automaticPayoutsEnabled: false,
  rateBasisPoints: 2000,
  attributionDays: 30,
  minimumPayoutCents: 2500,
  payoutFrequency: "monthly",
  pilotDays: 90,
});
