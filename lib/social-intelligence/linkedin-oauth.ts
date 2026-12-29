/**
 * Server-only LinkedIn Community Management OAuth connection.
 * The founder authorizes exactly SitGuru's pinned Company Page. LinkedIn tokens
 * never appear in browser props, URLs, GitHub, logs, or NEXT_PUBLIC variables.
 */
import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fetchLinkedInOrganizationPosts } from "./linkedin-posts";
import { linkedinReviewEnabled, REVIEW_CALLBACK, REVIEW_URL } from "./linkedin-review-guard";

const AUTHORIZE_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const CALLBACK_URL = "https://www.sitguru.com/api/integrations/linkedin/callback";
const requestedLinkedInScopes = (includeAnalytics = process.env.LINKEDIN_ANALYTICS_SYNC_ENABLED === "true"): readonly string[] =>
  includeAnalytics ? ["r_organization_social", "rw_organization_admin"] : ["r_organization_social"];
const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000;

export type LinkedInConfig = {
  clientId: string;
  clientSecret: string;
  organizationId: string;
  redirectUri: string;
  encryptionKey: Buffer;
  environment: "production" | "staging";
};
export type LinkedInCredentials = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string;
  scopes: string[];
  organizationId: string;
};
type TokenResponse = {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_in?: unknown;
  scope?: unknown;
};

function required(value: string | undefined, key: string) {
  if (!value?.trim()) throw new Error("Missing LinkedIn integration setting: " + key + ".");
  return value.trim();
}

