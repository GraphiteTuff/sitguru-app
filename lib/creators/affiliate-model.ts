export const WAVE_CAMPAIGN = 'wave-podcast';
export const WAVE_CODE = 'WAVE';
export const WAVE_LINK = 'https://www.sitguru.com/go/wave-podcast';
export const WAVE_TAG = { source:'wave', medium:'podcast', campaign:WAVE_CAMPAIGN, content:'' } as const;
export type AffiliateReferral = {member_role:string;status:string;amount_cents:number;assistance_status:string};
export function affiliateSummary(rows: readonly AffiliateReferral[]) {
  const roles = {pet_parent:0,guru:0,ambassador:0,both:0};
  let pending=0,approved=0,paid=0,awaitingContact=0,contacted=0,completed=0,rejected=0;
  for(const r of rows){
    if(Object.hasOwn(roles,r.member_role)) roles[r.member_role as keyof typeof roles]++;
    if(r.status==='pending')pending++;
    if(r.status==='approved')approved+=r.amount_cents;
    if(r.status==='paid')paid+=r.amount_cents;
    if(r.status==='rejected')rejected++;
    if(r.assistance_status==='awaiting_contact')awaitingContact++;
    if(r.assistance_status==='contacted')contacted++;
    if(r.assistance_status==='completed')completed++;
  }
  return {registrations:rows.length,roles,pending,approved,paid,awaitingContact,contacted,completed,rejected};
}
export const isWaveCode = (value:unknown) => typeof value==='string' && value.trim().toUpperCase()===WAVE_CODE;
export const dollars = (cents:number) => (cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
