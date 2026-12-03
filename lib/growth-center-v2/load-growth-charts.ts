import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadCampusGrowth } from "@/lib/internship/campus-growth-data";
import { campusQuestProgress } from "@/lib/internship/campus-quests";
import { registrationWindow } from "./registration-intelligence";
import type { GrowthChartExtras, CampusChartCard, SavedGrowthGoal } from "./growth-chart-data";

type Actor={id:string;isSuperUser:boolean};
type Window=ReturnType<typeof registrationWindow>;
export async function loadGrowthCharts(actor:Actor,window:Window):Promise<GrowthChartExtras>{
 const issues:string[]=[];
 async function count(event:string,linked=false){
  try{
   let q=supabaseAdmin.from("growth_campaign_events").select("id",{count:"exact",head:true}).gte("created_at",window.start).lt("created_at",window.end);
   q=event==="signup"?q.or("event_type.eq.signup,event_type.like.signup_%"):q.eq("event_type",event);
   if(linked)q=event==="signup"?q.or("user_id.not.is.null,profile_id.not.is.null,customer_id.not.is.null"):q.not("booking_id","is",null);
   const {count,error}=await q;
   if(error||count===null)throw Error("unavailable");
   return count;
  }catch{issues.push("Campaign "+event+(linked?" identity links":" events")+" unavailable");return null;}
 }
 let goalsQuery=supabaseAdmin.from("growth_weekly_goals").select("id,label,metric_id,target,period_start,period_end,audience_scope,owner_user_id,campaign_id").eq("status","active").order("period_start",{ascending:false}).limit(40);
 if(!actor.isSuperUser)goalsQuery=goalsQuery.in("audience_scope",["manager","team"]).or("owner_user_id.is.null,owner_user_id.eq."+actor.id);
 const [views,clicks,visits,scans,leads,signupEvents,bookingEvents,linkedSignupEvents,linkedBookingEvents,campusData,campaignData,goalData]=await Promise.all([
  count("page_view"),count("click"),count("visit"),count("qr_scan"),count("lead"),count("signup"),count("booking"),count("signup",true),count("booking",true),
  loadCampusGrowth({actor:actor.isSuperUser?"supervisor":"manager",actorUserId:actor.id}).catch(()=>null),
  supabaseAdmin.from("growth_campaigns").select("campaign_slug,campaign_name,target_kpi").order("created_at",{ascending:false}).limit(100),
  goalsQuery,
 ]);
 let campus:CampusChartCard[]=[];
 const campusIssues=campusData?campusData.sourceIssues:["Campus growth records unavailable"];
 if(campusData){
  const eligibleIds=new Set(campusData.interns.filter(i=>!i.isTest&&["accepted","active","approved"].includes(i.status)&&i.portalEnabled!==false).map(i=>i.id));
  campus=campusData.cards.filter(card=>eligibleIds.has(card.internId)).map(card=>{
   const results=campusData.results.filter(r=>r.internId===card.internId);
   const progress=campusQuestProgress({card,opportunities:campusData.opportunities.filter(r=>r.internId===card.internId),leads:campusData.leads.filter(r=>r.internId===card.internId),links:campusData.links.filter(r=>r.internId===card.internId),missions:campusData.missions.filter(r=>r.internId===card.internId),results,sourceHealth:campusData.sourceHealth});
   return {id:card.internId,campus:card.campusName,intern:card.internName,avatar:card.avatarUrl,status:card.status,visits:campusData.sourceHealth.visits?card.visits:null,scans:campusData.sourceHealth.visits?card.scans:null,reportedPetParents:campusData.sourceHealth.results?card.petParents:null,reportedGuruApplications:campusData.sourceHealth.results?card.guruApplications:null,reportedBookings:campusData.sourceHealth.results?results.reduce((n,r)=>n+r.reportedBookings,0):null,milestones:progress.dataComplete?progress.earned:null,milestoneTotal:progress.total};
  });
 }
 if(campaignData.error)issues.push("Saved campaign goals unavailable");
 const campaigns=(campaignData.data||[]).filter(r=>typeof r.campaign_slug==="string").map(r=>({slug:String(r.campaign_slug),name:String(r.campaign_name||r.campaign_slug),target:String(r.target_kpi||"")}));
 if(goalData.error)issues.push("Saved growth goals unavailable");
 const goals:SavedGrowthGoal[]=(goalData.data||[]).map(r=>({id:String(r.id),label:String(r.label||r.metric_id),metric:String(r.metric_id),target:Number(r.target),start:String(r.period_start),end:String(r.period_end),scope:String(r.audience_scope),companyWide:!r.owner_user_id&&!r.campaign_id&&["manager","team"].includes(String(r.audience_scope))})).filter(r=>Number.isFinite(r.target)&&r.target>0);
 // Independent event counts are not a cohort funnel. Do not divide them.
 return {goals,campus,campusIssues,activity:{views,clicks,visits,scans,leads,signupEvents,bookingEvents,linkedSignupEvents,linkedBookingEvents,visitorToSignupRate:null,signupToBookingRate:null},campaigns,issues:[...new Set(issues)]};
}
