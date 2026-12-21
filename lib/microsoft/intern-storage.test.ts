import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  expectedInternAssignmentFolder,
  expectedInternFolder,
  internStoredWorkHref,
  isMicrosoft365StorageUrl,
} from "./intern-storage";

describe("intern Microsoft 365 storage", () => {
  it("keeps known intern folders and builds a per-intern library URL", () => {
    assert.equal(expectedInternFolder("Lola Uhl").internFolder, "03 Lola Uhl");
    assert.match(expectedInternFolder("Taylor Morgan").url, /Intern%20Projects\/Taylor%20Morgan$/);
    assert.match(
      expectedInternAssignmentFolder("Taylor Morgan", "Campus story draft").url,
      /Taylor%20Morgan\/Campus%20story%20draft$/,
    );
  });

  it("prefers a saved Microsoft 365 work file over the assignment folder", () => {
    const workUrl =
      "https://sitgurullc.sharepoint.com/sites/SitGuruMarketingCommunityGrowth/Shared%20Documents/Intern%20Projects/Taylor%20Morgan/Campus%20story%20draft/SitGuru%20Assignment%20Work.md";
    assert.equal(isMicrosoft365StorageUrl(workUrl), true);
    assert.equal(isMicrosoft365StorageUrl("https://example.edu/intern/market-map.pdf"), false);
    assert.equal(
      internStoredWorkHref({
        internName: "Taylor Morgan",
        title: "Campus story draft",
        workUrl,
      }),
      workUrl,
    );
    assert.match(
      internStoredWorkHref({
        internName: "Taylor Morgan",
        title: "Campus story draft",
        workUrl: "https://example.edu/intern/market-map.pdf",
      }),
      /Campus%20story%20draft$/,
    );
  });
});
