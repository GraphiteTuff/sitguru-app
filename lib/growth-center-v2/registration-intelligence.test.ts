import { registrationSourceSeries, growthTrendSeries, marketBalanceSeries, summarizeOutreachEvents, savedGoalProgress, registrationGrowthChange } from "./growth-chart-data";
import { resolvePetParentMemberships } from "../admin/customers/pet-parent-membership";
import { buildGrowthAdvisorContext, resolveAdvisorPeriod } from "./growth-advisor-context";
import assert from "node:assert/strict";
import { test } from "node:test";
import { registrationWindow, registrationEligible, registrationLocation, normalizeRegistrationSource, registrationMarkets, countRegistrations, filterRegistrations, registrationTrend, registrationMonthlyTrend, registrationMemberDetails, registrationLocationDisplay, registrationAttribution, registrationQualityCounts, applyLockedReferralAttribution, registrationMapPoints, registrationOpportunities, applySignupAttribution, type Registration } from "./registration-intelligence";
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

test("all time spans stored history and has no prior window",()=>{
 const w=registrationWindow("all",new Date("2026-12-02T20:00:00Z"));
 assert.equal(w.start,"1970-01-01T00:00:00.000Z");
 assert.equal(w.end,"2026-12-03T05:00:00.000Z");
 assert.equal(w.priorStart,w.priorEnd);
 const trend=registrationMonthlyTrend([{...row,createdAt:"2026-08-08T12:00:00Z"},row],w.end);
 assert.equal(trend.length,5);assert.equal(trend[0].day,"2026-08");assert.equal(trend[4].counts.guru,1);
 assert.equal(trend.reduce((n,d)=>n+d.counts.guru,0),2);
});
test("profile names and approved photos; no personal contact fields",()=>{
 const info=registrationMemberDetails({display_name:"Taylor Sample",profile_photo_url:"https://example.com/photo.jpg",slug:"taylor-sample",is_public:true,email:"private@example.com"} ,undefined,"guru");
 assert.equal(info.memberName,"Taylor Sample");assert.equal(info.photoUrl,"https://example.com/photo.jpg");assert.equal(info.profileHref,"/guru/taylor-sample");assert.equal("email" in info,false);
 const ambassador=registrationMemberDetails({display_name:"Jamie Sample",ambassador_photo_url:"https://example.com/unapproved.jpg",photo_approved:false},undefined,"ambassador");
 assert.equal(ambassador.photoUrl,null);
 assert.equal(registrationMemberDetails({full_name:"Alex Sample",avatar_url:"javascript:alert(1)"},undefined,"pet_parent").photoUrl,null);
});
test("state and ZIP conflicts use verified area for display, not profile mutation",()=>{
 const input={city:"Manasquan",state:"NE",zip:"08736"};
 const out=registrationLocationDisplay(input,{city:"Manasquan",state:"NJ"});
 assert.equal(out.state,"NJ");assert.equal(out.locationQuality,"state_conflict");assert.equal(input.state,"NE");
 const resolved=registrationLocationDisplay({city:"",state:"",zip:"17543"},{city:"Lititz",state:"PA"});
 assert.equal(resolved.city,"Lititz");assert.equal(resolved.locationQuality,"resolved");
});
test("self reported acquisition stays distinct and tracked source takes precedence",()=>{
 assert.deepEqual(registrationAttribution({signup_source:"self_reported_facebook"},undefined,row.createdAt),{source:"Facebook",sourceEvidence:"self_reported"});
 assert.deepEqual(registrationAttribution({signup_source:"sitguru_phone_signup"},{created_at:row.createdAt,auth_metadata_snapshot:{utm_source:"instagram"}},row.createdAt),{source:"Instagram",sourceEvidence:"signup_link"});
 assert.equal(registrationAttribution({},{created_at:"2025-01-01",auth_metadata_snapshot:{utm_source:"instagram"}},row.createdAt).source,"Unknown / untracked");
 const r:Registration={...row,source:"Unknown / untracked"};
 applyLockedReferralAttribution([{row:r,recordId:"g",identity:["u"]}],[{referred_user_id:"u",referred_role:"guru",created_at:row.createdAt,attribution_locked:true}]);
 assert.equal(r.sourceEvidence,"verified_referral");
});
test("quality counts do not label shared ZIP groups duplicates",()=>{
 const rows:Registration[]=[{...row,source:"Unknown / untracked",locationQuality:"state_conflict"},{...row,locationQuality:"resolved"}];
 assert.deepEqual(registrationQualityCounts(rows),{untracked:1,missing:0,resolved:1,conflicts:1,review:0,sharedAreaGroups:1});
});


