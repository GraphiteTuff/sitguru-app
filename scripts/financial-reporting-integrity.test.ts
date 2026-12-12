import { test } from "node:test";
import assert from "node:assert/strict";
import { selectActiveBusinessAccounts, bankTransactionType, isUnresolvedFunding, bankAmount } from "../lib/admin/financials/reporting-integrity";

test("Only current business USD accounts are counted after a reconnect", () => {
  const items = [{item_id:"old",plaid_environment:"production",created_at:"2026-01-01"},{item_id:"new",plaid_environment:"production",created_at:"2026-02-01"},{item_id:"sandbox",plaid_environment:"sandbox",created_at:"2026-03-01"}];
  const base = {name:"Business checking",subtype:"checking",plaid_environment:"production",iso_currency_code:"USD"};
  const accounts = [
    {...base,item_id:"old",account_id:"a-old"},
    {...base,item_id:"new",account_id:"a-new"},
    {...base,item_id:"new",account_id:"a-new"},
    {...base,item_id:"new",account_id:"s-new",subtype:"savings"},
    {...base,item_id:"new",account_id:"personal",name:"Personal checking"},
    {...base,item_id:"new",account_id:"foreign",iso_currency_code:"CAD"},
  ];
  assert.deepEqual(selectActiveBusinessAccounts(accounts,items,"production").map((row)=>row.account_id),["a-new","s-new"]);
  assert.deepEqual(selectActiveBusinessAccounts(accounts,[],"production"),[]);
});
test("Automatically categorized funding is held for review, not revenue", () => {
  for (const name of ["Transfer from savings","POS Adjustment - vendor credit"]) {
    const row = {name,sitguru_category_type:"income",review_status:"auto_categorized"};
    assert.equal(isUnresolvedFunding(row),true);
    assert.equal(bankTransactionType(row),"uncategorized");
  }
  assert.equal(bankTransactionType({name:"Transfer from savings",sitguru_category_type:"owner_equity",review_status:"reviewed"}),"owner_equity");
  assert.equal(bankTransactionType({sitguru_category:"Stripe Deposit",sitguru_category_type:"income",review_status:"auto_categorized"}),"uncategorized");
});
test("Legacy owner draws stay distinct from contributions and vendor credits retain sign",()=>{
  assert.equal(bankTransactionType({sitguru_category:"Owner Draw",sitguru_category_type:"owner_equity",review_status:"reviewed"}),"owner_draw");
  assert.equal(bankTransactionType({sitguru_category:"Contractor Payments / Contract Labor",sitguru_category_type:"expense",review_status:"reviewed"}),"expense");
  assert.equal(bankAmount("100.50")+bankAmount("-20.50"),80);
  assert.equal(bankAmount("invalid"),0);
});


test("An incomplete newer connection cannot hide an existing usable connection",()=>{
  const items=[{item_id:"usable",plaid_environment:"production",created_at:"2026-11-12"},{item_id:"empty",plaid_environment:"production",created_at:"2026-12-12"}];
  const accounts=[{item_id:"usable",account_id:"checking",name:"Business checking",subtype:"checking",plaid_environment:"production",iso_currency_code:"USD"}];
  assert.deepEqual(selectActiveBusinessAccounts(accounts,items,"production").map((row)=>row.account_id),["checking"]);
});
