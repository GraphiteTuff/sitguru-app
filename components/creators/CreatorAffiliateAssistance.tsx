import 'server-only';
import {getReadsIdentity} from '@/lib/reads/access';
import {supabaseAdmin as db} from '@/lib/supabase/admin';
import {WAVE_CAMPAIGN} from '@/lib/creators/affiliate-model';
import {updateWaveAssistance} from '@/app/admin/hr/people/payments/affiliate-actions';
export default async function CreatorAffiliateAssistance(){
  const identity=await getReadsIdentity();
  if(!identity?.canManagePartnerships)return null;
  const {data,error}=await db.from('creator_affiliate_referrals').select('user_id,member_role,created_at,assistance_status').eq('campaign_slug',WAVE_CAMPAIGN).neq('assistance_status','completed').order('created_at').limit(100);
  return <section id="wave-priority-assistance" className="rounded-2xl border border-teal-200 bg-teal-50 p-5"><h2 className="text-xl font-black !text-teal-900">WAVE priority assistance</h2><p className="mt-1 text-sm !text-slate-700">Oldest 100 open referrals. Coordinate with the community growth team and record personal onboarding progress here.</p>{error?<p role="alert">Queue unavailable.</p>:!data?.length?<p className="mt-3 text-sm !text-slate-700">No open priority assistance requests.</p>:data.map(r=><form action={updateWaveAssistance} key={r.user_id} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-white p-3"><input type="hidden" name="user_id" value={r.user_id}/><div className="min-w-0 flex-1"><p className="font-bold !text-slate-900">{r.member_role}</p><p className="break-all text-xs !text-slate-600">Member ID: {r.user_id}</p></div><label className="text-sm !text-slate-800">Assistance status<select name="assistance" defaultValue={r.assistance_status} className="block rounded-lg border border-slate-300 bg-white p-2 !text-slate-900"><option value="awaiting_contact">Awaiting contact</option><option value="contacted">Contacted</option><option value="completed">Completed</option></select></label><button className="rounded-lg bg-teal-700 px-4 py-2 font-bold !text-white">Update</button></form>)}</section>;
}
