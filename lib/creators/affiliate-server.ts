import 'server-only';
import {supabaseAdmin as db} from '@/lib/supabase/admin';
import {affiliateSummary, WAVE_CAMPAIGN, WAVE_CODE} from './affiliate-model';
export async function activeWaveCampaign(){
  const {data,error}=await db.from('creator_affiliate_campaigns').select('campaign_slug,creator_slug,referral_code,activated_at').eq('campaign_slug',WAVE_CAMPAIGN).eq('referral_code',WAVE_CODE).eq('active',true).maybeSingle();
  if(error||!data)return null;
  const {data:creator}=await db.from('creator_network_profiles').select('owner_user_id,active').eq('slug',data.creator_slug).eq('active',true).maybeSingle();
  return creator?.active&&creator.owner_user_id?{...data,ownerUserId:creator.owner_user_id as string}:null;
}
export async function captureWaveReferral(userId:string,role:string){
  const {error}=await db.from('creator_affiliate_referrals').upsert({campaign_slug:WAVE_CAMPAIGN,user_id:userId,member_role:role},{onConflict:'user_id',ignoreDuplicates:true});
  return !error;
}
export async function loadAffiliateCampaign(slug:string){
  const {data:campaign,error}=await db.from('creator_affiliate_campaigns').select('*').eq('creator_slug',slug).eq('campaign_slug',WAVE_CAMPAIGN).maybeSingle();
  if(error||!campaign)return null;
  const [counts,traffic]=await Promise.all([Promise.all(['click','page_view'].map(event=>db.from('growth_campaign_events').select('id',{count:'exact',head:true}).eq('campaign_slug',campaign.campaign_slug).eq('event_type',event))),db.rpc('creator_affiliate_traffic',{p_campaign:campaign.campaign_slug})]);
  const rows=[];
  for(let start=0;;start+=1000){
    const result=await db.from('creator_affiliate_referrals').select('member_role,status,amount_cents,assistance_status').eq('campaign_slug',campaign.campaign_slug).order('user_id').range(start,start+999);
    if(result.error)return null;
    rows.push(...(result.data||[]));
    if((result.data||[]).length<1000)break;
  }
  return {campaign,summary:affiliateSummary(rows),clicks:counts[0].error?null:counts[0].count,visits:counts[1].error?null:counts[1].count,attributed:traffic.error?null:Number(traffic.data?.registrations??0),visitors:traffic.error?null:Number(traffic.data?.visitors??0),starts:traffic.error?null:Number(traffic.data?.starts??0)};
}
