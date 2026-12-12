import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGuruApplyLink, selectMemberReferralProgram } from "./member-program";

test("shared member codes retain the selected referral program", () => {
  assert.equal(selectMemberReferralProgram({ source: "pawperks" }), "pet_parent");
  assert.equal(selectMemberReferralProgram({ utmSource: "guru_referral", utmCampaign: "guru_referrals" }), "guru");
  assert.equal(selectMemberReferralProgram({ source: "ambassador_short_link", campaign: "ambassador_guru_referral" }), "ambassador");
  assert.equal(selectMemberReferralProgram({ campaign: "ambassador_pet_parent_referral" }), "ambassador");
});

test("generic origins fall back to explicit campaign markers, not destination roles", () => {
  assert.equal(selectMemberReferralProgram({ source: "sitguru_auth_callback", utmCampaign: "guru_referrals" }), "guru");
  assert.equal(selectMemberReferralProgram({ source: "guru", campaign: "pet_parent" }), null);
  assert.equal(selectMemberReferralProgram({ source: "constructor" }), null);
  assert.equal(selectMemberReferralProgram({}), null);
});

test("explicit source takes precedence over stale UTM metadata", () => {
  assert.equal(selectMemberReferralProgram({ source: "pawperks", utmSource: "guru_referral" }), "pet_parent");
  assert.equal(selectMemberReferralProgram({ source: " AMBASSADOR-SHORT-LINK ", campaign: "guru_referrals" }), "ambassador");
});

test("Guru landing page preserves originating program through signup", () => {
  const link = new URL(buildGuruApplyLink("JAS-1234", {
    utm_source: "guru_referral", utm_campaign: "guru_referrals",
    role: "ambassador", next: "https://example.com",
  }), "https://www.sitguru.com");
  assert.equal(link.pathname, "/signup");
  assert.equal(link.searchParams.get("ref"), "JAS-1234");
  assert.equal(link.searchParams.get("role"), "guru");
  assert.equal(link.searchParams.get("next"), "/guru/dashboard");
  assert.equal(selectMemberReferralProgram({
    utmSource: link.searchParams.get("utm_source"),
    utmCampaign: link.searchParams.get("utm_campaign"),
  }), "guru");
  const ambassador = new URL(buildGuruApplyLink("JAS-1234", {
    source: "ambassador_short_link", campaign: "ambassador_guru_referral",
  }), "https://www.sitguru.com");
  assert.equal(selectMemberReferralProgram({ source: ambassador.searchParams.get("source"), campaign: ambassador.searchParams.get("campaign") }), "ambassador");
  assert.equal(new URL(buildGuruApplyLink(null, { source: "guru_referral" }), "https://www.sitguru.com").searchParams.has("source"), false);
});
