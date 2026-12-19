import { test } from "node:test";
import assert from "node:assert/strict";
import { NATIONWIDE_DISCOVERY_MARKETS, US_EVENT_STATES,memberDemandMarket } from "./nationwide-markets";
import { EMPTY_NATIONWIDE_FILTERS, eventLocalDay, matchesNationwideEvent, parseNationwideFilters, milesBetweenEvents } from "./nationwide-search-shared";
import { parseDiscoveryTiming, discoveredEventTimezone, explicitlyFree, explicitlyPetFriendly } from "./discovery-timing";
import { communityEventDedupeKeys } from "./dedupe-events";
import { orderScheduledMarkets } from "./market-intelligence";
import { buildMarketSearchQueries, buildMarketSerpLocation, type CommunityMarketRow } from "./markets";
import type { CommunityEventWithPartner } from "./types";

test("all states and DC have coverage; new markets add a single budgeted query per sync",()=>{
  assert.equal(US_EVENT_STATES.length,51);
  assert.equal(new Set(NATIONWIDE_DISCOVERY_MARKETS.map(m=>m.slug)).size,NATIONWIDE_DISCOVERY_MARKETS.length);
  const covered=new Set(["PA","NJ",...NATIONWIDE_DISCOVERY_MARKETS.map(m=>m.state)]);
  assert.equal(covered.size,51);
  assert.ok(NATIONWIDE_DISCOVERY_MARKETS.every(m=>m.max_queries_per_sync===1));
});
test("Serp search localizes and rotates single-anchor discovery intents",()=>{
  const market={...NATIONWIDE_DISCOVERY_MARKETS.find(m=>m.city==="Denver"),searches_performed_total:0} as CommunityMarketRow;
  assert.equal(buildMarketSerpLocation(market),"Denver, Colorado, United States");
  assert.notDeepEqual(buildMarketSearchQueries(market),buildMarketSearchQueries({...market,searches_performed_total:1}));
});
test("time parser uses organizer time and local zone, no invented end time",()=>{
  const ref=new Date("2026-12-19T14:00:00Z");
  assert.deepEqual(parseDiscoveryTiming({date:"Dec 20",time:"12:00 PM"},"America/New_York",ref),{
    startAt:"2026-12-20T17:00:00.000Z",endAt:null,localDay:"2026-12-20",timezone:"America/New_York",
  });
  assert.equal(parseDiscoveryTiming({date:"Dec 20",time:"11 AM – 2 PM"},"America/Los_Angeles",ref)?.endAt,"2026-12-20T22:00:00.000Z");
  assert.equal(parseDiscoveryTiming({date:"Jan 2",time:"1 PM"},"America/Denver",ref)?.startAt,"2027-01-02T20:00:00.000Z");
  assert.equal(parseDiscoveryTiming({date:"Dec 20"},"America/New_York",ref),null);
  assert.equal(parseDiscoveryTiming({date:"Dec 20 2025",time:"1 PM"},"America/New_York",ref),null);
  assert.equal(discoveredEventTimezone("TX","El Paso"),"America/Denver");
  assert.equal(explicitlyFree("Pet expo",""),false);
  assert.equal(explicitlyFree("Pet expo","Free admission"),true);
  assert.equal(explicitlyPetFriendly("Adoption fair",""),false);
});
test("national deduplication preserves same-name chain events in different cities",()=>{
  const base={title:"Adoption Fair",city:"Temple",state:"PA",venue_name:"PetSmart",start_at:"2026-12-20T17:00:00Z",timezone:"America/New_York"};
  const same=communityEventDedupeKeys({...base,title:"Adoption Fair at PetSmart"});
  assert.ok(same.some(key=>communityEventDedupeKeys(base).includes(key)));
  const distant=communityEventDedupeKeys({...base,city:"Denver",state:"CO"});
  assert.ok(distant.every(key=>!communityEventDedupeKeys(base).includes(key)));
});
test("search supports exact state, category, keywords and local calendar dates",()=>{
  const event={id:"1",title:"Dog Adoption Fair",status:"published",start_at:"2026-12-21T03:00:00Z",end_at:null,city:"Denver",state:"CO",timezone:"America/Denver",is_free:true,pet_friendly:false} as CommunityEventWithPartner;
  const filter=parseNationwideFilters(new URLSearchParams("state=Colorado&category=adoption_rescue&q=dog+fair&dateFrom=2026-12-20&dateTo=2026-12-20&freeOnly=true"));
  assert.equal(eventLocalDay(event),"2026-12-20");
  assert.ok(matchesNationwideEvent(event,filter,Date.parse("2026-12-19")));
  assert.equal(matchesNationwideEvent(event,{...filter,state:"PA"},Date.parse("2026-12-19")),false);
  assert.equal(matchesNationwideEvent(event,{...filter,petFriendlyOnly:true},Date.parse("2026-12-19")),false);
  assert.equal(matchesNationwideEvent(event,EMPTY_NATIONWIDE_FILTERS,Date.parse("2027-01-01")),false);
  assert.equal(milesBetweenEvents(39,-104,{latitude:39,longitude:-104}),0);
});
test("scheduled discovery preserves core market priority and serves never-synced national markets first",()=>{
  const m=(slug:string,tier:string,last:string|null)=>({slug,market_tier:tier,last_successful_sync_at:last,last_sync_attempt_at:last,sort_order:10} as CommunityMarketRow);
  assert.deepEqual(orderScheduledMarkets([m("national-a","expansion","2026-12-18"),m("local-growth","growth",null),m("national-b","expansion",null),m("local-core","core",null)]).map(x=>x.slug),["local-core","national-b","national-a","local-growth"]);
});

test("member-demand expansion accepts only valid city and state anchors",()=>{
  const market=memberDemandMarket("Quakertown","Pennsylvania",0);
  assert.equal(market?.state,"PA");
  assert.equal(market?.location_query,"Quakertown, Pennsylvania, United States");
  assert.equal(market?.max_queries_per_sync,1);
  assert.equal(memberDemandMarket("123 Street","PA",0),null);
  assert.equal(memberDemandMarket("Denver","XX",0),null);
});
