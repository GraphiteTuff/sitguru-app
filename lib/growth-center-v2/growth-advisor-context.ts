import { isRegistrationComparison, REGISTRATION_COMPARISONS, countRegistrations, registrationOpportunities, registrationQualityCounts, registrationMarkets, type Registration, type MarketSupply, type RegistrationType } from "./registration-intelligence";

import { registrationGrowthChange, savedGoalProgress, type GrowthChartExtras } from "./growth-chart-data";

export type AdvisorSnapshot = {
  window:{period:string;start:string;end:string;priorStart:string;priorEnd:string;comparisonClamped?:boolean};
  current:Registration[];
  prior:Registration[];
  totalMembership:Record<RegistrationType,number|null>;
  activePartnerCount:number|null;
  partnerLeads:Registration[];
  marketSupply:MarketSupply[];
  missingBaselineLocations:number;
  supplyReliable:boolean;
  issues:string[];
  capturedAt:string;
};

const cleanLabel=(value:string)=>value.replace(/[^\p{L} .,'-]/gu,"").slice(0,100);

/** Only allowlisted aggregate data goes to the model. Never pass member records,
 * IDs, names, photos, contact info, street addresses or raw attribution tokens. */
export function buildGrowthAdvisorContext(snapshot:AdvisorSnapshot,charts?:GrowthChartExtras|null){
  const counts=countRegistrations(snapshot.current),prior=countRegistrations(snapshot.prior);
  const quality=registrationQualityCounts(snapshot.current);
  // Only mapped public geographic centers with clean place names enter AI context.
  const mapped=snapshot.current.filter(r=>r.geo&&/^[\p{L} .'-]{1,80}$/u.test(r.city)&&/^[A-Z]{2}$/.test(r.state));
  const unavailable=(table:string)=>snapshot.issues.some(issue=>issue.startsWith(table+" "));
  return {
    capturedAt:snapshot.capturedAt,
    period:snapshot.window.period,start:snapshot.window.start,end:snapshot.window.end,
    periodEnrollments:{guru:unavailable("gurus")?null:counts.guru,pet_parent:unavailable("profiles")||unavailable("user_roles")?null:counts.pet_parent,ambassador:unavailable("ambassadors")?null:counts.ambassador,partner:unavailable("partners")?null:counts.partner},
    comparablePrior:snapshot.window.period==="all"||snapshot.issues.length?null:prior,
    comparison:isRegistrationComparison(snapshot.window.period)?{...REGISTRATION_COMPARISONS[snapshot.window.period],priorStart:snapshot.window.priorStart,priorEnd:snapshot.window.priorEnd,clamped:Boolean(snapshot.window.comparisonClamped),total:registrationGrowthChange(snapshot.current.length,snapshot.prior.length,!snapshot.issues.length)}:null,
    currentEligibleMembership:snapshot.totalMembership,
    activePartners:snapshot.activePartnerCount,
    newPartnerApplications:unavailable("partner_applications")?null:snapshot.partnerLeads.length,
    attribution:{unknown:quality.untracked,linkedCampaigns:snapshot.current.filter(r=>Boolean(r.campaign)).length},
    knownMarkets:registrationMarkets(mapped).filter(m=>m.city&&m.state).slice(0,12).map(m=>({market:cleanLabel(m.label),counts:m.counts,total:m.total})),
    opportunities:registrationOpportunities(mapped,snapshot.marketSupply,snapshot.supplyReliable).map(m=>({market:cleanLabel(m.label),newEnrollments:m.total,bookableGurus:m.baseline?.bookableCount??null,registeredPetParents:m.baseline?.parentCount??null,action:m.action,reason:m.reason})),
    outreachActivity:charts?charts.activity:null,
    campusActivity:charts?{visibleInterns:charts.campus.length,reportedResultsAvailable:charts.campusIssues.length===0,reportedPetParents:charts.campus.every(c=>c.reportedPetParents!==null)?charts.campus.reduce((n,c)=>n+(c.reportedPetParents??0),0):null,reportedGuruApplications:charts.campus.every(c=>c.reportedGuruApplications!==null)?charts.campus.reduce((n,c)=>n+(c.reportedGuruApplications??0),0):null,scope:"Authorized assigned campus records; lifetime, self-reported outcomes, not verified conversions"}:null,
    savedCompanyGoals:charts?charts.goals.filter(g=>g.companyWide&&["guru_registrations","pet_parent_registrations","ambassador_registrations","partner_registrations","campaign_signups"].includes(g.metric)).map(g=>({metric:g.metric,target:g.target,start:g.start,end:g.end,progress:savedGoalProgress(g,snapshot)})):[],
    missingMarketplaceLocations:snapshot.missingBaselineLocations,
    unmappedEnrollments:snapshot.current.length-mapped.length,
    coverageComplete:snapshot.issues.length===0,
    notes:["Counts are role records, not unique people across roles.","Pet Parent enrollments include verified secondary role grants, not necessarily new people.","Current eligible membership is not a cumulative historical signup count.","A registration is not a booking or proof of demand. Partner applications are not registered partners. Unknown attribution cannot be credited to outreach.","Campaign activity counts are independent event records, not unique visitors or a conversion cohort. Conversion rates are unavailable. Campus results are self-reported and are not confirmed conversions."],
  };
}

export function growthAdvisorFallback(context:ReturnType<typeof buildGrowthAdvisorContext>){
  const n=context.periodEnrollments,t=context.currentEligibleMembership;
  const number=(v:number|null)=>v===null?"unavailable":String(v);
  return [
    "Reporting window (Eastern Time): "+new Date(context.start).toLocaleDateString("en-US",{timeZone:"America/New_York"})+" through "+new Date(Date.parse(context.end)-1).toLocaleDateString("en-US",{timeZone:"America/New_York"})+".",
    "Selected-period enrollments: "+number(n.guru)+" Gurus, "+number(n.pet_parent)+" Pet Parents, "+number(n.ambassador)+" Ambassadors, "+number(n.partner)+" Partners.",
    ...(context.comparison?["Comparison: "+context.comparison.current+" vs "+context.comparison.prior+". "+(context.comparison.total.delta===null?"Reporting incomplete.":String(context.comparison.total.delta)+" change in enrollments. "+(context.comparison.total.percent===null?"No nonzero prior baseline.":context.comparison.total.percent.toFixed(1)+"% change."))]:[]),
    "Current eligible membership: "+number(t.guru)+" Gurus, "+number(t.pet_parent)+" Pet Parents, "+number(t.ambassador)+" Ambassadors, "+number(t.partner)+" Partners.",
    "Acquisition coverage: "+context.attribution.unknown+" not attributed; "+context.attribution.linkedCampaigns+" linked to a campaign. Active partners: "+number(context.activePartners)+".",
    ...context.opportunities.slice(0,3).map(m=>m.market+": "+m.action+". "+m.reason),
    context.coverageComplete?"Confirm service availability and attribution before assigning work.":"Reporting coverage is incomplete; verify missing sources before setting targets.",
  ].join("\n\n");
}


/** Interpret explicit date requests without letting model-generated dates override reporting windows. */
export function resolveAdvisorPeriod(question:string, selected:string="week"){
  const q=question.toLowerCase();
  if(/\b(lytd|ytd|(last|previous|this|current) year[ -]to[ -]date|year[ -]to[ -]date)\b/.test(q))return "lytd";
  if(/\b(lmtd|mtd|(last|previous|this|current) month[ -]to[ -]date|month[ -]to[ -]date)\b/.test(q))return "lmtd";
  if(/\b(lwtd|wtd|(last|previous|this|current) week[ -]to[ -]date|week[ -]to[ -]date)\b/.test(q))return "lwtd";
  if(/\b(all[ -]time|lifetime|since (sitguru )?(launched|began|started))\b/.test(q))return "all";
  if(/\b(last|past|previous)\s+90\s+days?\b/.test(q))return "last_90";
  if(/\b(last|past|previous)\s+30\s+days?\b/.test(q))return "last_30";
  if(/\b(last|past|previous)\s+7\s+days?\b/.test(q))return "last_7";
  if(/\b(last|previous)\s+week\b/.test(q))return "last_week";
  if(/\b(this|current)\s+week\b/.test(q))return "week";
  if(/\btoday\b/.test(q))return "today";
  return ["week","last_week","today","last_7","last_30","last_90","all","lwtd","lmtd","lytd"].includes(selected)?selected:"week";
}