export function isLinkedInOAuthConfigured() {
  return Boolean(
    process.env.LINKEDIN_CLIENT_ID?.trim() &&
    process.env.LINKEDIN_CLIENT_SECRET?.trim() &&
    process.env.LINKEDIN_TOKEN_ENCRYPTION_KEY?.trim() &&
    process.env.LINKEDIN_ORGANIZATION_ID?.trim() &&
    (process.env.SITGURU_ISOLATED_STAGING !== "true" || linkedinReviewEnabled())
  );
}
export function getLinkedInConfig(): LinkedInConfig {
  const staging = process.env.SITGURU_ISOLATED_STAGING === "true";
  if (staging && !linkedinReviewEnabled()) throw new Error("LinkedIn review is not enabled in this isolated staging project.");
  const expectedCallback = staging ? REVIEW_CALLBACK : CALLBACK_URL;
  const organizationId = required(process.env.LINKEDIN_ORGANIZATION_ID, "LINKEDIN_ORGANIZATION_ID");
  // Never let an arbitrary Page be connected by supplying a different env ID.
  if (organizationId !== "146968607") throw new Error("Only SitGuru's verified LinkedIn Company Page may connect.");
  const configuredCallback = (process.env.LINKEDIN_OAUTH_CALLBACK_URL || (staging ? "" : CALLBACK_URL)).trim();
  if (configuredCallback !== expectedCallback) throw new Error("LinkedIn redirect URI must match the pinned environment.");
  const encryptionKey = Buffer.from(required(process.env.LINKEDIN_TOKEN_ENCRYPTION_KEY, "LINKEDIN_TOKEN_ENCRYPTION_KEY"), "base64");
  if (encryptionKey.length !== 32) throw new Error("LinkedIn encryption key must be 32 secure random bytes in base64.");
  return {
    clientId: required(process.env.LINKEDIN_CLIENT_ID, "LINKEDIN_CLIENT_ID"),
    clientSecret: required(process.env.LINKEDIN_CLIENT_SECRET, "LINKEDIN_CLIENT_SECRET"),
    redirectUri: expectedCallback,
    environment: staging ? "staging" : "production",
    organizationId,
    encryptionKey,
  };
}
export function makeLinkedInAuthorizeUrl(config: Pick<LinkedInConfig, "clientId" | "redirectUri">, state: string, includeAnalytics = process.env.LINKEDIN_ANALYTICS_SYNC_ENABLED === "true") {
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(state)) throw new Error("Invalid OAuth state.");
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", requestedLinkedInScopes(includeAnalytics).join(" "));
  return url.toString();
}
export function makeLinkedInState() {
  return randomBytes(32).toString("base64url");
}
export function equalLinkedInState(expected: string, received: string) {
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(expected) || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function sealLinkedInCredentials(bundle: LinkedInCredentials, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const payload = Buffer.concat([cipher.update(JSON.stringify(bundle), "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), payload.toString("base64url")].join(".");
}
export function unsealLinkedInCredentials(value: string, key: Buffer): LinkedInCredentials {
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("Invalid LinkedIn credential envelope.");
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid LinkedIn credential envelope.");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(Buffer.from(parts[3], "base64url")), decipher.final()]).toString("utf8");
  const bundle = JSON.parse(json) as LinkedInCredentials;
  if (!bundle.accessToken || !bundle.organizationId || !Array.isArray(bundle.scopes) || !Number.isFinite(Date.parse(bundle.expiresAt))) {
    throw new Error("Invalid stored LinkedIn authorization.");
  }
  return bundle;
}
async function requestLinkedInToken(config: LinkedInConfig, fields: URLSearchParams, requestedScopes: readonly string[] = requestedLinkedInScopes()): Promise<LinkedInCredentials> {
  fields.set("client_id", config.clientId);
  fields.set("client_secret", config.clientSecret);
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: fields,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  // Never return/log provider error bodies: they can contain tokens or codes.
  if (!response.ok) throw new Error("LinkedIn authorization failed (HTTP " + response.status + ").");
  const payload = await response.json() as TokenResponse;
  if (typeof payload.access_token !== "string" || !payload.access_token ||
      typeof payload.expires_in !== "number" || payload.expires_in < 60 ||
      payload.expires_in * 1000 > MAX_AGE_MS * 3) {
    throw new Error("LinkedIn did not return a valid expiring member token.");
  }
  const scopes = typeof payload.scope === "string"
    ? payload.scope.split(/[\s,]+/).filter(Boolean) : [...requestedScopes];
  if (!scopes.includes("r_organization_social")) throw new Error("LinkedIn did not grant organization post read access.");
  return {
    accessToken: payload.access_token,
    refreshToken: typeof payload.refresh_token === "string" ? payload.refresh_token : null,
    expiresAt: new Date(Date.now() + payload.expires_in * 1000).toISOString(),
    scopes,
    organizationId: config.organizationId,
  };
}
async function saveLinkedInCredentials(config: LinkedInConfig, bundle: LinkedInCredentials) {
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from("growth_social_connections").upsert({
    platform: "linkedin",
    status: "connected",
    account_label: "SitGuru LinkedIn",
    token_ciphertext: sealLinkedInCredentials(bundle, config.encryptionKey),
    token_expires_at: bundle.expiresAt,
    scopes: bundle.scopes,
    last_synced_at: now,
    error_message: null,
    metadata: { environment: config.environment, organization_id: config.organizationId },
    updated_at: now,
  }, { onConflict: "platform" });
  if (error) throw new Error("Could not securely store LinkedIn organization authorization.");
}
export async function connectLinkedInCode(code: string) {
  const config = getLinkedInConfig();
  if (code.length < 4 || code.length > 4096) throw new Error("Invalid LinkedIn authorization code.");
  const bundle = await requestLinkedInToken(config, new URLSearchParams({
    grant_type: "authorization_code", code, redirect_uri: config.redirectUri,
  }));
  // Check actual organization access BEFORE persisting any OAuth credential.
  await fetchLinkedInOrganizationPosts(config.organizationId, bundle.accessToken);
  await saveLinkedInCredentials(config, bundle);
  return { organizationId: config.organizationId, expiresAt: bundle.expiresAt };
}
export async function getAuthorizedLinkedInToken(): Promise<string> {
  const config = getLinkedInConfig();
  const { data, error } = await supabaseAdmin.from("growth_social_connections")
    .select("status,token_ciphertext,token_expires_at,metadata")
    .eq("platform", "linkedin").maybeSingle();
  if (error || !data?.token_ciphertext || data.status !== "connected") {
    throw new Error("LinkedIn has not been authorized by the SitGuru owner.");
  }
  const metadata = data.metadata as { environment?: string; organization_id?: string } | null;
  if (metadata?.environment !== config.environment || metadata.organization_id !== config.organizationId) {
    throw new Error("LinkedIn organization authorization does not match SitGuru.");
  }
  const bundle = unsealLinkedInCredentials(data.token_ciphertext, config.encryptionKey);
  if (bundle.organizationId !== config.organizationId) throw new Error("LinkedIn account mismatch.");
  if (Date.parse(bundle.expiresAt) <= Date.now() + 5 * 60 * 1000) {
    if (!bundle.refreshToken) throw new Error("LinkedIn authorization expired. Reconnect SitGuru LinkedIn.");
    const updated = await requestLinkedInToken(config, new URLSearchParams({
      grant_type: "refresh_token", refresh_token: bundle.refreshToken,
    }), bundle.scopes);
    await fetchLinkedInOrganizationPosts(config.organizationId, updated.accessToken);
    await saveLinkedInCredentials(config, updated);
    return updated.accessToken;
  }
  return bundle.accessToken;
}

/** Callback and error redirects never send a staging user to production. */
export function getLinkedInDestination(): string {
  return process.env.SITGURU_ISOLATED_STAGING === "true" ? REVIEW_URL : "https://www.sitguru.com/admin/growth/social-intelligence?view=social-intelligence";
}
