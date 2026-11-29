import { deploymentEnvironmentError } from "./preview-policy.mjs";

const branch = process.env.VERCEL_GIT_COMMIT_REF || "unknown";
const environment = process.env.VERCEL_ENV || "unset";
console.log(`Deploy check: ref=${branch} env=${environment}`);

const error = deploymentEnvironmentError(process.env);
console.log(error ? `Deployment skipped: ${error}` : "Approved production deployment may build.");
// Vercel exit 0 skips; exit 1 permits a build.
process.exit(error ? 0 : 1);
