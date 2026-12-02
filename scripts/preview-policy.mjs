// Pure policy shared by Vercel's ignored-build step and its pre-build guard.
// Vercel: exit 0 skips a build; exit 1 allows it. Never reuse for production.
const internshipBranch = "feature/growth-playbook-workspace";
const affiliateBranch = "feature/affiliate-publisher-program";
const communityBranch = "feature/sitguru3-manager-community";
const stagingRef = "ehdvngkqddttcwhjubwu";
const stagingBranches = [internshipBranch, affiliateBranch];

export function previewEnvironmentError(env) {
  if (env.VERCEL_ENV !== "preview") return "This configuration only supports Preview deployments.";
  if (![communityBranch, ...stagingBranches].includes(env.VERCEL_GIT_COMMIT_REF)) return "Preview is restricted to an approved SitGuru feature branch.";
  if (env.SITGURU_ENABLE_SAFE_PREVIEW !== "true") return "Safe Preview has not been explicitly enabled.";
  if (env.SITGURU_ISOLATED_BACKEND !== "true") return "An isolated backend is required.";
  let url;
  try { url = new URL(env.NEXT_PUBLIC_SUPABASE_URL || ""); } catch { return "An isolated Supabase URL is required."; }
  const ref = env.SITGURU_PREVIEW_SUPABASE_REF || "";
  if (stagingBranches.includes(env.VERCEL_GIT_COMMIT_REF) && (ref !== stagingRef ||
    !env.SITGURU_PREVIEW_RELEASE_SHA || env.SITGURU_PREVIEW_RELEASE_SHA !== env.VERCEL_GIT_COMMIT_SHA)) {
    return "Preview requires SitGuru Staging and an explicitly approved release SHA.";
  }
  if (!/^[a-z0-9]{20}$/.test(ref) || ref === "mmtjhxnzuglbyumbsjhs" || url.protocol !== "https:" || url.hostname !== `${ref}.supabase.co` || url.pathname !== "/" || url.username || url.password || url.search) {
    return "Supabase must match the explicitly selected non-production project.";
  }
  if (!(env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || !env.SUPABASE_SERVICE_ROLE_KEY) return "Isolated Supabase public and service credentials are required.";
  if (Object.entries(env).some(([key,value]) => key !== 'NEXT_PUBLIC_SUPABASE_URL' && typeof value === 'string' && value.includes('mmtjhxnzuglbyumbsjhs.supabase.co'))) return "Remove production Supabase aliases from Preview.";
  // Existing integrations stay intact. Preview receives no outbound credentials.
  const credential = Object.entries(env).find(([key, value]) => value && (
    /^(RESEND_|SENDGRID_|TWILIO_|MICROSOFT_|MS_GRAPH_|AZURE_|STRIPE_|PAYPAL_|PLAID_|SMTP_|OUTLOOK_|TEAMS_WEBHOOK|SLACK_WEBHOOK|QUICKBOOKS_|WAVE_|ACCOUNTING_|GOOGLE_|GEOCOD|MAPBOX_|NEXT_PUBLIC_GOOGLE_|NEXT_PUBLIC_MAPBOX_|NEXT_PUBLIC_STRIPE_|NEXT_PUBLIC_PAYPAL_)/.test(key) ||
    /^(SITGURU_).*(WEBHOOK|TOKEN|SECRET)/.test(key) ||
    /^(DATABASE_URL|DIRECT_URL|SUPABASE_DB_URL|CRON_SECRET|SUPABASE_ACCESS_TOKEN)$/.test(key) ||
    /(?:API_KEY|AUTH_TOKEN|CLIENT_SECRET|REFRESH_TOKEN|ACCESS_TOKEN|PRIVATE_KEY|SECRET_KEY|SMTP_PASSWORD)$/.test(key)
  ));
  if (credential) return "Remove outbound integration credentials from the isolated Preview project.";
  return null;
}

// Vercel builds the production source branch as both Production and Preview.
// Feature branches always require the isolated Preview configuration.
export function deploymentEnvironmentError(env) {
  // Staging-only TikTok QA pilot. This permits a pinned feature branch to
  // build as Production inside the dedicated staging project, never sitguru_main.
  if (
    env.VERCEL_GIT_COMMIT_REF === "feature/tiktok-staging-50mb-drafts-20261201" &&
    env.VERCEL_ENV === "production" &&
    env.VERCEL_PROJECT_ID === "prj_4qjP5ZSpmdYpDq0vcwlitl5h8VWW" &&
    env.SITGURU_ISOLATED_STAGING === "true" &&
    env.NEXT_PUBLIC_SUPABASE_URL === "https://ehdvngkqddttcwhjubwu.supabase.co"
  ) return null;
  if (env.VERCEL_GIT_COMMIT_REF === "sitguru-main" && (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview")) return null;
  if (stagingBranches.includes(env.VERCEL_GIT_COMMIT_REF)) return previewEnvironmentError(env);
  return "Only the production source branch or an isolated feature Preview can build.";
}
