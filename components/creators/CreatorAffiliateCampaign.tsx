import 'server-only';
import {Globe,MousePointer2,Users,HeartHandshake,Clock,Wallet,CheckCircle2,Mic} from 'lucide-react';
import {MetricCard,DeskSection} from './CreatorDeskVisuals';
import {loadAffiliateCampaign} from '@/lib/creators/affiliate-server';
import {dollars,WAVE_LINK,WAVE_CODE} from '@/lib/creators/affiliate-model';
export default async function CreatorAffiliateCampaign({slug}:{slug:string}){
  const data=await loadAffiliateCampaign(slug);
  if(!data)return <p id="affiliate-campaign" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm !text-amber-900">Affiliate campaign information is not available yet.</p>;
  const {campaign,summary,clicks,visits,attributed,visitors,starts}=data;
  return <DeskSection id="affiliate-campaign" title="WAVE podcast affiliate campaign" eyebrow="Community growth & partnership" tone="violet" Icon={Mic}>
    <div className="rounded-2xl bg-gradient-to-br from-violet-800 via-indigo-700 to-teal-700 p-5 !text-white">
      <p className="text-sm font-bold !text-white">{campaign.active?'Active campaign':campaign.activated_at?'Campaign paused':'Awaiting campaign activation'}</p><h3 className="mt-1 text-xl font-black !text-white">Invite your WAVE community</h3>
      <p className="mt-2 text-sm !text-white">Jason, Ava and Lola · Free membership and priority onboarding support.</p>
      {campaign.active&&<div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="text-sm !text-white">Referral code<input readOnly value={WAVE_CODE} className="mt-1 w-full rounded-lg bg-white p-3 font-bold !text-slate-900"/></label><label className="text-sm !text-white">Tracked podcast link<input readOnly value={WAVE_LINK} className="mt-1 w-full rounded-lg bg-white p-3 text-sm !text-slate-900"/></label></div>}
      <p className="mt-3 text-xs !text-white">{campaign.active?'Disclose that SitGuru compensates you for qualifying referrals. Signups and payment eligibility are reviewed separately.':campaign.activated_at?'New referrals are paused. Existing earnings remain visible.':'Referral sharing and earnings begin after SitGuru approves rates and activates this campaign.'}</p>
    </div>
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,140px),1fr))] gap-3">
      <MetricCard label="Referral clicks" value={clicks} Icon={MousePointer2} tone="blue" detail="Tracked podcast link redirects"/>
      <MetricCard label="Site page visits" value={visits} Icon={Globe} tone="violet" detail="Attributed page-view events"/>
      <MetricCard label="Unique browsers" value={visitors} Icon={Globe} tone="blue" detail="Estimated from browser IDs"/>
      <MetricCard label="Registration starts" value={starts} Icon={Users} tone="orange" detail="Unique browsers attempting signup"/>
      <MetricCard label="Attributed registrations" value={attributed} Icon={Users} tone="emerald" detail="Campaign signups"/>
      <MetricCard label="Referral registrations" value={summary.registrations} Icon={Users} tone="pink" detail="One recorded referral per account"/>
      <MetricCard label="Pending review" value={summary.pending} Icon={Clock} tone="amber"/>
      <MetricCard label="Awaiting contact" value={summary.awaitingContact} Icon={HeartHandshake} tone="orange"/>
      <MetricCard label="Contacted" value={summary.contacted} Icon={HeartHandshake} tone="indigo"/>
      <MetricCard label="Assistance completed" value={summary.completed} Icon={CheckCircle2} tone="emerald"/>
    </div>
    <div className="grid gap-3 sm:grid-cols-2"><section className="rounded-xl border border-indigo-200 bg-indigo-50 p-4"><h3 className="font-bold !text-indigo-900">Registrations by member type</h3>{Object.entries(summary.roles).map(([role,count])=><p key={role} className="mt-2 flex justify-between text-sm !text-slate-800"><span>{({pet_parent:'Pet Parents',guru:'Gurus',ambassador:'Ambassadors',both:'Guru and Pet Parent'} as Record<string,string>)[role]}</span><strong>{count}</strong></p>)}</section><section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h3 className="flex items-center gap-2 font-bold !text-emerald-900"><Wallet className="h-5 w-5"/> Affiliate earnings</h3><p className="mt-2 text-sm !text-slate-700">Approved, unpaid</p><p className="text-2xl font-black !text-emerald-900">{dollars(summary.approved)}</p><p className="mt-2 text-sm !text-slate-700">Total paid: <strong>{dollars(summary.paid)}</strong></p><p className="mt-2 text-xs !text-slate-700">{summary.pending} pending review · {summary.rejected} rejected. Separate from existing creator membership payments. No automated transfers.</p></section></div>
    <p className="text-xs !text-slate-600">All-time tracked events, not total podcast listeners or unique people. Direct visits without campaign evidence cannot be attributed reliably. Affiliate amounts become payable only after review.</p>
  </DeskSection>;
}
