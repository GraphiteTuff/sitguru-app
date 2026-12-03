/** Shared, pure membership logic for Admin, Growth Insights and registration intelligence. */
type Row = Record<string, unknown>;
const text=(value:unknown)=>typeof value==="string"?value.trim():"";
const roleKey=(value:unknown)=>text(value).toLowerCase().replace(/[_-]+/g," ").trim();
const parents=new Set(["customer","pet parent","parent","client"]);
const staff=new Set(["admin","super admin","super user","intern","manager","growth manager","social community manager","social growth manager","social media community growth manager","finance admin","staff"]);
export function isPetParentRole(role:string,accountType="",signupRole=""){
  const primary=roleKey(role), fallback=roleKey(accountType);
  if(["guru","admin","ambassador"].includes(primary))return false;
  return parents.has(primary)||!primary&&parents.has(fallback)||!primary&&!fallback&&parents.has(roleKey(signupRole));
}
export function isLiveMemberProfile(row:Row){
  return !row.deleted_at&&!row.archived_at&&row.is_archived!==true&&row.is_demo!==true&&row.is_test_account!==true&&!["archived","spam","likely_spam","deleted","test"].some(s=>text(row.admin_status).toLowerCase().includes(s));
}
export function isLivePetParentProfile(row:Row){
  return isLiveMemberProfile(row)&&!staff.has(roleKey(row.role))&&!staff.has(roleKey(row.signup_role))&&isPetParentRole(text(row.role),text(row.account_type),text(row.signup_role));
}
export type PetParentMembership=Row & { membership_basis:"primary_profile"|"verified_role"; profile_created_at:unknown; created_at:unknown };
export function resolvePetParentMemberships(profiles:Row[],roleRows:Row[]):PetParentMembership[]{
  const grants=new Map<string,string>();
  for(const row of roleRows){
    const key=text(row.user_id), date=text(row.created_at);
    if(!key||!parents.has(roleKey(row.role))||!Number.isFinite(Date.parse(date)))continue;
    const existing=grants.get(key);
    if(!existing||Date.parse(date)<Date.parse(existing))grants.set(key,date);
  }
  const memberships=new Map<string,PetParentMembership>();
  for(const profile of profiles){
    if(!isLiveMemberProfile(profile)||staff.has(roleKey(profile.role))||staff.has(roleKey(profile.signup_role)))continue;
    const key=text(profile.user_id)||text(profile.id);
    if(!key)continue;
    const primary=isLivePetParentProfile(profile);
    const grant=grants.get(key);
    if(!primary&&!grant)continue;
    // Use the actual role grant for secondary membership, not the older profile date.
    // Primary/legacy members retain the original registration date, unless their
    // recorded signup intent differs and an explicit customer grant establishes enrollment.
    const grantBased=Boolean(grant&&(!primary||(!parents.has(roleKey(profile.signup_role))&&roleKey(profile.signup_role)!=="")));
    const date=grantBased?grant:profile.created_at;
    const row:PetParentMembership={...profile,profile_created_at:profile.created_at,created_at:date,membership_basis:grantBased?"verified_role":"primary_profile"};
    const existing=memberships.get(key);
    if(!existing||(!Number.isFinite(Date.parse(text(existing.created_at)))&&Number.isFinite(Date.parse(text(date))))||(Date.parse(text(date))<Date.parse(text(existing.created_at))))memberships.set(key,row);
  }
  return [...memberships.values()];
}
