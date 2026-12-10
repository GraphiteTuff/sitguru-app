import test from "node:test";
import assert from "node:assert/strict";
import {ownerAccess,ownerWindow,matchedFunnel,sumRows,paidBooking} from "./model";
import type {AdminNavAccess} from "@/lib/admin/nav-access";
const all:AdminNavAccess={operations:true,financials:true,analytics_admin:true,growth_marketing:true,social_media:true};
test("executive and financial access fail closed independently",()=>{
 assert.deepEqual(ownerAccess(null),{admitted:false,executive:false,finance:false});
 const a={canAccessAdmin:true,canAccessFinancials:true,isSuperUser:false,role:"admin",modules:all};
 assert.equal(ownerAccess(a).executive,true);
 assert.equal(ownerAccess({...a,canAccessFinancials:false}).finance,false);
 assert.equal(ownerAccess({...a,modules:{...all,growth_marketing:false}}).executive,false);
 assert.equal(ownerAccess({...a,role:"support_admin"}).executive,false);
 assert.equal(ownerAccess({...a,canAccessAdmin:false}).finance,false);
});
test("custom local-day range across DST and invalid dates",()=>{
 const now=new Date("2026-12-10T20:00:00Z");
 const w=ownerWindow("custom","2026-03-07","2026-03-09",now);
 assert.equal(w.start,"2026-03-07T05:00:00.000Z");
 assert.equal(w.end,"2026-03-10T04:00:00.000Z");
 assert.equal(w.priorStart,"2026-03-04T05:00:00.000Z");
 assert.equal(ownerWindow("custom","2026-02-30","2026-03-09",now).selection,"last_30");
});
test("funnel is sequential, same-session, and does not infer bookings",()=>{
 const row=(session_id:string,event_name:string,created_at:string)=>({session_id,event_name,created_at});
 const events=[row("a","booking_cta_clicked","2026-12-10T10:03:00Z"),row("a","search_started","2026-12-10T10:02:00Z"),row("a","homepage_visit","2026-12-10T10:00:00Z"),row("b","search_started","2026-12-10T10:00:00Z"),row("b","homepage_visit","2026-12-10T10:01:00Z"),row("c","booking_cta_clicked","2026-12-10T10:03:00Z")];
 assert.deepEqual(matchedFunnel({rows:events,ok:true,issue:null}),{home:2,search:1,click:1,coverage:6,events:6});
 assert.equal(matchedFunnel({rows:events,ok:false,issue:"limit"}),null);
});
test("missing monetary values remain unavailable and paid requires timestamp",()=>{
 assert.equal(sumRows({rows:[],ok:false,issue:"error"},()=>0),null);
 assert.equal(sumRows({rows:[{amount:null}],ok:true,issue:null},()=>null),null);
 assert.equal(sumRows({rows:[],ok:true,issue:null},()=>null),0);
 assert.equal(paidBooking({status:"pending",paid_at:"2026-12-10T10:00:00Z"}),false);
 assert.equal(paidBooking({status:"paid",paid_at:"2026-12-10T10:00:00Z"}),true);
});
