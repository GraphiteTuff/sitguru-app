"use client";
import {useEffect,useState} from "react";
import type { SocialReport } from "@/lib/guru-match/social-campaign";

export default function GuruSocialReport({initialPeriod="week"}:{initialPeriod?:string}){
  const [period,setPeriod]=useState(initialPeriod);
  const [report,setReport]=useState<SocialReport|null>(null);
  const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    void fetch("/api/guru-match/social-campaign?period="+encodeURIComponent(period),{cache:"no-store",credentials:"same-origin"})
      .then(async r=>r.ok?(await r.json()).report:null).then(data=>{if(active){setReport(data);setLoading(false);}})
      .catch(()=>{if(active){setReport(null);setLoading(false);}});
    return()=>{active=false;};
  },[period,refresh]);
  const items=report?[["Gurus promoted",report.gurus],["Groups reached",report.groups],["States reached",report.states],["Cities reached",report.cities],["Posts recorded",report.posts],["Share-link opens",report.clicks],["Booking-intent clicks",report.inquiryClicks],["Linked Pet Parent registrations",report.registrations],["Linked booking requests",report.bookings]]:[] as [string,number][];
  return <section className="rounded-2xl border border-emerald-200 bg-white p-4 text-slate-950 sm:p-5" aria-label="Guru social campaign reporting">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-black text-emerald-950">Guru Social Campaign Intelligence</h2><p className="mt-1 text-xs text-slate-600">Recorded manual posts, tracked opens and uniquely linked registration/booking evidence.</p></div>
      <div className="flex gap-2"><select aria-label="Campaign reporting period" className="rounded-lg border border-slate-300 bg-white p-2 text-sm font-bold" value={period} onChange={e=>{setLoading(true);setPeriod(e.target.value);}}>
        <option value="week">This week</option><option value="last_week">Last week</option><option value="lmtd">Month to date (aligned)</option><option value="lytd">Year to date (aligned)</option><option value="all">All time</option>
      </select><button className="rounded-lg border border-slate-300 px-3 text-sm font-bold" onClick={()=>{setLoading(true);setRefresh(n=>n+1);}}>Refresh</button></div></div>
    {loading?<p className="mt-4 text-sm text-slate-600" role="status">Loading campaign activity…</p>:!report?<p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Campaign reporting is unavailable. No counts are assumed.</p>:<>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{items.map(([label,value],index)=><div key={label} className={"rounded-xl p-3 "+["bg-emerald-50 text-emerald-900","bg-blue-50 text-blue-900","bg-violet-50 text-violet-900","bg-amber-50 text-amber-900"][index%4]}><p className="text-2xl font-black tabular-nums">{Number(value).toLocaleString()}</p><p className="text-xs font-bold">{label}</p></div>)}</div>
      <p className="mt-3 text-xs text-slate-600">Posts and destinations are staff-reported, not Facebook-verified. Link opens and booking-intent clicks are events, not unique people or completed inquiries. Registrations and booking requests count only recorded records linked by the exact share code (not paid or completed bookings); untracked conversions are not inferred. Shared URLs cannot uniquely attribute clicks to individual staff or groups.</p>
      <h3 className="mt-4 font-black text-slate-950">Team contributions</h3>
      {report.staff.length?<ul className="mt-2 divide-y divide-slate-100">{report.staff.map(s=><li key={s.userId} className="flex justify-between gap-2 py-2 text-sm"><b>{s.name}</b><span>{s.posts} posts · {s.gurus} Gurus</span></li>)}</ul>:<p className="text-xs text-slate-600">No recorded publications in this period.</p>}
      {report.recent.length>0&&<><h3 className="mt-4 font-black">Recent publications</h3><ul className="mt-2 divide-y divide-slate-100">{report.recent.map(p=><li key={p.id} className="py-2"><a className="break-words text-sm font-bold text-blue-800 underline" href={p.url} target="_blank" rel="noopener noreferrer">{p.group}</a><p className="text-xs text-slate-600">{p.city}, {p.state} · {new Date(p.at).toLocaleDateString()}</p></li>)}</ul></>}
    </>}
  </section>;
}
