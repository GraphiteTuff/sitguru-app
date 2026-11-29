import { deploymentEnvironmentError } from "./preview-policy.mjs";

const branch = process.env.VERCEL_GIT_COMMIT_REF || "unknown";
const environment = process.env.VERCEL_ENV || "unset";
console.log(`Deploy check: ref=${branch} env=${environment}`);

// Do not skip the production source branch here. Preview deployments of that
// branch still fail in verify-deployment-environment.mjs, so they cannot publish.
if (process.env.VERCEL_GIT_COMMIT_REF === "sitguru-main") {
  console.log("Production source branch may build.");
  process.exit(1);
}

const error = deploymentEnvironmentError(process.env);
console.log(error ? `Deployment skipped: ${error}` : "Approved branch environment may build.");
// Vercel exit 0 skips; exit 1 permits a build.
process.exit(error ? 0 : 1);
