/**
 * Review access is for the dedicated staging project and isolated database only.
 * Never forward production secrets or grant reviewers Supabase/admin authority.
 */
import { createHash, timingSafeEqual } from "node:crypto";
export const REVIEW_ORIGIN = "https://sitguru-tiktok-staging-jason-graffs-projects.vercel.app";
export const REVIEW_CALLBACK = REVIEW_ORIGIN + "/api/integrations/linkedin/callback";
export const REVIEW_URL = REVIEW_ORIGIN + "/linkedin-review";
export const REVIEW_USERNAME = "linkedin-reviewer";
const STAGE_DB = "https://ehdvngkqddttcwhjubwu.supabase.co";
type Env = Record<string, string | undefined>;
export function linkedinReviewEnabled(env: Env = process.env, now = Date.now()): boolean {
  const expiry = Date.parse(env.LINKEDIN_REVIEW_EXPIRES_AT || "");
  return env.SITGURU_ISOLATED_STAGING === "true" && env.LINKEDIN_REVIEW_ENABLED === "true" &&
    env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") === STAGE_DB &&
    Number.isFinite(expiry) && expiry > now;
}
function digest(s: string) { return createHash("sha256").update(s).digest(); }
export function validReviewerAuthorization(authorization: string | null, env: Env = process.env, now = Date.now()): boolean {
  if (!linkedinReviewEnabled(env, now)) return false;
  const password = env.LINKEDIN_REVIEW_PASSWORD || "";
  if (password.length < 24 || !authorization || authorization.length > 2048 || !authorization.startsWith("Basic ")) return false;
  try {
    const supplied = Buffer.from(authorization.slice(6), "base64").toString("utf8");
    return timingSafeEqual(digest(supplied), digest(REVIEW_USERNAME + ":" + password));
  } catch { return false; }
}
export function escapeReview(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || ""));
}
export function reviewMetric(value: unknown): string {
  if (value == null || value === "") return "Unavailable";
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "Unavailable";
}
