import assert from "node:assert/strict";
import { test } from "node:test";
import { registrationWindow, registrationEligible, registrationLocation, normalizeRegistrationSource, registrationMarkets, countRegistrations, filterRegistrations, registrationTrend, registrationMapPoints, registrationOpportunities, applySignupAttribution, type Registration } from "./registration-intelligence";
const row: Registration={type:"guru",createdAt:"2026-12-02T16:00:00Z",city:"Bethlehem",state:"PA",zip:"18018",source:"Facebook"};
test("calendar week is Eastern Monday through current day",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 assert.equal(w.start,"2026-11-30T05:00:00.000Z");
 assert.equal(w.end,"2026-12-03T05:00:00.000Z");
 assert.equal(w.priorStart,"2026-11-23T05:00:00.000Z");
 assert.equal(w.priorEnd,"2026-11-26T05:00:00.000Z");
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

test("service location never mixes incompatible home ZIP or city",()=>{
 assert.deepEqual(registrationLocation({city:"Boston",state:"MA",zip_code:"02108",service_city:"Bethlehem",service_state:"Pennsylvania"}),{city:"Bethlehem",state:"PA",zip:""});
});
test("map only includes resolved area centers; missing coordinates remain in totals",()=>{
 const geo={latitude:40.62,longitude:-75.38};
 const points=registrationMapPoints([{...row,geo},{...row,type:"pet_parent",geo},{...row,zip:"",city:"",state:""}]);
 assert.equal(points.length,1);
 assert.equal(points[0].total,2);
 assert.equal(points[0].counts.pet_parent,1);
});
test("recommendations use marketplace coverage, not new registrations as demand",()=>{
 const baseline=[{city:"Bethlehem",state:"PA",guruCount:4,bookableCount:3,parentCount:2}];
 assert.equal(registrationOpportunities([row],baseline,true)[0].action,"Prioritize Pet Parent outreach");
 assert.equal(registrationOpportunities([row],baseline,false)[0].baseline,null);
});
test("a signup event joins a unique identity only; ambiguous records stay uncredited",()=>{
 const a={...row,source:"Unknown / untracked"},b={...row,type:"pet_parent" as const,source:"Unknown / untracked"};
 const event={event_type:"signup",created_at:row.createdAt,user_id:"u1",campaign_slug:"bethlehem-outreach",source:"facebook"};
 applySignupAttribution([{row:a,identity:["u1"],recordId:"g1"},{row:b,identity:["u1"],recordId:"p1"}],[event]);
 assert.equal(a.source,"Unknown / untracked");
 assert.equal(b.source,"Unknown / untracked");
 const c:Registration={...row,source:"Unknown / untracked"};
 applySignupAttribution([{row:c,identity:["u1"],recordId:"g1"}],[event,event]);
 assert.equal(c.source,"Facebook");assert.equal(c.campaign,"bethlehem-outreach");
});
test("generic signup with a promoted Guru ID is not a Guru registration",()=>{
 const r:Registration={...row,source:"Unknown / untracked"};
 applySignupAttribution([{row:r,identity:["u1"],recordId:"g1"}],[{event_type:"signup",created_at:row.createdAt,guru_id:"g1",source:"facebook",campaign_slug:"promo"}]);
 assert.equal(r.campaign,undefined);
});
test("campaign filters distinguish known and unlinked registrations",()=>{
 assert.equal(filterRegistrations([{...row,campaign:"winter"},row],"all","","all","winter").length,1);
 assert.equal(filterRegistrations([{...row,campaign:"winter"},row],"all","","all","__untracked__").length,1);
});
