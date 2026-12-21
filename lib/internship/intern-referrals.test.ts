import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  fixtureInternReferralSnapshot,
  internReferralJoinLinks,
  internReferralQrUrl,
  internReferralRoleFromIntent,
  summarizeInternReferralSignups,
} from "./intern-referrals";

describe("intern referrals", () => {
  it("maps signup intents onto community-growth roles", () => {
    assert.equal(internReferralRoleFromIntent("guru"), "guru");
    assert.equal(internReferralRoleFromIntent("ambassador"), "ambassador");
    assert.equal(internReferralRoleFromIntent("creator"), "creator");
    assert.equal(internReferralRoleFromIntent("partner"), "partner");
    assert.equal(internReferralRoleFromIntent("both"), "both");
    assert.equal(internReferralRoleFromIntent(""), "pet_parent");
  });

  it("counts pending and verified growth credit by role", () => {
    const snapshot = fixtureInternReferralSnapshot();
    assert.equal(snapshot.counts.pet_parent, 1);
    assert.equal(snapshot.counts.guru, 1);
    assert.equal(snapshot.counts.ambassador, 1);
    assert.equal(snapshot.counts.creator, 1);
    assert.equal(snapshot.counts.partner, 1);
    assert.equal(snapshot.pendingCredit, 3);
    assert.equal(snapshot.verifiedCredit, 2);
    assert.equal(snapshot.totalCredit, 5);
  });

  it("does not count declined signups as growth credit", () => {
    const summary = summarizeInternReferralSignups([
      {
        id: "1",
        internId: "intern",
        referralCode: "TAYL-042",
        referredUserId: null,
        referredEmail: "skip@example.test",
        referredName: "Skip",
        referredRole: "guru",
        source: "signup",
        status: "declined",
        createdAt: "2026-12-21T00:00:00.000Z",
      },
    ]);
    assert.equal(summary.totalCredit, 0);
    assert.equal(summary.counts.guru, 0);
  });

  it("builds a personal QR invitation and join links for every growth role", () => {
    const links = internReferralJoinLinks("TAYL-042");
    assert.match(internReferralQrUrl("TAYL-042"), /\/r\/TAYL-042\?/);
    assert.match(internReferralQrUrl("TAYL-042"), /via=qr/);
    assert.match(links.petParent, /role=pet_parent/);
    assert.match(links.guru, /role=guru/);
    assert.match(links.ambassador, /\/programs\/ambassadors\/apply\?/);
    assert.match(links.creator, /\/reads\/partner\?/);
    assert.match(links.partner, /\/partners\/apply\?/);
    for (const href of Object.values(links)) {
      assert.match(href, /ref=TAYL-042/);
    }
  });
});
