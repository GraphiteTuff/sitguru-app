/** Daily X budget guard; enable only after the founder verifies the provider spend cap. */
export const X_DAILY_POST_LIMIT = 10;
export const X_DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;

export function xDailyEnabled(env: Record<string, string | undefined> = process.env) {
  return env.X_DAILY_ANALYTICS_ENABLED === "true"
    && env.X_SOCIAL_SYNC_ENABLED === "true"
    && env.X_OAUTH_MODE === "production"
    && env.VERCEL_ENV === "production"
    && env.SITGURU_ISOLATED_STAGING !== "true";
}

/** Fail closed on an invalid or future attempt time. Failed runs consume the daily slot too. */
export function xDailyDue(lastAttempt: string | null, now = Date.now()) {
  if (lastAttempt === null) return true;
  const last = Date.parse(lastAttempt);
  return Number.isFinite(last) && now - last >= X_DAILY_INTERVAL_MS;
}