test("verified secondary Pet Parent grants count once at the enrollment date",()=>{
 const profiles=[
  {id:"p1",user_id:"u1",role:"guru",signup_role:"guru",created_at:"2026-09-01T12:00:00Z"},
  {id:"p2",user_id:"u2",role:"customer",signup_role:"customer",created_at:"2026-06-01T12:00:00Z"},
  {id:"p3",user_id:"u3",role:"guru",created_at:"2026-06-01T12:00:00Z"},
  {id:"p4",user_id:"u4",role:"customer",is_demo:true,created_at:"2026-06-01T12:00:00Z"},
  {id:"p5",user_id:"u5",role:"admin",created_at:"2026-06-01T12:00:00Z"},
 ];
 const grants=[
  {user_id:"u1",role:"customer",created_at:"2026-11-10T12:00:00Z"},
  {user_id:"u1",role:"pet_parent",created_at:"2026-11-12T12:00:00Z"},
  {user_id:"u2",role:"customer",created_at:"2026-06-03T12:00:00Z"},
  {user_id:"u4",role:"customer",created_at:"2026-11-15T12:00:00Z"},
  {user_id:"u5",role:"customer",created_at:"2026-11-15T12:00:00Z"},
 ];
 const members=resolvePetParentMemberships(profiles,grants);
 assert.equal(members.length,2);
 assert.equal(members[0].created_at,"2026-11-10T12:00:00Z");
 assert.equal(members[0].profile_created_at,"2026-09-01T12:00:00Z");
 assert.equal(members[0].membership_basis,"verified_role");
 assert.equal(members[1].created_at,"2026-06-01T12:00:00Z");
 assert.equal(members[1].membership_basis,"primary_profile");
});
test("advisor context reports lifetime and period separately and excludes individual details",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 const context=buildGrowthAdvisorContext({
  window:w,current:[{...row,type:"pet_parent",memberName:"Private Example",photoUrl:"https://example.com/private.jpg"}],prior:[],
  totalMembership:{guru:10,pet_parent:44,ambassador:3,partner:2},activePartnerCount:2,partnerLeads:[],marketSupply:[],missingBaselineLocations:0,supplyReliable:true,issues:[],capturedAt:"2026-12-02T20:00:00Z",
 });
 assert.equal(context.periodEnrollments.pet_parent,1);
 assert.equal(context.currentEligibleMembership.pet_parent,44);
 assert.equal(context.activePartners,2);
 assert.equal(context.periodEnrollments.partner,0);
 assert.equal(JSON.stringify(context).includes("Private Example"),false);
 assert.equal(JSON.stringify(context).includes("private.jpg"),false);
 const unavailable=buildGrowthAdvisorContext({window:w,current:[],prior:[],totalMembership:{guru:0,pet_parent:null,ambassador:0,partner:0},activePartnerCount:0,partnerLeads:[],marketSupply:[],missingBaselineLocations:0,supplyReliable:false,issues:["user_roles unavailable"],capturedAt:"2026-12-02T20:00:00Z"});
 assert.equal(unavailable.periodEnrollments.pet_parent,null);
 assert.equal(unavailable.coverageComplete,false);
});

test("Scout respects explicit supported date ranges and the selected dashboard default",()=>{
 assert.equal(resolveAdvisorPeriod("How many Pet Parents joined in the last 30 days?","week"),"last_30");
 assert.equal(resolveAdvisorPeriod("What are our all-time memberships?","last_7"),"all");
 assert.equal(resolveAdvisorPeriod("Where should the interns focus this week?","last_90"),"week");
 assert.equal(resolveAdvisorPeriod("Which markets should we prioritize?","last_90"),"last_90");
 assert.equal(resolveAdvisorPeriod("What are the totals?","invalid"),"week");
});
test("Scout only includes mapped public market labels, not address-like city values",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 const geo={latitude:40.62,longitude:-75.38};
 const context=buildGrowthAdvisorContext({window:w,current:[{...row,geo},{...row,city:"Private 123 Street",geo},{...row,city:"Unmapped City"}],prior:[],totalMembership:{guru:3,pet_parent:0,ambassador:0,partner:0},activePartnerCount:0,partnerLeads:[],marketSupply:[],missingBaselineLocations:0,supplyReliable:true,issues:[],capturedAt:"2026-12-02T20:00:00Z"});
 assert.equal(context.periodEnrollments.guru,3);
 assert.equal(context.knownMarkets.length,1);
 assert.equal(context.knownMarkets[0].market,"Bethlehem, PA");
 assert.equal(context.unmappedEnrollments,2);
 assert.ok(!JSON.stringify(context).includes("Private 123 Street"));
});

