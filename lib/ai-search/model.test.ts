import test from "node:test";
import assert from "node:assert/strict";
import { sourceFor,identifyCrawler,publicLanding,aggregate,readObservation,observationDetails,observationQuery,NATIONAL_MARKET,NATIONAL_QUERIES } from "./model";
test("platforms use specific hosts before shared search hosts and reject spoofed/paid signals",()=>{
 assert.equal(sourceFor("gemini.google.com","","")?.platform,"gemini");
 assert.equal(sourceFor("copilot.microsoft.com","","")?.platform,"copilot");
 assert.equal(sourceFor("www.google.com","","")?.platform,"google");
 assert.equal(sourceFor("chatgpt.com.evil.example","",""),null);
 assert.equal(sourceFor("perplexity.ai","","cpc"),null);
 assert.equal(sourceFor("","claude","")?.platform,"claude");
 assert.equal(sourceFor("www.bing.com","","")?.platform,"bing");
 assert.equal(sourceFor("www.x.com","",""),null);
});
test("crawler tokens distinguish search, training and shared search engines",()=>{
 assert.equal(identifyCrawler("Mozilla (compatible; OAI-SearchBot/1.0)")?.purpose,"Search");
 assert.equal(identifyCrawler("GPTBot/1.0")?.purpose,"Training");
 assert.equal(identifyCrawler("Googlebot/2.1")?.platform,"google");
 assert.equal(identifyCrawler("Google-Extended"),null);
 assert.equal(identifyCrawler("fakeGPTBot"),null);
});
test("only public allowlisted landing paths are exposed",()=>{
 assert.equal(publicLanding("/admin/growth"),null);
 assert.equal(publicLanding("/guru/dashboard"),null);
 assert.equal(publicLanding("/guru/real-public-name"),"/guru/[profile]");
 assert.equal(publicLanding("/pet-sitters/quakertown-pa"),"/pet-sitters/quakertown-pa");
 assert.equal(publicLanding("/pet-sitters/missing-city"),null);
});
test("conversion matches unique sessions and verified identity-linked signup rows within 24 hours",()=>{
 const session="12345678-1234-4234-9234-123456789abc",date="2026-12-10T12:00:00Z";
 const visit={session_id:session,source:"chatgpt",created_at:date,page_path:"/search"};
 const signup={...visit,user_id:"one",created_at:"2026-12-10T13:00:00Z"};
 const r=aggregate([visit,visit],[signup,signup,{...signup,user_id:"two",source:"gemini"},{...signup,user_id:"three",created_at:"2026-12-12T13:00:00Z"}],[],[],true).stats[0];
 assert.equal(r.sessions,1);assert.equal(r.signups,1);assert.equal(r.rate,100);
 assert.equal(aggregate([visit],[signup],[],[],false).stats[0].rate,null);
 assert.equal(readObservation({created_at:date,source:"chatgpt",metadata:{location:"quakertown-pa",service:"pet-sitters",sitguru:true,competitors:["Rover","invalid"]}})?.competitors.length,1);
});

test("nationwide landing signals and staff observations accept valid state codes",()=>{
 assert.equal(publicLanding("/pet-sitters/jacksonville-fl"),"/pet-sitters/jacksonville-fl");
 assert.equal(publicLanding("/dog-walkers/us-state-ak"),"/dog-walkers/us-state-ak");
 assert.equal(publicLanding("/pet-sitters/dallas-xx"),null);
 const event={created_at:"2026-12-10T12:00:00Z",source:"gemini",metadata:{location:"honolulu-hi",service:"pet-sitters",sitguru:false,competitors:[]}};
 assert.equal(readObservation(event)?.location,"honolulu-hi");
 assert.equal(readObservation({...event,metadata:{...event.metadata,location:"unlisted-city-xx"}}),null);
});

test("national benchmark prompts are fixed and newer observations require consistent evidence",()=>{
 const query=NATIONAL_QUERIES[0].id;
 assert.equal(observationQuery(NATIONAL_MARKET,query),NATIONAL_QUERIES[0].query);
 assert.equal(observationQuery(NATIONAL_MARKET,"pet-sitters"),null);
 assert.equal(observationDetails(NATIONAL_MARKET,query,true,undefined,undefined),null);
 assert.equal(observationDetails(NATIONAL_MARKET,query,true,"absent",false),null);
 assert.equal(observationDetails(NATIONAL_MARKET,query,false,"absent",true),null);
 assert.deepEqual(observationDetails(NATIONAL_MARKET,query,true,"first",true),{outcome:"first",cited:true});
 assert.deepEqual(observationDetails("quakertown-pa","pet-sitters",true,undefined,undefined),{outcome:null,cited:null});
});
test("recommendation and citation denominators preserve legacy and unclear observations",()=>{
 const created_at="2026-12-19T12:00:00Z";
 const row=(source:string,metadata:Record<string,unknown>)=>({source,created_at,metadata});
 const base={location:NATIONAL_MARKET,service:NATIONAL_QUERIES[0].id};
 const checks=[
 row("chatgpt",{...base,sitguru:true,outcome:"first",cited:true}),
 row("chatgpt",{...base,sitguru:true,outcome:"unranked",cited:false}),
 row("chatgpt",{...base,sitguru:false,outcome:"absent",cited:false}),
 row("chatgpt",{location:"quakertown-pa",service:"pet-sitters",sitguru:true}),
 row("chatgpt",{location:"quakertown-pa",service:"pet-sitters",sitguru:true,outcome:"mention-only",cited:true}),
 row("gemini",{...base,sitguru:true,outcome:"first",cited:true}),
 row("chatgpt",{...base,sitguru:false,outcome:"first",cited:true}),
 ];
 const report=aggregate([],[],[],checks,true);
 assert.deepEqual(report.visibility.chatgpt,{checks:5,mentions:4,classified:4,firstKnown:3,first:1,citationKnown:4,citations:2});
 assert.equal(report.visibility.all.first,2);
 assert.equal(report.visibility.national[0].checks,3);
 assert.equal(report.visibility.national[1].checks,0);
 assert.equal(report.visibility.markets.find(m=>m.location==="quakertown-pa")?.firstKnown,1);
});
