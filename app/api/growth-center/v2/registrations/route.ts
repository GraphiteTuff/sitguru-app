import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUser, mobileCorsHeaders, optionsWithMobileCors } from "@/lib/supabase/request-auth";
import { resolveAdminIdentityForUser } from "@/lib/admin/access";
import { canUseGrowthPortal } from "@/lib/admin/growth/access";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import { isRegistrationComparison,REGISTRATION_COMPARISONS,registrationTrend,registrationMonthlyTrend,countRegistrations, registrationMapPoints, registrationQualityCounts } from "@/lib/growth-center-v2/registration-intelligence";

export const dynamic="force-dynamic";
export function OPTIONS(req:NextRequest){return optionsWithMobileCors(req);}
function json(req:NextRequest,body:unknown,status=200){
  return NextResponse.json(body,{status,headers:{...mobileCorsHeaders(req),"Cache-Control":"private, no-store"}});
}
export async function GET(req:NextRequest){
  const resolved=await resolveRequestUser(req);
  if(!resolved)return json(req,{error:"Sign in required."},401);
  if(!resolved.user.email_confirmed_at)return json(req,{error:"Confirm your email before viewing registrations."},403);
  const actor=await resolveAdminIdentityForUser(resolved.user);
  // Unlike the aggregate Insights endpoint, identified registrations are not for interns.
  if(!actor||!canUseGrowthPortal(actor))return json(req,{error:"Growth Manager or Super Admin access required."},403);
  try{
    const snapshot=await loadRegistrationIntelligence(req.nextUrl.searchParams.get("period")||"week");
    const w=snapshot.window;
    const comparison=isRegistrationComparison(w.period)?{...REGISTRATION_COMPARISONS[w.period],start:w.start,end:w.end,priorStart:w.priorStart,priorEnd:w.priorEnd,clamped:Boolean(w.comparisonClamped),complete:snapshot.issues.length===0,priorCounts:countRegistrations(snapshot.prior),currentTrend:w.period==="lytd"?registrationMonthlyTrend(snapshot.current,w.end,w.start):registrationTrend(snapshot.current,w.start,w.end),priorTrend:w.period==="lytd"?registrationMonthlyTrend(snapshot.prior,w.priorEnd,w.priorStart):registrationTrend(snapshot.prior,w.priorStart,w.priorEnd)}:null;
    return json(req,{
      period:snapshot.window.period,comparison,
      counts:countRegistrations(snapshot.current),
      total:snapshot.current.length,
      totalMembership:snapshot.totalMembership,activePartnerCount:snapshot.activePartnerCount,
      points:registrationMapPoints(snapshot.current),
      recent:snapshot.current.slice(0,30).map(r=>({type:r.type,memberName:r.memberName,photoUrl:r.photoUrl,createdAt:r.createdAt,city:r.city,state:r.state,zip:r.zip,source:r.source,sourceEvidence:r.sourceEvidence,locationNote:r.locationNote,enrollmentBasis:r.enrollmentBasis})),
      quality:registrationQualityCounts(snapshot.current),
      issues:snapshot.issues,capturedAt:snapshot.capturedAt,
    });
  }catch{return json(req,{error:"Registration intelligence is temporarily unavailable."},503);}
}
