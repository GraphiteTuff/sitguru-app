'use server';
import {revalidatePath} from 'next/cache';
import {getAdminIdentity} from '@/lib/admin/access';
import {supabaseAdmin as db} from '@/lib/supabase/admin';
import {WAVE_CAMPAIGN} from '@/lib/creators/affiliate-model';
async function financeActor(){
  const actor=await getAdminIdentity();
  if(!actor?.canAccessAdmin||!(actor.isSuperUser||actor.canAccessFinancials))throw new Error('Finance access required.');
  return actor;
}
function refresh(){for(const route of ['/admin/hr/people/payments','/admin/creators','/manager/creators','/reads/creators/studio'])revalidatePath(route);}
function cents(form:FormData,key:string,max:number){const value=String(form.get(key)||'');if(!/^\d+(\.\d{1,2})?$/.test(value)||Number(value)*100>max)throw new Error('Invalid USD amount.');return Math.round(Number(value)*100);}
export async function activateWaveAffiliate(form:FormData){
  const actor=await financeActor();
  if(form.get('confirmation')!=='yes')throw new Error('Confirm the agreed affiliate terms.');
  const values={pet_parent_cents:cents(form,'pet_parent',10000),guru_cents:cents(form,'guru',10000),ambassador_cents:cents(form,'ambassador',10000),budget_cents:cents(form,'budget',10000000)};
  if(!values.budget_cents||!Math.max(values.pet_parent_cents,values.guru_cents,values.ambassador_cents)||values.budget_cents<Math.max(values.pet_parent_cents,values.guru_cents,values.ambassador_cents))throw new Error('Set a positive rate and sufficient campaign budget.');
  const {data:creator,error:creatorError}=await db.from('creator_network_profiles').select('owner_user_id').eq('slug','coach-t').eq('active',true).maybeSingle();
  if(creatorError||!creator?.owner_user_id)throw new Error('Coach T must activate her creator account first.');
  const {data:campaign,error:campaignError}=await db.from('growth_campaigns').update({status:'active'}).eq('campaign_slug',WAVE_CAMPAIGN).select('id').maybeSingle();
  if(campaignError||!campaign)throw new Error('Campaign could not be activated.');
  const {data,error}=await db.from('creator_affiliate_campaigns').update({...values,active:true,activated_at:new Date().toISOString(),activated_by:actor.id}).eq('campaign_slug',WAVE_CAMPAIGN).is('activated_at',null).select('campaign_slug').maybeSingle();
  if(error||!data)throw new Error('Terms already set or unable to activate.');
  refresh();
}
export async function reviewWaveReferral(form:FormData){
  const actor=await financeActor();
  const userId=String(form.get('user_id')||'');
  if(!/^[0-9a-f-]{36}$/i.test(userId))throw new Error('Invalid referral.');
  const op=form.get('operation');
  if(op==='approve'){
    if(form.get('reviewed')!=='yes')throw new Error('Confirm member eligibility and duplicate/fraud review.');
    const {data,error}=await db.auth.admin.getUserById(userId);
    if(error||!(data.user?.email_confirmed_at||data.user?.phone_confirmed_at))throw new Error('Member must verify their account.');
    const result=await db.rpc('approve_creator_affiliate_referral',{p_campaign:WAVE_CAMPAIGN,p_user:userId,p_actor:actor.id});
    if(result.error)throw new Error('Unable to approve: check review period, eligibility and budget.');
  }else if(op==='reject'){
    const {data,error}=await db.from('creator_affiliate_referrals').update({status:'rejected',reviewed_at:new Date().toISOString(),reviewed_by:actor.id}).eq('campaign_slug',WAVE_CAMPAIGN).eq('user_id',userId).eq('status','pending').select('user_id').maybeSingle();
    if(error||!data)throw new Error('Only pending referrals can be rejected.');
  }else if(op==='paid'){
    const reference=String(form.get('reference')||'').trim();if(!reference||reference.length>128)throw new Error('Provide an already completed payment reference.');
    const {data,error}=await db.from('creator_affiliate_referrals').update({status:'paid',paid_at:new Date().toISOString(),paid_by:actor.id,payment_reference:reference}).eq('campaign_slug',WAVE_CAMPAIGN).eq('user_id',userId).eq('status','approved').select('user_id').maybeSingle();
    if(error||!data)throw new Error('Only approved referrals can be marked paid.');
  }else if(op==='assistance'){
    const status=String(form.get('assistance'));
    if(!['awaiting_contact','contacted','completed'].includes(status))throw new Error('Invalid assistance status.');
    const {error}=await db.from('creator_affiliate_referrals').update({assistance_status:status}).eq('campaign_slug',WAVE_CAMPAIGN).eq('user_id',userId);
    if(error)throw new Error('Unable to update assistance.');
  }else throw new Error('Invalid operation.');
  refresh();
}

export async function updateWaveAssistance(form:FormData){
  const {getReadsIdentity}=await import('@/lib/reads/access');
  const identity=await getReadsIdentity();
  if(!identity?.canManagePartnerships)throw new Error('Creator partnership staff access required.');
  const userId=String(form.get('user_id')||'');
  const status=String(form.get('assistance')||'');
  if(!/^[0-9a-f-]{36}$/i.test(userId)||!['awaiting_contact','contacted','completed'].includes(status))throw new Error('Invalid assistance update.');
  const {data,error}=await db.from('creator_affiliate_referrals').update({assistance_status:status}).eq('campaign_slug',WAVE_CAMPAIGN).eq('user_id',userId).select('user_id').maybeSingle();
  if(error||!data)throw new Error('Unable to update priority assistance.');
  refresh();
}

export async function setWaveCampaignStatus(form:FormData){
  await financeActor();
  const command=form.get('command');
  if(command!=='pause'&&command!=='resume')throw new Error('Invalid campaign status.');
  const {data,error}=await db.from('creator_affiliate_campaigns').update({active:command==='resume'}).eq('campaign_slug',WAVE_CAMPAIGN).not('activated_at','is',null).select('campaign_slug').maybeSingle();
  if(error||!data)throw new Error('Unable to update campaign status.');
  refresh();
}
