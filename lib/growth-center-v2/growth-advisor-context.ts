import { countRegistrations, registrationOpportunities, registrationQualityCounts, registrationMarkets, type Registration, type MarketSupply, type RegistrationType } from "./registration-intelligence";

type AdvisorSnapshot = {
  window:{period:string;start:string;end:string;priorStart:string;priorEnd:string};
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

const cleanLabel=(value:string)=>value.replace(/[^\p{L}\p{N} .,'-]/gu,"").slice(0,100);

/** Only allowlisted aggregate data goes to the model. Never pass member records,
 * IDs, names, photos, contact info, street addresses or raw attribution tokens. */
export function buildGrowthAdvisorContext(snapshot:AdvisorSnapshot){
  const counts=countRegistrations(snapshot.current),prior=countRegistrations(snapshot.prior);
  const quality=registrationQualityCounts(snapshot.current);
  const unavailable=(table:string)=>snapshot.issues.some(issue=>issue.startsWith(table+" "));
  return {
    capturedAt:snapshot.capturedAt,
    period:snapshot.window.period,start:snapshot.window.start,end:snapshot.window.end,
    periodEnrollments:{guru:unavailable("gurus")?null:counts.guru,pet_parent:unavailable("profiles")||unavailable("user_roles")?null:counts.pet_parent,ambassador:unavailable("ambassadors")?null:counts.ambassador,partner:unavailable("partners")?null:counts.partner},
    comparablePrior:snapshot.window.period==="all"||snapshot.issues.length?null:prior,
    currentEligibleMembership:snapshot.totalMembership,
    activePartners:snapshot.activePartnerCount,
    newPartnerApplications:unavailable("partner_applications")?null:snapshot.partnerLeads.length,
    attribution:{unknown:quality.untracked,linkedCampaigns:snapshot.current.filter(r=>Boolean(r.campaign)).length},
    knownMarkets:registrationMarkets(snapshot.current).filter(m=>m.city&&m.state).slice(0,12).map(m=>({market:cleanLabel(m.label),counts:m.counts,total:m.total})),
    opportunities:registrationOpportunities(snapshot.current,snapshot.marketSupply,snapshot.supplyReliable).map(m=>({market:cleanLabel(m.label),newEnrollments:m.total,bookableGurus:m.baseline?.bookableCount??null,registeredPetParents:m.baseline?.parentCount??null,action:m.action,reason:m.reason})),
    missingMarketplaceLocations:snapshot.missingBaselineLocations,
    coverageComplete:snapshot.issues.length===0,
    notes:["Counts are role records, not unique people across roles.","Pet Parent enrollments include verified secondary role grants, not necessarily new people.","Current eligible membership is not a cumulative historical signup count.","A registration is not a booking or proof of demand. Partner applications are not registered partners. Unknown attribution cannot be credited to outreach."],
  };
}

export function growthAdvisorFallback(context:ReturnType<typeof buildGrowthAdvisorContext>){
  const n=context.periodEnrollments,t=context.currentEligibleMembership;
  const number=(v:number|null)=>v===null?"unavailable":String(v);
  return [
    "Selected-period enrollments: "+number(n.guru)+" Gurus, "+number(n.pet_parent)+" Pet Parents, "+number(n.ambassador)+" Ambassadors, "+number(n.partner)+" Partners.",
    "Current eligible membership: "+number(t.guru)+" Gurus, "+number(t.pet_parent)+" Pet Parents, "+number(t.ambassador)+" Ambassadors, "+number(t.partner)+" Partners.",
    ...context.opportunities.slice(0,3).map(m=>m.market+": "+m.action+". "+m.reason),
    context.coverageComplete?"Confirm service availability and attribution before assigning work.":"Reporting coverage is incomplete; verify missing sources before setting targets.",
  ].join("\n\n");
}
