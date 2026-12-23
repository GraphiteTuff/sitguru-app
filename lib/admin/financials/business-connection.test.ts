import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  belongsToActiveBusinessConnection,
  isVerifiedBusinessAccount,
  selectBusinessConnection,
  selectReportingConnection,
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

  it("accepts a reconnect when Navy Federal returns the same masked accounts without business in the name", () => {
    const connection = selectBusinessConnection(
      [
        {
          item_id: "verified",
          plaid_environment: "production",
          created_at: "2026-11-12T00:00:00Z",
        },
        {
          item_id: "reconnect",
          plaid_environment: "production",
          created_at: "2026-12-23T00:00:00Z",
        },
      ],
      [
        {
          account_id: "checking-old",
          item_id: "verified",
          plaid_environment: "production",
          name: "Business Checking",
          mask: "0005",
          subtype: "checking",
          iso_currency_code: "USD",
          is_business_account: true,
        },
        {
          account_id: "savings-old",
          item_id: "verified",
          plaid_environment: "production",
          name: "Business Savings",
          mask: "1578",
          subtype: "savings",
          iso_currency_code: "USD",
          is_business_account: true,
        },
        {
          account_id: "checking-new",
          item_id: "reconnect",
          plaid_environment: "production",
          name: "CHECKING",
          official_name: "CHECKING",
          mask: "0005",
          subtype: "checking",
          iso_currency_code: "USD",
          is_business_account: false,
        },
        {
          account_id: "savings-new",
          item_id: "reconnect",
          plaid_environment: "production",
          name: "SAVINGS",
          official_name: "SAVINGS",
          mask: "1578",
          subtype: "savings",
          iso_currency_code: "USD",
          is_business_account: false,
        },
        {
          account_id: "personal",
          item_id: "reconnect",
          plaid_environment: "production",
          name: "CHECKING",
          mask: "9999",
          subtype: "checking",
          iso_currency_code: "USD",
          is_business_account: false,
        },
      ],
      "production",
    );

    assert.equal(connection.activeItem?.item_id, "reconnect");
    assert.equal(connection.incompleteReconnect, false);
    assert.deepEqual(
      connection.activeAccounts.map((account) => account.account_id),
      ["checking-new", "savings-new"],
    );
  });

  it("keeps reporting the last synced feed until the matching reconnect has transactions", () => {
    const items = [
      {
        item_id: "verified",
        plaid_environment: "production",
        created_at: "2026-11-12T00:00:00Z",
      },
      {
        item_id: "reconnect",
        plaid_environment: "production",
        created_at: "2026-12-23T00:00:00Z",
      },
    ];
    const accounts = [
      {
        account_id: "checking-old",
        item_id: "verified",
        plaid_environment: "production",
        name: "Business Checking",
        mask: "0005",
        subtype: "checking",
        iso_currency_code: "USD",
      },
      {
        account_id: "checking-new",
        item_id: "reconnect",
        plaid_environment: "production",
        name: "CHECKING",
        mask: "0005",
        subtype: "checking",
        iso_currency_code: "USD",
      },
    ];
    const connection = selectBusinessConnection(items, accounts, "production");
    const reporting = selectReportingConnection(
      connection,
      items,
      accounts,
      "production",
      new Set(["verified"]),
    );

    assert.equal(connection.activeItem?.item_id, "reconnect");
    assert.equal(reporting.retainedPriorFeed, true);
    assert.equal(reporting.item?.item_id, "verified");
    assert.deepEqual(
      reporting.accounts.map((account) => account.account_id),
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
