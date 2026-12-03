import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { previewEnvironmentError, deploymentEnvironmentError } from "./preview-policy.mjs";
const safe = {
  VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature/sitguru3-manager-community",
  SITGURU_ENABLE_SAFE_PREVIEW: "true", SITGURU_ISOLATED_BACKEND: "true",
  SITGURU_PREVIEW_SUPABASE_REF: "abcdefghijklmnopqrst",
  NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "isolated-test-key", SUPABASE_SERVICE_ROLE_KEY: "isolated-test-key",
};
const internshipStaging = {
  ...safe,
  VERCEL_GIT_COMMIT_REF: "feature/growth-playbook-workspace",
  SITGURU_PREVIEW_SUPABASE_REF: "ehdvngkqddttcwhjubwu",
  NEXT_PUBLIC_SUPABASE_URL: "https://ehdvngkqddttcwhjubwu.supabase.co",
  VERCEL_GIT_COMMIT_SHA: "a".repeat(40),
  SITGURU_PREVIEW_RELEASE_SHA: "a".repeat(40),
};
const affiliateStaging = { ...internshipStaging, VERCEL_GIT_COMMIT_REF: "feature/affiliate-publisher-program" };
test("internship Preview requires its staging project and an approved release SHA", () => {
  assert.equal(deploymentEnvironmentError(internshipStaging), null);
  assert.ok(deploymentEnvironmentError({ ...internshipStaging, VERCEL_GIT_COMMIT_SHA: "b".repeat(40) }));
  assert.ok(deploymentEnvironmentError({ ...safe, VERCEL_GIT_COMMIT_REF: internshipStaging.VERCEL_GIT_COMMIT_REF }));
  assert.ok(deploymentEnvironmentError({ ...internshipStaging, NEXT_PUBLIC_SUPABASE_URL: "https://mmtjhxnzuglbyumbsjhs.supabase.co" }));
});
test("isolated branch preview can build only after explicit opt-in", () => {
  assert.equal(previewEnvironmentError(safe), null);
  for (const key of ["SITGURU_ENABLE_SAFE_PREVIEW", "SITGURU_ISOLATED_BACKEND", "SUPABASE_SERVICE_ROLE_KEY"]) assert.ok(previewEnvironmentError({ ...safe, [key]: "" }));
});
test("affiliate Preview requires SitGuru Staging, the approved commit, and staging-only credentials", () => {
  assert.equal(deploymentEnvironmentError(affiliateStaging), null);
  for (const overrides of [
    { SITGURU_PREVIEW_RELEASE_SHA: "b".repeat(40) },
    { SITGURU_PREVIEW_SUPABASE_REF: safe.SITGURU_PREVIEW_SUPABASE_REF, NEXT_PUBLIC_SUPABASE_URL: safe.NEXT_PUBLIC_SUPABASE_URL },
    { SUPABASE_SERVICE_ROLE_KEY: "" },
    { PAYPAL_CLIENT_SECRET: "synthetic-live-key" },
    { VERCEL_ENV: "production" },
  ]) assert.ok(deploymentEnvironmentError({ ...affiliateStaging, ...overrides }));
});
test("production, other branches, and production backend remain blocked", () => {
  assert.ok(previewEnvironmentError({ ...safe, VERCEL_ENV: "production" }));
  assert.ok(previewEnvironmentError({ ...safe, VERCEL_GIT_COMMIT_REF: "sitguru-main" }));
  assert.ok(previewEnvironmentError({ ...safe, SITGURU_PREVIEW_SUPABASE_REF: "mmtjhxnzuglbyumbsjhs", NEXT_PUBLIC_SUPABASE_URL: "https://mmtjhxnzuglbyumbsjhs.supabase.co" }));
  assert.ok(previewEnvironmentError({ ...safe, NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co.attacker.example" }));
});
test("outbound service credentials fail closed without printing secrets", () => {
  for (const name of ["RESEND_API_KEY", "TWILIO_AUTH_TOKEN", "MICROSOFT_CLIENT_SECRET", "AZURE_CLIENT_SECRET", "STRIPE_SECRET_KEY", "PLAID_SECRET", "SITGURU_TEAMS_WORKFLOW_WEBHOOK_URL", "DATABASE_URL", "CRON_SECRET", "SUPABASE_ACCESS_TOKEN", "QUICKBOOKS_CLIENT_SECRET", "WAVE_CLIENT_SECRET", "ACCOUNTING_TOKEN_ENCRYPTION_KEY", "GOOGLE_PLACES_KEY", "NEXT_PUBLIC_GOOGLE_MAPS_KEY", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"]) {
    const error = previewEnvironmentError({ ...safe, [name]: "secret-value" });
    assert.ok(error);
    assert.equal(error.includes("secret-value"), false);
  }
});
test('root deployment rule preserves production and gates the exact feature branch', () => {
  assert.equal(deploymentEnvironmentError({VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'sitguru-main',RESEND_API_KEY:'existing-production-secret'}),null);
  assert.equal(deploymentEnvironmentError(internshipStaging),null);
  assert.ok(deploymentEnvironmentError({...safe,RESEND_API_KEY:'live-secret'}));
  assert.ok(deploymentEnvironmentError({...safe,SITGURU_ENABLE_SAFE_PREVIEW:''}));
  assert.ok(deploymentEnvironmentError({...safe,VERCEL_ENV:'production'}));
  assert.ok(deploymentEnvironmentError({...safe,VERCEL_GIT_COMMIT_REF:'unapproved-branch'}));
  assert.equal(deploymentEnvironmentError({VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'sitguru-main'}), null);
});
test('Vercel command exit codes skip unsafe previews and reject forced builds', () => {
  for (const [env, ignore, build] of [
    [{VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'sitguru-main'},1,0],
    [{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'sitguru-main'},1,0],
    [internshipStaging,1,0],
    [affiliateStaging,1,0],
    [{...internshipStaging,RESEND_API_KEY:'synthetic-live-key'},0,1],
    [{...internshipStaging,SUPABASE_SERVICE_ROLE_KEY:''},0,1],
  ]) {
    assert.equal(spawnSync(process.execPath,['scripts/vercel-deployment-ignore.mjs'],{env,encoding:'utf8'}).status,ignore);
    assert.equal(spawnSync(process.execPath,['scripts/verify-deployment-environment.mjs'],{env,encoding:'utf8'}).status,build);
  }
});
test('a production backend hidden in an alternate environment URL is rejected',()=>{
  assert.ok(previewEnvironmentError({...safe,NEXT_PUBLIC_SUPABASE_PROJECT_URL:'https://mmtjhxnzuglbyumbsjhs.supabase.co'}));
});

test("Growth Intelligence Preview requires an exact approved SHA and isolated SitGuru Staging",()=>{
  const growth={...affiliateStaging,VERCEL_GIT_COMMIT_REF:"feature/growth-intelligence-registrations-20261202"};
  assert.equal(deploymentEnvironmentError(growth),null);
  assert.ok(deploymentEnvironmentError({...growth,SITGURU_PREVIEW_RELEASE_SHA:"b".repeat(40)}));
  assert.ok(deploymentEnvironmentError({...growth,SUPABASE_SERVICE_ROLE_KEY:""}));
  assert.ok(deploymentEnvironmentError({...growth,NEXT_PUBLIC_SUPABASE_URL:"https://mmtjhxnzuglbyumbsjhs.supabase.co"}));
  assert.ok(deploymentEnvironmentError({...growth,RESEND_API_KEY:"synthetic-secret"}));
  assert.ok(deploymentEnvironmentError({...growth,VERCEL_ENV:"production"}));
});


test("Paid intern Preview requires explicit opt-in, exact SHA, isolated staging and no outbound credentials",()=>{
  const paid={...affiliateStaging,VERCEL_GIT_COMMIT_REF:"feature/paid-intern-payment-bridge"};
  assert.equal(deploymentEnvironmentError(paid),null);
  for (const changes of [
    {SITGURU_ENABLE_SAFE_PREVIEW:""}, {SITGURU_ISOLATED_BACKEND:""},
    {SITGURU_PREVIEW_RELEASE_SHA:"b".repeat(40)}, {SUPABASE_SERVICE_ROLE_KEY:""},
    {NEXT_PUBLIC_SUPABASE_URL:"https://mmtjhxnzuglbyumbsjhs.supabase.co"},
    {RESEND_API_KEY:"synthetic-secret"}, {STRIPE_SECRET_KEY:"synthetic-secret"}, {VERCEL_ENV:"production"},
  ]) assert.ok(deploymentEnvironmentError({...paid,...changes}));
});