test("source chart preserves unknown records and groups referrals",()=>{
 const series=registrationSourceSeries([row,{...row,source:"Unknown / untracked"},{...row,source:"Partner referral"},{...row,source:"Ambassador referral"},{...row,source:"Campus outreach"}]);
 assert.equal(series.reduce((sum,s)=>sum+s.value,0),5);
 assert.equal(series.find(s=>s.label==="Referrals")?.value,2);
 assert.equal(series.find(s=>s.label==="Other / Unknown")?.value,1);
});
test("cumulative growth chart uses role counts without mutating input",()=>{
 const buckets=[{day:"2026-12-01",counts:{guru:1,pet_parent:2,ambassador:0,partner:0}},{day:"2026-12-02",counts:{guru:3,pet_parent:0,ambassador:1,partner:0}}];
 const trend=growthTrendSeries(buckets,true);
 assert.deepEqual(trend[1].counts,{guru:4,pet_parent:2,ambassador:1,partner:0});
 assert.equal(buckets[1].counts.guru,3);
});
test("market balance ranks current eligible supply and parent coverage",()=>{
 const result=marketBalanceSeries([{city:"A",state:"PA",guruCount:10,bookableCount:1,parentCount:0},{city:"B",state:"NJ",guruCount:2,bookableCount:2,parentCount:5}]);
 assert.equal(result[0].label,"B, NJ");
});
test("independent campaign event counts never imply a conversion rate",()=>{
 const activity=summarizeOutreachEvents([{event_type:"page_view"},{event_type:"signup",user_id:"u"},{event_type:"booking"}],true);
 assert.equal(activity.views,1);assert.equal(activity.linkedSignupEvents,1);
 assert.equal(activity.linkedBookingEvents,0);
 assert.equal(activity.visitorToSignupRate,null);assert.equal(activity.signupToBookingRate,null);
 assert.equal(summarizeOutreachEvents([],false).views,null);
});
test("goal progress requires complete dates, correct metric, and company scope",()=>{
 const w=registrationWindow("week",new Date("2026-12-02T20:00:00Z"));
 const snapshot={window:w,current:[row],issues:[]};
 const goal={id:"g",label:"New Gurus",metric:"guru_registrations",target:4,start:w.start,end:w.end,scope:"team",companyWide:true};
 assert.deepEqual(savedGoalProgress(goal,snapshot),{actual:1,percent:25});
 assert.equal(savedGoalProgress({...goal,start:"2026-11-09T05:00:00Z"},snapshot),null);
 assert.equal(savedGoalProgress({...goal,companyWide:false},snapshot),null);
 assert.equal(savedGoalProgress(goal,{...snapshot,issues:["gurus unavailable"]}),null);
});


test("LWTD uses matching weekday and Eastern wall clock",()=>{
 const w=registrationWindow("lwtd",new Date("2026-12-02T20:00:00Z"));
 assert.equal(w.start,"2026-11-30T05:00:00.000Z");
 assert.equal(w.end,"2026-12-02T20:00:00.000Z");
 assert.equal(w.priorStart,"2026-11-23T05:00:00.000Z");
 assert.equal(w.priorEnd,"2026-11-25T20:00:00.000Z");
 const dst=registrationWindow("lwtd",new Date("2026-11-04T20:00:00Z"));
 assert.equal(dst.priorEnd,"2026-10-28T19:00:00.000Z");
});
test("LMTD aligns a shorter previous month and handles January rollover",()=>{
 const w=registrationWindow("lmtd",new Date("2026-03-31T19:00:00Z"));
 assert.equal(w.start,"2026-03-01T05:00:00.000Z");
 assert.equal(w.end,"2026-03-28T19:00:00.000Z");
 assert.equal(w.priorStart,"2026-02-01T05:00:00.000Z");
 assert.equal(w.priorEnd,"2026-02-28T20:00:00.000Z");
 assert.equal(w.comparisonClamped,true);
 const jan=registrationWindow("lmtd",new Date("2026-01-09T20:00:00Z"));
 assert.equal(jan.priorStart,"2025-12-01T05:00:00.000Z");
 assert.equal(jan.priorEnd,"2025-12-09T20:00:00.000Z");
});
test("LYTD preserves empty calendar months and aligns the prior year",()=>{
 const w=registrationWindow("lytd",new Date("2026-12-02T20:00:00Z"));
 assert.equal(w.start,"2026-01-01T05:00:00.000Z");
 assert.equal(w.priorStart,"2025-01-01T05:00:00.000Z");
 assert.equal(w.priorEnd,"2025-12-02T20:00:00.000Z");
 const current=registrationMonthlyTrend([row],w.end,w.start);
 const prior=registrationMonthlyTrend([],w.priorEnd,w.priorStart);
 assert.equal(current.length,12);assert.equal(prior.length,12);
 assert.equal(current[0].counts.guru,0);assert.equal(current[11].counts.guru,1);
 const leap=registrationWindow("lytd",new Date("2028-02-29T20:00:00Z"));
 assert.equal(leap.comparisonClamped,true);
 assert.equal(leap.end,"2028-02-28T20:00:00.000Z");
 assert.equal(leap.priorEnd,"2027-02-28T20:00:00.000Z");
});
test("growth percent requires complete data and a nonzero prior denominator",()=>{
 assert.deepEqual(registrationGrowthChange(8,4),{delta:4,percent:100});
 assert.deepEqual(registrationGrowthChange(2,4),{delta:-2,percent:-50});
 assert.deepEqual(registrationGrowthChange(5,0),{delta:5,percent:null});
 assert.deepEqual(registrationGrowthChange(5,4,false),{delta:null,percent:null});
});
test("Scout understands calendar comparison requests",()=>{
 assert.equal(resolveAdvisorPeriod("Show me last week to date growth","all"),"lwtd");
 assert.equal(resolveAdvisorPeriod("How is LMTD performing?","week"),"lmtd");
 assert.equal(resolveAdvisorPeriod("Compare year-to-date","week"),"lytd");
 assert.equal(resolveAdvisorPeriod("What is our growth?","lytd"),"lytd");
});
