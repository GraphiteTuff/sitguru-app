type JsonObject = Record<string, unknown>;

function object(value: unknown): JsonObject | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : null;
}

function usdCents(value: unknown) {
  const record = object(value);
  const amount = record?.value;
  if (record?.currency_code !== "USD" || typeof amount !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fractional = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fractional.padEnd(2, "0"));
}

/** Use only with a PayPal capture from a verified provider response. */
export function readPayPalCaptureCost(resource: unknown, expectedCaptureId: string, expectedCents: number) {
  const capture = object(resource);
  if (!expectedCaptureId || capture?.id !== expectedCaptureId || capture.status !== "COMPLETED") return null;
  const breakdown = object(capture.seller_receivable_breakdown);
  const amount = usdCents(capture.amount);
  const gross = usdCents(breakdown?.gross_amount);
  const fee = usdCents(breakdown?.paypal_fee);
  const net = usdCents(breakdown?.net_amount);
  if (amount === null || gross === null || fee === null || net === null || amount <= 0 ||
      amount !== expectedCents || gross !== amount || fee > gross || net !== gross - fee) return null;
  return {
    capture_id: expectedCaptureId,
    currency: "usd",
    gross_cents: gross,
    processing_cost_cents: fee,
    net_cents: net,
  };
}
