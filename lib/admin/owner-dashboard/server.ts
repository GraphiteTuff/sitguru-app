import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAdminIdentity } from "@/lib/admin/access";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import { REGISTRATION_TYPES, REGISTRATION_STYLE, countRegistrations, registrationTrend, registrationMonthlyTrend } from "@/lib/growth-center-v2/registration-intelligence";
import { loadMarketDensity } from "@/lib/admin/load-market-density";
import { loadSocialConnectorStatus } from "@/lib/growth-center-v2/social-connectors";
import { loadSocialIntelligenceSnapshot } from "@/lib/social-intelligence/dashboard";
import { loadAiSearchReport } from "@/lib/ai-search/server";
import { PLATFORMS } from "@/lib/ai-search/model";
import { contractorAttentionCounts } from "@/lib/staff-time/attention-counts";
import { ownerAccess,ownerWindow,str,number,countRows,sumRows,status,paidBooking,matchedFunnel,categoryTotals,type Row,type ReadResult,type Metric,type OwnerWindow } from "./model";
type Filter={key:string;op:"eq"|"in"|"gte"|"lt"|"is";value:string|boolean|null|string[]};
const MAX_ROWS=20000;
async function rows(table:string,columns:string,filters:Filter[]=[],order="id"):Promise<ReadResult>{
 const data:Row[]=[];
 try{for(let offset=0;offset<MAX_ROWS;offset+=500){
  let q=supabaseAdmin.from(table).select(columns).order(order).range(offset,offset+499);
  for(const f of filters){if(f.op==="eq")q=q.eq(f.key,f.value);else if(f.op==="in"&&Array.isArray(f.value))q=q.in(f.key,f.value);else if(f.op==="gte")q=q.gte(f.key,f.value);else if(f.op==="lt")q=q.lt(f.key,f.value);else if(f.op==="is"&&(f.value===null||typeof f.value==="boolean"))q=q.is(f.key,f.value);}
  const {data:page,error}=await q;
  if(error)return {rows:[],ok:false,issue:table+" unavailable"};
  const batch=(page||[]) as unknown as Row[];data.push(...batch);
  if(batch.length<500)return {rows:data,ok:true,issue:null};
 }
 return {rows:[],ok:false,issue:table+" exceeded reporting limit"};
 }catch{return {rows:[],ok:false,issue:table+" unavailable"};}
}
function windowFilter(w:OwnerWindow,key="created_at"):Filter[]{return [{key,op:"gte",value:w.start},{key,op:"lt",value:w.end}];}
const eq=(key:string,value:string|boolean):Filter=>({key,op:"eq",value});
const within=(key:string,value:string[]):Filter=>({key,op:"in",value});
const nil=(key:string):Filter=>({key,op:"is",value:null});
function dateFilter(w:OwnerWindow,key:string):Filter[]{
 const next=new Date(Date.parse(w.endDay+"T12:00:00Z")+86400000).toISOString().slice(0,10);
 return [{key,op:"gte",value:w.startDay},{key,op:"lt",value:next}];
}
async function exact(table:string,filters:Filter[]=[]):Promise<number|null>{
 try{let q=supabaseAdmin.from(table).select("*",{head:true,count:"exact"});
 for(const f of filters){if(f.op==="eq")q=q.eq(f.key,f.value);else if(f.op==="in"&&Array.isArray(f.value))q=q.in(f.key,f.value);else if(f.op==="gte")q=q.gte(f.key,f.value);else if(f.op==="lt")q=q.lt(f.key,f.value);else if(f.op==="is"&&(f.value===null||typeof f.value==="boolean"))q=q.is(f.key,f.value);}
 const {count,error}=await q;return error?null:count??null;}catch{return null;}
}
const m=(label:string,value:number|null,detail:string,href:string,tone:Metric["tone"]="blue",unit?:Metric["unit"],prior?:number|null):Metric=>({label,value,detail,href,tone,unit,prior});
const closed=(r:Row)=>["closed","resolved","done","completed","cancelled","canceled"].includes(status(r));
const bookStatus=(r:Row)=>status(r)||status(r,"booking_status")||"pending";
async function loadFinance(w:OwnerWindow){
 const [payments,accounts,items,bank,manual,payroll]=await Promise.all([
  rows("booking_payments","id,booking_id,status,currency,amount_cents,marketplace_support_cents,paid_at",windowFilter(w,"paid_at")),
  rows("admin_plaid_accounts","id,account_id,item_id,name,official_name,subtype,current_balance,iso_currency_code,is_business_account,updated_at,plaid_environment",[eq("plaid_environment","production")]),
  rows("admin_plaid_items","id,item_id,institution_id,created_at,transactions_last_synced_at,plaid_environment",[eq("plaid_environment","production")]),
  rows("admin_plaid_transactions","id,account_id,item_id,transaction_id,amount,iso_currency_code,date,pending,removed_at,is_excluded_from_reports,review_status,sitguru_category,sitguru_category_type",[...dateFilter(w,"date"),nil("removed_at")]),
  rows("expense_ledger","id,expense_date,amount,category",dateFilter(w,"expense_date")),
  rows("staff_payment_records","id,amount_cents,currency,status,paid_on",[...dateFilter(w,"paid_on"),eq("status","paid")]),
 ]);
 const settled=payments.rows.filter(paidBooking);
 const paymentSource={...payments,rows:settled,ok:payments.ok&&settled.every(r=>str(r.currency).toLowerCase()==="usd")};
 const cents=(key:string)=>(r:Row)=>{const n=number(r[key]);return n===null?null:n/100;};
 const newest=new Map<string,Row>();
 for(const item of items.rows){const key=str(item.institution_id)||str(item.item_id);const old=newest.get(key);if(!old||str(item.created_at)>str(old.created_at))newest.set(key,item);}
 const activeItems=new Set([...newest.values()].map(i=>str(i.item_id)));
 const business=new Map<string,Row>();
 for(const a of accounts.rows){
  if(!activeItems.has(str(a.item_id))||!["checking","savings"].includes(str(a.subtype).toLowerCase())||!(a.is_business_account===true||/business/i.test(str(a.name)+" "+str(a.official_name))))continue;
  const id=str(a.account_id),old=business.get(id);if(id&&(!old||str(a.updated_at)>str(old.updated_at)))business.set(id,a);
 }
 const ba=[...business.values()];
 const bankConnected=accounts.ok&&items.ok&&ba.length>0&&ba.every(a=>str(a.iso_currency_code).toUpperCase()==="USD");
 const balance=sumRows({rows:ba,ok:bankConnected,issue:null},r=>number(r.current_balance));
 const latestBank=[...newest.values()].filter(i=>ba.some(a=>a.item_id===i.item_id)).map(i=>str(i.transactions_last_synced_at)).filter(Boolean).sort().at(-1)||null;
 const seen=new Set<string>();
 const posted=bank.rows.filter(r=>{const a=business.get(str(r.account_id)),id=str(r.transaction_id);if(!a||a.item_id!==r.item_id||r.pending!==false||r.is_excluded_from_reports===true||!id||seen.has(id))return false;seen.add(id);return true;});
 const bankSource={rows:posted,ok:bankConnected&&bank.ok&&posted.every(r=>str(r.iso_currency_code).toUpperCase()==="USD"),issue:null};
 const bankIn=sumRows(bankSource,r=>{const n=number(r.amount);return n===null?null:Math.max(0,-n);});
 const bankOut=sumRows(bankSource,r=>{const n=number(r.amount);return n===null?null:Math.max(0,n);});
 const reviewed=posted.filter(r=>["reviewed","auto_categorized"].includes(status(r,"review_status"))&&status(r,"sitguru_category_type")==="expense");
 const expenseSource={...bankSource,rows:reviewed};
 const expenses=sumRows(expenseSource,r=>{const n=number(r.amount);return n===null?null:Math.abs(n);});
 const categories=expenseSource.ok?categoryTotals(reviewed,"sitguru_category",r=>{const n=number(r.amount);return n===null?null:Math.abs(n);}):null;
 const paidStaff=sumRows({...payroll,ok:payroll.ok&&payroll.rows.every(r=>str(r.currency).toLowerCase()==="usd")},cents("amount_cents"));
 return {metrics:[
  m("Business cash balance",balance,"Current linked business accounts; not period-end","/admin/financials/plaid","green","money"),
  m("Captured booking value",sumRows(paymentSource,cents("amount_cents")),"Paid booking records before refunds; not company revenue","/admin/payments","blue","money"),
  m("Marketplace support",sumRows(paymentSource,cents("marketplace_support_cents")),"Recorded support component before refunds and processing fees","/admin/financials","violet","money"),
  m("Reviewed bank expenses",expenses,"Posted business expenses classified for reporting","/admin/financials/profit-loss","amber","money"),
  m("Posted bank cash in",bankIn,"Includes deposits, funding and transfers","/admin/financials/cash-flow","teal","money"),
  m("Posted bank cash out",bankOut,"Includes transfers and expenses","/admin/financials/cash-flow","rose","money"),
  m("Net bank movement",bankIn===null||bankOut===null?null:bankIn-bankOut,"Cash in minus cash out; not operating profit","/admin/financials/cash-flow","blue","money"),
  m("Manual expense ledger",sumRows(manual,r=>number(r.amount)),"Separate ledger; do not add to bank expenses without reconciliation","/admin/financials/profit-loss","amber","money"),
  m("Team payments recorded",paidStaff,"Paid compensation records in selected dates","/admin/hr/people/payments","violet","money"),
  m("Reconciled operating profit",null,"Open Profit & Loss for reconciliation; not inferred from cash flow","/admin/financials/profit-loss","blue","money"),
 ],categories,latestBank,bankConnected,issues:[payments,accounts,items,bank,manual,payroll].map(s=>s.issue).filter((s):s is string=>Boolean(s)),cashFlow:[{label:"Cash in",value:bankIn},{label:"Cash out",value:bankOut}]};
}
async function loadExecutive(w:OwnerWindow,financeAllowed:boolean){
 const since=windowFilter(w),now=new Date().toISOString();
 const [registration,market,ai,social,connectors,bookings,traffic,followups,crm,team,interns,hours,content,reads,creators,rewards,checks,disputes,tickets,unread,reviewQueue,guruQueue,referralConflicts,approvals,campaigns,reviewCount]=await Promise.all([
  loadRegistrationIntelligence(w.selection,new Date(),w).catch(()=>null),
  loadMarketDensity().catch(()=>null),
  loadAiSearchReport(30,{start:w.start,end:w.end}).catch(()=>null),
  loadSocialIntelligenceSnapshot({filters:{preset:"custom",startIso:w.start,endIso:w.end,priorStartIso:w.priorStart,priorEndIso:w.priorEnd,platform:"all",audience:"all",campaignId:null,timezone:"America/New_York"}}).catch(()=>null),
  loadSocialConnectorStatus().catch(()=>null),
  rows("bookings","id,status,booking_status,created_at",since),
  rows("analytics_events","id,event_name,session_id,source,created_at",[...since,within("event_name",["homepage_visit","search_page_visit","search_started","booking_cta_clicked","homepage_gurus_load_failed"])]),
  rows("pack_followups","id,status,due_at,escalation_status"),
  rows("pack_crm_relationships","relationship_key,stage,member_type",[],"relationship_key"),
  exact("staff_engagements",[eq("status","active")]),
  exact("internship_interns",[within("status",["active","accepted","approved","onboarded","awaiting_onboarding"])]),
  rows("staff_time_entries","id,hours,status,worked_on",dateFilter(w,"worked_on")),
  exact("reads_content",[eq("status","published"),nil("archived_at")]),
  rows("reads_analytics_events","id,event_name,created_at",since),
  exact("creator_network_profiles",[eq("active",true)]),
  rows("pawperks_referral_relationships","id,status,referral_stage,reward_status,created_at",since),
  rows("guru_background_checks","id,status"),rows("dispute_cases","id,status"),rows("support_tickets","id,status"),
  exact("messages",[eq("is_read",false),eq("recipient_role","admin"),eq("is_deleted",false)]),
  exact("booking_reviews",[within("moderation_status",["pending","pending_review","needs_review"])]),
  rows("gurus","id,status,application_status,is_bookable,is_public,is_active,is_archived,is_demo,is_test_account,admin_status"),
  exact("pawperks_referral_conflicts",[within("status",["open","pending","needs_review"])]),
  financeAllowed?contractorAttentionCounts().catch(()=>null):null,
  exact("growth_campaigns",[eq("status","active")]),exact("booking_reviews",since)
 ]);
 const cleanGuru=(r:Row)=>r.is_archived!==true&&r.is_demo!==true&&r.is_test_account!==true&&!["archived","deleted","spam","likely_spam","test","test_account","demo"].includes(status(r,"admin_status"));
 const pendingGurus=countRows(guruQueue,r=>cleanGuru(r)&&["new","reviewing","needs_info","verification_pending","pending","submitted"].includes(status(r,"application_status")));
 const bookable=countRows(guruQueue,r=>cleanGuru(r)&&r.is_bookable===true&&r.is_active!==false&&r.is_public!==false);
 const current=registration?countRegistrations(registration.current):null,prior=registration?countRegistrations(registration.prior):null;
 const membership=REGISTRATION_TYPES.map((k,i)=>{
  const total=registration?.totalMembership[k]??null;
  return m(REGISTRATION_STYLE[k].label,total,total===null?"Membership source unavailable":current?current[k]+" new in selected period · current eligible members":"Current eligible members",["/admin/gurus","/admin/petparents","/admin/ambassadors","/admin/partners"][i],["green","blue","violet","amber"][i] as Metric["tone"]);
 });
 const registrationReliable=Boolean(registration&&REGISTRATION_TYPES.every(k=>registration.totalMembership[k]!==null));
 const days=(Date.parse(w.end)-Date.parse(w.start))/86400000;
 const trend=registrationReliable&&registration?(days>90?registrationMonthlyTrend(registration.current,w.end,w.selection==="all"?undefined:w.start):registrationTrend(registration.current,w.start,w.end)):[];
 const growth=REGISTRATION_TYPES.map((k,i)=>m(REGISTRATION_STYLE[k].label+" added",registrationReliable&&current?current[k]:null,"New registration records in selection",membership[i].href,membership[i].tone,undefined,w.selection==="all"||!registrationReliable?null:prior?.[k]??null));
 const sourceMap=new Map<string,number>();
 if(registrationReliable&&registration)for(const r of registration.current)sourceMap.set(r.source,(sourceMap.get(r.source)||0)+1);
 const signupSources=[...sourceMap].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
 const home=countRows(traffic,r=>r.event_name==="homepage_visit"),searches=countRows(traffic,r=>r.event_name==="search_started"),clicks=countRows(traffic,r=>r.event_name==="booking_cta_clicked");
 const openTasks=countRows(followups,r=>!closed(r)),overdue=countRows(followups,r=>!closed(r)&&str(r.due_at)!==""&&str(r.due_at)<now);
 const booked=countRows(bookings),completed=countRows(bookings,r=>["complete","completed"].includes(bookStatus(r))),pending=countRows(bookings,r=>["requested","pending","review","open"].includes(bookStatus(r))),canceled=countRows(bookings,r=>["cancelled","canceled","declined","refunded","failed"].includes(bookStatus(r)));
 const aiRows=PLATFORMS.map(p=>({label:p.name,kind:p.kind,color:p.color,value:ai?.complete.visits?ai.stats.find(s=>s.id===p.id)?.sessions??null:null,signups:ai?.complete.visits&&ai.complete.signups?ai.stats.find(s=>s.id===p.id)?.signups??null:null}));
 const aiSessions=ai?.complete.visits?aiRows.filter(p=>p.kind==="AI assistant").reduce((n,p)=>n+(p.value??0),0):null;
 const searchSessions=ai?.complete.visits?aiRows.filter(p=>p.kind==="Search engine").reduce((n,p)=>n+(p.value??0),0):null;
 const aiSignups=ai?.complete.visits&&ai.complete.signups?aiRows.filter(p=>p.kind==="AI assistant").reduce((n,p)=>n+(p.signups??0),0):null;
 const approvedHours=sumRows({...hours,rows:hours.rows.filter(r=>["approved","locked","paid"].includes(status(r)))},r=>number(r.hours));
 const socialAvailable=Boolean(social&&!social.sourceCoverage.truncated&&!social.notices.some(n=>/unavailable|could not|failed|reporting limit|incomplete/i.test(n)));
 const summary=[...membership,m("Bookings created",booked,"Booking requests created in period","/admin/bookings","teal"),m("Tracked homepage visits",home,"Visit events, not unique people","/admin/analytics","violet"),m("Active staff engagements",team,"Current contractor/team engagements","/admin/hr/people","blue"),m("Open follow-ups",openTasks,"Current CRM follow-up queue","/admin/pack-followups","amber")];
 const operations=[m("Bookable Gurus",bookable,"Current eligible public bookable supply","/admin/gurus","green"),m("Bookings completed",completed,"Created in selection; current completed status","/admin/bookings","teal"),m("Bookings pending",pending,"Created in selection; current requested/pending status","/admin/bookings","amber"),m("Bookings canceled / failed",canceled,"Created in selection; current terminal status","/admin/bookings","rose"),m("Reviews received",reviewCount,"Review records created in period","/admin/reviews","violet"),m("Open support tickets",countRows(tickets,r=>!closed(r)),"Current open support cases","/admin/support","blue")];
 const attention=[
  m("Guru approvals",pendingGurus,"Current review queue","/admin/guru-approvals","amber"),m("Unread Admin messages",unread,"Current unread messages to Admin","/admin/messages","rose"),m("Overdue follow-ups",overdue,"Current open tasks past due","/admin/pack-followups","rose"),
  ...(financeAllowed?[m("Hours awaiting approval",approvals?.available?approvals.hoursAwaitingApproval:null,"Current submitted periods","/admin/hr/people/payments","amber"),m("Team payments awaiting release",approvals?.available?approvals.awaitingPayment:null,"Current approved / processing periods","/admin/hr/people/payments","violet")]:[]),
  m("Background checks pending",countRows(checks,r=>["invited","pending","in_progress","consider","review","suspended"].includes(status(r))),"Current in-progress or review checks","/admin/background-checks","amber"),m("Review moderation",reviewQueue,"Current pending moderation","/admin/reviews","amber"),m("Open disputes",countRows(disputes,r=>!closed(r)),"Current unresolved disputes","/admin/disputes","rose"),m("Referral conflicts",referralConflicts,"Current open referral conflicts","/admin/referrals","rose")
 ];
 const marketing=[m("Search starts",searches,"Tracked search-start events","/admin/analytics","blue"),m("Booking CTA clicks",clicks,"Tracked clicks, not paid bookings","/admin/analytics","teal"),m("Active campaigns",campaigns,"Current active campaigns","/admin/sales-marketing","violet"),m("Social post views",social?.postViews??null,"Latest cumulative provider views of catalog posts, not unique or period views","/admin/growth/social-intelligence","blue"),m("Social interactions",social?.postEngagements??null,"Available lifetime likes, comments, shares and saves","/admin/growth/social-intelligence","violet"),m("Social link clicks",socialAvailable?social!.total.linkClicks:null,"Tracked campaign link-click events","/admin/growth/social-intelligence","teal"),m("AI assistant sessions",aiSessions,"Signed attributed first-party sessions; not recommendations","/admin/growth/ai-search-intelligence","violet"),m("Search engine sessions",searchSessions,"Signed Google/Bing referral sessions","/admin/growth/ai-search-intelligence","green"),m("AI-attributed registrations",aiSignups,"Matched Pet Parent registrations within attribution window","/admin/growth/ai-search-intelligence","teal")];
 const workforce=[m("Staff engagements",team,"Current active engagements","/admin/hr/people","blue"),m("Interns in pipeline",interns,"Active, accepted or onboarding interns","/admin/internship","violet"),m("Approved / locked hours",approvedHours,"Recorded approved, locked or paid hours worked in selection","/admin/hr/people","teal","hours")];
 const community=[m("CRM tracked relationships",countRows(crm),"Current tracked CRM overlays, not all members","/admin/pack-crm","blue"),m("Open follow-ups",openTasks,"Current pending follow-up tasks","/admin/pack-followups","amber"),m("Referral records",countRows(rewards),"Relationships created in period","/admin/referrals","violet"),m("Qualified referral records",countRows(rewards,r=>["qualified","first_booking","reward_approved","reward_paid"].includes(status(r,"referral_stage"))),"Current stage of selected-period referrals","/admin/referrals","green"),m("Active creators",creators,"Current creator profiles","/admin/creators","violet"),m("Published Reads content",content,"Current published non-archived content","/admin/growth/reads","blue"),m("Reads & Listens page views",countRows(reads,r=>r.event_name==="page_view"),"Recorded page views in selection","/admin/growth/reads","teal"),m("Reads partner CTA clicks",countRows(reads,r=>r.event_name==="partner_cta_click"),"Tracked partner link clicks","/admin/growth/reads","green")];
 const systems=[m("Homepage load failures",countRows(traffic,r=>r.event_name==="homepage_gurus_load_failed"),"Reported client load failures, not uptime","/admin/website","rose"),m("Connected social sources",connectors?connectors.filter(c=>c.status==="connected").length:null,"Current provider connection status","/admin/growth/social-intelligence","teal"),m("Public Guru search profiles",ai?.publicProfiles??null,"Current eligible public SEO directory","/admin/growth/ai-search-intelligence","blue"),m("Eligible local search pages",ai?.eligiblePages??null,"Current city/service combinations with public profiles","/admin/growth/ai-search-intelligence","violet")];
 const issues=[...(registration?.issues||(!registration?["Registration intelligence unavailable"]:[])),...(market?.issues||(!market?["Market density unavailable"]:[])),...[bookings,traffic,followups,crm,hours,reads,rewards,checks,disputes,tickets,guruQueue].map(r=>r.issue).filter((s):s is string=>Boolean(s)),...(!ai||Object.values(ai.complete).some(v=>!v)?["AI search source incomplete or unavailable"]:[]),...(!socialAvailable?["Social attribution has limited or unavailable source coverage"]:[])];
 return {summary,growth,trend,signupSources,market,aiRows,connectors:connectors||[],socialAt:social?.postMetricsAt??null,marketing,operations,attention,workforce,community,systems,funnel:matchedFunnel(traffic),issues:[...new Set(issues)]};
}
export async function loadOwnerDashboard(input:{period:string;start:string;end:string}){
 const actor=await getAdminIdentity(),access=ownerAccess(actor);
 if(!actor||!access.admitted)return null;
 const w=ownerWindow(input.period,input.start,input.end);
 const [executive,finance]=await Promise.all([access.executive?loadExecutive(w,access.finance):null,access.finance?loadFinance(w):null]);
 return {access,modules:actor.modules,role:actor.role,window:w,executive,finance,capturedAt:new Date().toISOString()};
}
export type OwnerDashboard=NonNullable<Awaited<ReturnType<typeof loadOwnerDashboard>>>;
