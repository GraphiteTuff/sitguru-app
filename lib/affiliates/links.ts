export const publisherCampaignPattern = /^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/;

export function normalizePublisherCode(value: string) {
  const normalized = value.trim().toUpperCase();
  return /^SGPUB-[0-9A-F]{24}$/.test(normalized) ? normalized : null;
}

export function publisherReferralUrl(code: string, channel: "link" | "qr" | "email" = "link") {
  const normalized = normalizePublisherCode(code);
  if (!normalized) return null;
  const url = new URL("/r/" + normalized, "https://www.sitguru.com");
  if (channel !== "link") url.searchParams.set("via", channel);
  return url.toString();
}
