import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path:string)=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");
test("mobile command center resolves an authenticated bearer account and never accepts a target slug",()=>{
  const route=read("app/api/mobile/partner-command-center/route.ts");
  assert.match(route,/identity\.authSource !== "bearer"/);
  assert.match(route,/creatorAccessForUser\(user\), ownedPartner\(user\.id\)/);
  assert.match(route,/creator\.profile\.owner_user_id === user\.id/);
  assert.match(route,/private, no-store/);
  assert.doesNotMatch(route,/searchParams|req\.json|export async function (POST|PATCH|PUT|DELETE)/);
});
test("WAVE reads are scoped to its creator and only an active campaign exposes its link",()=>{
  const route=read("app/api/mobile/partner-command-center/route.ts");
  assert.match(route,/p\.slug === "coach-t" \? loadAffiliateCampaign\(p\.slug\)/);
  assert.match(route,/affiliate\.campaign\.active \? WAVE_LINK : null/);
  assert.doesNotMatch(route,/activateCampaign|captureWaveReferral|\.insert\(|\.update\(/);
});
test("web and mobile use the same partner analytics and the code must be verified before querying referral attribution",()=>{
  const web=read("app/partners/dashboard/page.tsx");
  const api=read("app/api/mobile/partner-command-center/route.ts");
  const performance=read("lib/partners/performance.ts");
  assert.match(web,/await loadPartnerPerformance\(partner, query\.period\)/);
  assert.match(api,/await loadPartnerPerformance\(partner\)/);
  assert.match(performance,/\.eq\("owner_user_id", userId\)\.eq\("status", "active"\)/);
  assert.match(performance,/matchingRegistry\.data\[0\]\.partner_id===partner\.id/);
  assert.equal((performance.match(/codeVerified \? supabaseAdmin\.from\(/g)||[]).length,3);
});
test("native switches account safely and disables API response caching",()=>{
  const native=read("sitguru-mobile/src/app/partner-command-center.tsx");
  assert.match(native,/key=\{user\.id\}/);
  assert.match(native,/cache:'no-store'/);
  assert.match(native,/if \(!alive\) return/);
});
