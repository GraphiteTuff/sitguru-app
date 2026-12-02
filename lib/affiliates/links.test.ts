import assert from "node:assert/strict";
import test from "node:test";
import QRCode from "qrcode";
import { normalizePublisherCode, publisherCampaignPattern, publisherReferralUrl } from "./links";

const code = "SGPUB-0123456789ABCDEF01234567";

test("publisher codes use a reserved format and links stay on the SitGuru origin", () => {
  assert.equal(normalizePublisherCode(code.toLowerCase()), code);
  assert.equal(normalizePublisherCode("LEGACY-ABC123"), null);
  assert.equal(publisherReferralUrl(code + "/redirect"), null);
  assert.equal(publisherReferralUrl("https://not-sitguru.example"), null);
  assert.equal(publisherReferralUrl(code), "https://www.sitguru.com/r/" + code);
  assert.equal(publisherReferralUrl(code, "email"), "https://www.sitguru.com/r/" + code + "?via=email");
});

test("QR payload points to the same campaign with the QR channel", async () => {
  const target = publisherReferralUrl(code, "qr");
  assert.equal(target, "https://www.sitguru.com/r/" + code + "?via=qr");
  assert.match(await QRCode.toDataURL(target!, { width: 384, margin: 4 }), /^data:image\/png;base64,iVBORw0KGgo/);
});

test("campaign keys accept one slug and reject longer strings or URL components", () => {
  assert.ok(publisherCampaignPattern.test("a"));
  assert.ok(publisherCampaignPattern.test("spring-newsletter"));
  assert.ok(publisherCampaignPattern.test("a".repeat(40)));
  for (const invalid of ["hello/world", "-spring", "spring-", "a".repeat(41), "a?b", ""]) {
    assert.equal(publisherCampaignPattern.test(invalid), false);
  }
});
