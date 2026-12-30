import { test } from "node:test";
import assert from "node:assert/strict";
import { campaignQuery,campaignMetadata,campaignCookieEntries,campaignFromPagePath,isCampaignLandingPath,automatedCampaignVisit,campaignVisitSignature,verifiedPaidBookingIds,isCampaignVisitEvent } from "./campaign-tracking";
test("LinkedIn tracked post carries one consistent key from click to signup and booking",()=>{
  const query=new URLSearchParams("utm_source=linkedin&utm_medium=social&utm_campaign=content-studio&utm_content=sg_123");
  const tag=campaignQuery(query)!;
  assert.deepEqual(campaignMetadata(tag),{utm_source:"linkedin",utm_medium:"social",utm_campaign:"content-studio",utm_content:"sg_123"});
  const cookies=campaignCookieEntries(tag);
  assert.equal(cookies.find(cookie=>cookie.name==="sitguru_utm_content")?.value,"sg_123");
  assert.equal(campaignFromPagePath("/signup?"+query)?.content,"sg_123");
  assert.notEqual(campaignVisitSignature("/signup",tag),campaignVisitSignature("/find-care",tag));
});
test("aliases normalize and a new campaign clears a stale post key",()=>{
  const tag=campaignQuery(new URLSearchParams("utm_source=twitter&utm_campaign=spring"))!;
  assert.equal(tag.source,"x");
  assert.equal(campaignCookieEntries(tag).find(x=>x.name==="sitguru_utm_content")?.maxAge,0);
  assert.equal(campaignQuery(new URLSearchParams("utm_campaign=alone")),null);
  assert.equal(campaignQuery(new URLSearchParams("utm_source=someone@example.com")),null);
});
test("campaign visits exclude protected pages, crawlers and prefetch",()=>{
  assert.equal(isCampaignLandingPath("/guru/alex"),true);
  assert.equal(isCampaignLandingPath("/manager/metrics"),false);
  assert.equal(isCampaignLandingPath("/guru/dashboard"),false);
  assert.equal(campaignFromPagePath("/admin?utm_source=facebook"),null);
  assert.equal(automatedCampaignVisit(new Headers({"user-agent":"LinkedInBot"})),true);
  assert.equal(automatedCampaignVisit(new Headers({"purpose":"prefetch"})),true);
  assert.equal(automatedCampaignVisit(new Headers({"user-agent":"Mozilla/5.0 LinkedInApp"})),false);
});
test("only linked, recorded paid and unreversed bookings count; duplicate payment rows count once",()=>{
  const base={booking_id:"a",status:"paid",paid_at:"2026-12-29T15:00:00Z",amount_cents:2500,refund_amount_cents:0};
  const rows=[base,base,{...base,booking_id:"b",status:"pending"},{...base,booking_id:"c",refund_amount_cents:1500},{...base,booking_id:"d",dispute_status:"open"},{...base,booking_id:"e",paid_at:"2027-01-02T15:00:00Z"},{...base,booking_id:"f",refunded_at:"2026-12-30T15:00:00Z"}];
  assert.deepEqual([...verifiedPaidBookingIds(rows,"2027-01-01T00:00:00Z")],["a"]);
});
test("website visits don't double count a redirect click or a QR scan",()=>{
  assert.equal(isCampaignVisitEvent("page_view"),true);
  assert.equal(isCampaignVisitEvent("visit"),true);
  assert.equal(isCampaignVisitEvent("click"),false);
  assert.equal(isCampaignVisitEvent("qr_scan"),false);
});
