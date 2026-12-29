import test from "node:test";
import assert from "node:assert/strict";
import { linkedinReviewEnabled, validReviewerAuthorization, escapeReview, reviewMetric, REVIEW_USERNAME } from "./linkedin-review-guard";
const env={SITGURU_ISOLATED_STAGING:"true",LINKEDIN_REVIEW_ENABLED:"true",NEXT_PUBLIC_SUPABASE_URL:"https://ehdvngkqddttcwhjubwu.supabase.co",LINKEDIN_REVIEW_EXPIRES_AT:"2027-01-30T00:00:00Z",LINKEDIN_REVIEW_PASSWORD:"fictional-test-password-1234"};
const now=Date.parse("2026-12-29T17:00:00Z");
const authorization="Basic "+Buffer.from(REVIEW_USERNAME+":"+env.LINKEDIN_REVIEW_PASSWORD).toString("base64");
test("review fails closed away from pinned isolated staging, after expiry or if disabled",()=>{
  assert.equal(linkedinReviewEnabled(env,now),true);
  assert.equal(linkedinReviewEnabled({...env,NEXT_PUBLIC_SUPABASE_URL:"https://mmtjhxnzuglbyumbsjhs.supabase.co"},now),false);
  assert.equal(linkedinReviewEnabled({...env,SITGURU_ISOLATED_STAGING:"false"},now),false);
  assert.equal(linkedinReviewEnabled({...env,LINKEDIN_REVIEW_ENABLED:"false"},now),false);
  assert.equal(linkedinReviewEnabled(env,Date.parse("2027-01-30T00:00:00Z")),false);
});
test("review credential must be exact, sufficiently strong and scoped to staging",()=>{
  assert.equal(validReviewerAuthorization(authorization,env,now),true);
  assert.equal(validReviewerAuthorization("Basic d3Jvbmc6d3Jvbmc=",env,now),false);
  assert.equal(validReviewerAuthorization(null,env,now),false);
  assert.equal(validReviewerAuthorization(authorization,{...env,LINKEDIN_REVIEW_PASSWORD:"short"},now),false);
  assert.equal(validReviewerAuthorization(authorization,{...env,SITGURU_ISOLATED_STAGING:"false"},now),false);
});
test("provider text is escaped and unknown numbers stay unavailable",()=>{
  assert.equal(escapeReview("<script>\"&"),"&lt;script&gt;&quot;&amp;");
  for(const v of [null,undefined,-1,"",NaN]) assert.equal(reviewMetric(v),"Unavailable");
  assert.equal(reviewMetric(0),"0");
});
