import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  belongsToActiveBusinessConnection,
  isVerifiedBusinessAccount,
  selectBusinessConnection,
} from "./business-connection";

describe("business bank connection", () => {
  it("keeps a verified account even when the name omits business", () => {
    assert.equal(
      isVerifiedBusinessAccount({
        subtype: "checking",
        iso_currency_code: "USD",
        name: "NFCU Free Checking",
        is_business_account: true,
      }),
      true,
    );
  });

  it("uses the newest connection that still has a verified business account", () => {
    const connection = selectBusinessConnection(
      [
        {
          item_id: "old",
          plaid_environment: "production",
          created_at: "2026-01-01T00:00:00Z",
        },
        {
          item_id: "new",
          plaid_environment: "production",
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      [
        {
          account_id: "checking-old",
          item_id: "old",
          plaid_environment: "production",
          name: "Business Checking",
          subtype: "checking",
          iso_currency_code: "USD",
        },
        {
          account_id: "personal",
          item_id: "new",
          plaid_environment: "production",
          name: "Personal Checking",
          subtype: "checking",
          iso_currency_code: "USD",
        },
      ],
      "production",
    );

    assert.equal(connection.activeItem?.item_id, "old");
    assert.equal(connection.incompleteReconnect, true);
    assert.deepEqual(
      connection.activeAccounts.map((account) => account.account_id),
      ["checking-old"],
    );
  });

  it("drops transactions from an earlier reconnect", () => {
    const accountIds = new Set(["checking-live"]);
    assert.equal(
      belongsToActiveBusinessConnection(
        {
          account_id: "checking-live",
          item_id: "live",
          iso_currency_code: "USD",
        },
        accountIds,
        "live",
      ),
      true,
    );
    assert.equal(
      belongsToActiveBusinessConnection(
        {
          account_id: "checking-old",
          item_id: "old",
          iso_currency_code: "USD",
        },
        accountIds,
        "live",
      ),
      false,
    );
  });
});
