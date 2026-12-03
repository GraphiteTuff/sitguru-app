import assert from "node:assert/strict";
import { test } from "node:test";
import { registrationWindow, registrationEligible, registrationLocation, normalizeRegistrationSource, registrationMarkets, countRegistrations, filterRegistrations, registrationTrend, type Registration } from "./registration-intelligence";
const row: Registration={type:"guru",createdAt:"2026-12-02T16:00:00Z",city:"Bethlehem",state:"PA",zip:"18018",source:"Facebook"};
test("calendar week is Eastern Monday through current day",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 assert.equal(w.start,"2026-11-30T05:00:00.000Z");
 assert.equal(w.end,"2026-12-03T05:00:00.000Z");
 assert.equal(w.priorStart,"2026-11-27T05:00:00.000Z");
});
test("last week covers seven local days across DST",()=>{
 const w=registrationWindow("last_week",new Date("2026-11-04T20:00:00Z"));
 assert.equal(w.start,"2026-10-26T04:00:00.000Z");
 assert.equal(w.end,"2026-11-02T05:00:00.000Z");
});
test("excludes demo, test, archived and spam records",()=>{
 for(const r of [{is_demo:true},{is_test_account:true},{archived_at:"x"},{admin_status:"spam"},{deleted_at:"x"}]) assert.equal(registrationEligible(r),false);
 assert.equal(registrationEligible({status:"pending"}),true);
});
test("keeps ZIP leading zeros and no street addresses",()=>{
 assert.deepEqual(registrationLocation({city:"Boston",state:"ma",zip_code:"02108-1234",address:"Private"}),{city:"Boston",state:"MA",zip:"02108"});
});
test("unknown sources not credited",()=>assert.equal(normalizeRegistrationSource("arbitrary text"),"Unknown / untracked"));
test("city grouping separates states and retains unknown",()=>{
 const rows=[row,{...row,type:"pet_parent" as const},{...row,state:"NY"},{...row,city:"",state:"",zip:""}];
 assert.equal(registrationMarkets(rows).length,3);
 assert.equal(registrationMarkets(rows)[0].total,2);
 assert.equal(countRegistrations(rows).guru,3);
 assert.equal(filterRegistrations(rows,"guru","18018","Facebook").length,2);
});
test("daily trend includes zero days",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 const trend=registrationTrend([row],w.start,w.end);
 assert.equal(trend.length,3);
 assert.equal(trend[0].counts.guru,0);
 assert.equal(trend[2].counts.guru,1);
});
