import { deploymentEnvironmentError } from "./preview-policy.mjs";

const branch = process.env.VERCEL_GIT_COMMIT_REF || "unknown";
const environment = process.env.VERCEL_ENV || "unset";
console.log(`Deploy check: ref=${branch} env=${environment}`);

// Allow the isolated TikTok QA deployment to use a feature branch only when
// deployed as Production *inside the dedicated staging Vercel project*.
// This guard is intentionally not relaxed for SitGuru's main Vercel project.
const isTikTokQaStaging =
  process.env.VERCEL_GIT_COMMIT_REF === "feature/tiktok-staging-50mb-drafts-20261201" &&
  process.env.VERCEL_ENV === "production" &&
  process.env.VERCEL_PROJECT_ID === "prj_4qjP5ZSpmdYpDq0vcwlitl5h8VWW" &&
  process.env.SITGURU_ISOLATED_STAGING === "true" &&
  process.env.NEXT_PUBLIC_SUPABASE_URL === "https://ehdvngkqddttcwhjubwu.supabase.co";
if (isTikTokQaStaging) {
  console.log("Approved isolated TikTok QA staging build.");
  process.exit(1);
}

// Do not skip sitguru-main. Vercel labels some of those deployments as preview
// even when they are the production source branch that must ship to www.
if (process.env.VERCEL_GIT_COMMIT_REF === "sitguru-main") {
  console.log("Production source branch may build.");
  process.exit(1);
}

const error = deploymentEnvironmentError(process.env);
console.log(error ? `Deployment skipped: ${error}` : "Approved production deployment may build.");
// Vercel exit 0 skips; exit 1 permits a build.
process.exit(error ? 0 : 1);
