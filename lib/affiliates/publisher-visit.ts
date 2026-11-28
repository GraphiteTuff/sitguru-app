import "server-only";

import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { cookies, headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizePublisherCode } from "./links";
import { hashPublisherClaim, publisherClaimCookie } from "./signup-attribution";

function trackingKey() {
  const value = process.env.AFFILIATE_REFERRAL_HASH_KEY?.trim();
  return value && value.length >= 32 ? value : null;
}

export function publisherTrackingConfigured() {
  return trackingKey() !== null;
}

export async function resolvePublisherVisit(code: string) {
  const normalized = normalizePublisherCode(code);
  if (!normalized || !publisherTrackingConfigured()) return null;
  const { data, error } = await supabaseAdmin.rpc("resolve_affiliate_publisher_link", {
    publisher_code: normalized,
  }).maybeSingle<{ display_name: string }>();
  if (error) {
    console.warn("[publisher link] lookup failed", error.code);
    return null;
  }
  return data;
}

export async function recordPublisherVisit(code: string, channel: "link" | "qr" | "email") {
  const normalized = normalizePublisherCode(code);
  const key = trackingKey();
  if (!normalized || !key) return;

  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()]);
  const ip = (requestHeaders.get("x-vercel-forwarded-for") ??
    (process.env.NODE_ENV === "production" ? "" : "127.0.0.1")).split(",")[0].trim();
  if (!isIP(ip)) return;

  const day = new Date().toISOString().slice(0, 10);
  const fingerprint = createHmac("sha256", key).update([day, normalized, ip].join("|")).digest("hex");
  const priorClaim = cookieStore.get(publisherClaimCookie)?.value;
  const token = priorClaim && /^[a-f0-9]{64}$/.test(priorClaim) ? null : randomBytes(32).toString("hex");
  const { data, error } = await supabaseAdmin.rpc("record_affiliate_publisher_visit", {
    publisher_code: normalized,
    channel,
    fingerprint,
    claim_hash: token ? hashPublisherClaim(token) : null,
  });
  if (error) {
    console.warn("[publisher link] recording failed", error.code);
    return;
  }
  if (typeof data === "number" && Number.isInteger(data) && data >= 1 && data <= 365 && token) {
    cookieStore.set(publisherClaimCookie, token, {
      path: "/", secure: process.env.NODE_ENV === "production", sameSite: "lax",
      httpOnly: true, maxAge: data * 24 * 60 * 60,
    });
  }
}
