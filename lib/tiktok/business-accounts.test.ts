import { test } from "node:test";
import assert from "node:assert/strict";
import { BUSINESS_CALLBACK, businessAuthorizationUrl, exchangeBusinessCode, refreshBusinessToken, fetchBusinessAnalytics, type BusinessToken } from "./business-accounts";
const config = { clientId: "fixture-id", clientSecret: "fixture-secret" };
const token: BusinessToken = { accessToken: "fixture-token", refreshToken: "fixture-refresh", openId: "fixture-open-id", scopes: ["user.info.username","user.info.stats","video.list","video.insights"], accessExpiresAt: Date.now()+600000, refreshExpiresAt: Date.now()+3600000 };
const envelope = (data: unknown) => Response.json({ code: 0, data });
const tokenData = { access_token: token.accessToken, refresh_token: token.refreshToken, open_id: token.openId, expires_in: 86400, refresh_token_expires_in: 31536000, scope: token.scopes.join(",") };
test("portal URL must bind the exact production callback and random state", () => {
  const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
  url.searchParams.set("redirect_uri", BUSINESS_CALLBACK);
  const state = "a".repeat(48);
  assert.equal(new URL(businessAuthorizationUrl(url.toString(), state)).searchParams.get("state"), state);
  assert.throws(() => businessAuthorizationUrl(url.toString().replace("www.tiktok.com","evil.example"), state));
  assert.throws(() => businessAuthorizationUrl(url.toString().replace("sitguru.com","elsewhere.example"), state));
});
test("code exchange posts exact Business API contract, rejects missing scope", async () => {
  const received = await exchangeBusinessCode("fixture-code", config, async (url, init) => {
    assert.equal(url,"https://business-api.tiktok.com/open_api/v1.3/tt_user/oauth2/token/");
    assert.deepEqual(JSON.parse(String(init?.body)), {client_id:config.clientId,client_secret:config.clientSecret,grant_type:"authorization_code",auth_code:"fixture-code",redirect_uri:BUSINESS_CALLBACK});
    return envelope(tokenData);
  });
  assert.equal(received.openId, token.openId);
  await assert.rejects(exchangeBusinessCode("fixture-code", config, async () => envelope({...tokenData,scope:"user.info.basic"})));
});
test("refresh rejects account substitution and expired refresh tokens", async () => {
  await assert.rejects(refreshBusinessToken(token,config,async () => envelope({...tokenData,open_id:"different"})));
  await assert.rejects(refreshBusinessToken({...token,refreshExpiresAt:0},config,async () => {throw new Error("unexpected request");}),/expired/);
});
test("wrong account stops before posts", async () => {
  let calls = 0;
  await assert.rejects(fetchBusinessAnalytics(token,async () => {calls++; return envelope({username:"personal",followers_count:55});}),/different/);
  assert.equal(calls,1);
});
test("verified organic posts only; missing metrics remain null; pagination bounded", async () => {
  let calls = 0;
  const id = "1234567890123456789";
  const post = { item_id:id,create_time:"1700000000",caption:"Pet care",share_url:"https://www.tiktok.com/@sitguruofficial/video/"+id,is_ad:false,video_views:11,likes:0,comments:null,shares:"4",reach:-1 };
  const result = await fetchBusinessAnalytics(token,async (raw,init) => {
    calls++;
    const url = new URL(String(raw));
    assert.equal(url.searchParams.get("business_id"), token.openId);
    assert.equal((init?.headers as Record<string,string>)["Access-Token"],token.accessToken);
    assert.equal(init?.method,"GET");
    if(calls===1) return envelope({username:"SitGuruOfficial",followers_count:12,following_count:2});
    return envelope({videos:[post,{...post,item_id:"9999999999999999999",is_ad:true},{...post,is_ad:undefined},{...post,share_url:"https://www.tiktok.com/@other/video/"+id}],has_more:true,cursor:String(calls)});
  });
  assert.equal(calls,3);
  assert.equal(result.profile.followers,12);
  assert.equal(result.videos.length,1);
  assert.equal(result.videos[0].views,11);
  assert.equal(result.videos[0].likes,0);
  assert.equal(result.videos[0].comments,null);
  assert.equal(result.videos[0].shares,4);
  assert.equal(result.videos[0].reach,null);
});
test("nonzero provider result is rejected without exposing body", async () => {
  await assert.rejects(fetchBusinessAnalytics(token,async () => Response.json({code:1,message:"sensitive provider body"})),/unsuccessful response/);
});
