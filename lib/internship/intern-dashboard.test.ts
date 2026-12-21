import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  allowedStaffReviewReturnTo,
  internDashboardReturnTo,
  isInternRecordId,
  managerAssignInternHref,
  managerInternDashboardHref,
  staffMessageHref,
} from "./intern-dashboard";

describe("individual intern dashboard routes", () => {
  it("builds manager dashboard, assign, and message links", () => {
    assert.equal(isInternRecordId("intern-lola"), true);
    assert.equal(managerInternDashboardHref("intern-lola"), "/manager/interns/intern-lola");
    assert.equal(
      managerAssignInternHref("intern-lola"),
      "/manager/assignments?create=true&intern=intern-lola",
    );
    assert.equal(
      staffMessageHref("manager", "11111111-1111-4111-8111-111111111111"),
      "/manager/messages?to=11111111-1111-4111-8111-111111111111",
    );
    assert.equal(staffMessageHref("intern", "not-a-user"), "/intern/messages");
  });

  it("only returns staff reviews to that intern dashboard", () => {
    assert.equal(internDashboardReturnTo("intern-lola"), "/manager/interns/intern-lola");
    assert.equal(
      allowedStaffReviewReturnTo("/manager/interns/intern-lola", "intern-lola", "/intern/manage?tab=reviews"),
      "/manager/interns/intern-lola",
    );
    assert.equal(
      allowedStaffReviewReturnTo("/manager/interns/other", "intern-lola", "/intern/manage?tab=reviews"),
      "/intern/manage?tab=reviews",
    );
  });
});
