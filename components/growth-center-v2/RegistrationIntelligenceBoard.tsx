"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState, useMemo, useCallback, type CSSProperties } from "react";
import ScoutGrowthAdvisor from "./ScoutGrowthAdvisor";
import GrowthIntelligenceCharts from "./GrowthIntelligenceCharts";
import GuruSocialReport from "@/components/guru-match/GuruSocialReport";
import type { GrowthChartExtras } from "@/lib/growth-center-v2/growth-chart-data";
import { PawPrint, Heart, Megaphone, Handshake, MapPinned, Target, CalendarDays, Users, BarChart3 } from "lucide-react";
import { REGISTRATION_TYPES, REGISTRATION_STYLE, REGISTRATION_PERIODS, REGISTRATION_COMPARISONS, isRegistrationComparison, countRegistrations, filterRegistrations, registrationMarkets, registrationMapPoints, registrationOpportunities, registrationQualityCounts, type Registration, type RegistrationMapPoint } from "@/lib/growth-center-v2/registration-intelligence";
import type { RegistrationIntelligenceSnapshot } from "@/lib/growth-center-v2/load-registration-intelligence";

const RegistrationMarketMap=dynamic(()=>import("./RegistrationMarketMap"),{ssr:false,loading:()=> <div className="grid h-[340px] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-600">Loading registration map…</div>});
const icons={guru:PawPrint,pet_parent:Heart,ambassador:Megaphone,partner:Handshake};

function RegistrationAvatar({record}:{record:Registration}){
  const [failed,setFailed]=useState<string|null>(null);
  const style=REGISTRATION_STYLE[record.type], Icon=icons[record.type];
  const name=record.memberName||"";
  const initials=name.includes("name not provided")?"":name.trim().split(/\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()||"").join("");
  return <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-sm font-black ring-1 ring-white" style={{color:style.text}} aria-hidden="true">
    {record.photoUrl&&failed!==record.photoUrl?(
      // eslint-disable-next-line @next/next/no-img-element
      <img src={record.photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(record.photoUrl||null)} className="h-full w-full object-cover object-center"/>
    ):initials||<Icon size={22}/>}
  </span>;
}
const evidenceLabels:Record<NonNullable<Registration["sourceEvidence"]>,string>={recorded:"Recorded source",signup_link:"Signup link",self_reported:"Self-reported",linked_event:"Linked signup event",verified_referral:"Verified referral"};

export default function RegistrationIntelligenceBoard({snapshot,basePath,chartExtras}:{snapshot:RegistrationIntelligenceSnapshot;basePath:string;chartExtras:GrowthChartExtras}){
  const [type,setType]=useState("all");
  const [market,setMarket]=useState("");
  const [source,setSource]=useState("all");
  const [campaign,setCampaign]=useState("all");
  const [nameSearch,setNameSearch]=useState("");
  const [qualityFilter,setQualityFilter]=useState<"all"|"untracked"|"location"|"resolved">("all");
  const [level,setLevel]=useState<"city"|"zip"|"state">("city");
  const current=useMemo(()=>filterRegistrations(snapshot.current,type,market,source,campaign),[snapshot.current,type,market,source,campaign]);
  const priorRows=useMemo(()=>filterRegistrations(snapshot.prior,type,market,source,campaign),[snapshot.prior,type,market,source,campaign]);
  const comparison=isRegistrationComparison(snapshot.window.period)?REGISTRATION_COMPARISONS[snapshot.window.period]:null;
  const counts=countRegistrations(current);
  // Role selection scopes the map and feed, not the other KPI cards.
  const cardCounts=countRegistrations(filterRegistrations(snapshot.current,"all",market,source,campaign));
  const cardPrevious=countRegistrations(filterRegistrations(snapshot.prior,"all",market,source,campaign));
  const markets=registrationMarkets(current,level);
  const points=useMemo(()=>registrationMapPoints(current),[current]);
  const selectPoint=useCallback((point:RegistrationMapPoint)=>setMarket(point.zip||[point.city,point.state].filter(Boolean).join(", ")),[]);
  const opportunities=registrationOpportunities(current,snapshot.marketSupply,snapshot.supplyReliable);
  const leads=filterRegistrations(snapshot.partnerLeads,type,market,source,campaign);
  const campaignCounts=[...current.reduce((acc,r)=>{const key=r.campaign||"Unknown / unlinked";acc.set(key,(acc.get(key)||0)+1);return acc},new Map<string,number>())].sort((a,b)=>b[1]-a[1]);
  const linkedCampaigns=current.filter(r=>Boolean(r.campaign)).length;
  const unmapped=current.length-points.reduce((sum,p)=>sum+p.total,0);
  const allTime=snapshot.window.period==="all";

  const sourceCounts=Object.entries(current.reduce<Record<string,number>>((acc,r)=>{acc[r.source]=(acc[r.source]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]);
  const missing=current.filter(r=>!r.city||!r.state).length;
  const quality=registrationQualityCounts(current);
  const feed=current.filter(r=>(!nameSearch.trim()||(r.memberName||"").toLowerCase().includes(nameSearch.trim().toLowerCase()))&&(qualityFilter==="all"||qualityFilter==="untracked"&&r.source==="Unknown / untracked"||qualityFilter==="resolved"&&r.locationQuality==="resolved"||qualityFilter==="location"&&["missing","state_conflict","city_review","zip_unverified"].includes(r.locationQuality||"")));
  const partial=snapshot.issues.length>0;
  const unavailable=(table:string)=>snapshot.issues.includes(table+" unavailable");
  const periodUnavailable=(t:Registration["type"])=>unavailable(tables[t])||(t==="pet_parent"&&unavailable("user_roles"));
  const tables={guru:"gurus",pet_parent:"profiles",ambassador:"ambassadors",partner:"partners"};
  const viewQuality=(filter:typeof qualityFilter)=>{setQualityFilter(filter);setNameSearch("");document.getElementById("recent-registration-feed")?.scrollIntoView({behavior:"smooth",block:"start"});};
  return <section className="space-y-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
    <section aria-labelledby="growth-intelligence-heading" data-brand-green className="on-dark-surface sitguru-growth-intelligence-hero rounded-2xl bg-[#17634B] p-5 !text-white">
      <p className="text-xs font-bold tracking-widest !text-emerald-100">SITGURU · COMMUNITY GROWTH</p>
      <h1 id="growth-intelligence-heading" className="mt-2 flex flex-wrap items-center gap-2 text-2xl font-black !text-white sm:text-3xl"><MapPinned size={24} aria-hidden="true"/> Growth Intelligence</h1>
      <p className="mt-1 text-sm !text-emerald-50">See where new members join and focus your local outreach.</p>
      <p className="mt-2 text-xs !text-emerald-100">Updated {new Date(snapshot.capturedAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET · Current profile or service locations</p>
    </section>
    <nav aria-label="Registration period" className="flex flex-wrap gap-2">{REGISTRATION_PERIODS.filter(p=>!isRegistrationComparison(p.value)).map(p=><Link key={p.value} href={basePath+"?registrationPeriod="+p.value} aria-current={snapshot.window.period===p.value?"page":undefined} className={"min-h-11 rounded-xl px-3 py-3 text-sm font-bold "+(snapshot.window.period===p.value?"bg-[#17634B] !text-white":"bg-slate-100 !text-slate-800")}>{p.label}</Link>)}</nav>
    <div className="flex flex-wrap items-center gap-2" aria-label="Comparable growth periods"><span className="mr-1 text-xs font-black text-slate-700">Compare growth</span>{REGISTRATION_PERIODS.filter(p=>isRegistrationComparison(p.value)).map(p=><Link key={p.value} href={basePath+"?registrationPeriod="+p.value} title={isRegistrationComparison(p.value)?REGISTRATION_COMPARISONS[p.value].prior:""} aria-current={snapshot.window.period===p.value?"page":undefined} className={"min-h-11 rounded-xl border px-3 py-3 text-sm font-black "+(snapshot.window.period===p.value?"border-emerald-800 bg-[#17634B] !text-white":"border-emerald-200 bg-emerald-50 !text-emerald-900")}>{p.label}</Link>)}{comparison&&<span className="text-xs font-semibold text-slate-600">{comparison.current} vs {comparison.prior}</span>}</div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <label className="text-xs font-bold text-slate-700">Member type<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" value={type} onChange={e=>setType(e.target.value)}><option value="all">All members</option>{REGISTRATION_TYPES.map(t=><option key={t} value={t}>{REGISTRATION_STYLE[t].label}</option>)}</select></label>
      <label className="text-xs font-bold text-slate-700">City, state or ZIP<input className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" value={market} onChange={e=>setMarket(e.target.value)} placeholder="e.g. Bethlehem or 18018"/></label>
      <label className="text-xs font-bold text-slate-700">Recorded source<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" value={source} onChange={e=>setSource(e.target.value)}><option value="all">All sources</option>{[...new Set([...snapshot.current.map(r=>r.source),...(source==="all"?[]:[source])])].sort().map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="text-xs font-bold text-slate-700">Linked campaign<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" value={campaign} onChange={e=>setCampaign(e.target.value)}><option value="all">All campaigns</option><option value="__untracked__">Unlinked registrations</option>{[...new Set([...snapshot.current.flatMap(r=>r.campaign?[r.campaign]:[]),...(campaign==="all"||campaign==="__untracked__"?[]:[campaign])])].sort().map(c=><option key={c}>{c}</option>)}</select></label>
    </div>
    <button type="button" className="text-sm font-bold text-emerald-800 underline" onClick={()=>{setType("all");setMarket("");setSource("all");setCampaign("all");setNameSearch("");setQualityFilter("all");}}>Clear filters</button>
    {partial&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Partial data: {snapshot.issues.join("; ")}. Counts are not complete.</p>}
    <p className="text-xs font-semibold text-slate-600">Cards show new registrations or verified role enrollments for the selected dates and matching city/source filters. Overall membership is current and unfiltered. Select a card to explore its members.</p>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{REGISTRATION_TYPES.map(t=>{
      const s=REGISTRATION_STYLE[t],Icon=icons[t],delta=cardCounts[t]-cardPrevious[t];
      const growth=cardPrevious[t]>0?delta/cardPrevious[t]*100:null;
      const selected=type===t,total=snapshot.totalMembership[t];
      return <button key={t} type="button" aria-pressed={selected} onClick={()=>setType(selected?"all":t)} className={"rounded-2xl p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 "+(selected?"ring-2 ring-offset-2":"hover:shadow-md")} style={{background:s.tint,color:s.text,"--tw-ring-color":s.color} as CSSProperties}>
        <Icon size={24}/><p className="mt-1 text-sm font-black">{s.label}</p>
        <p className="mt-2 text-3xl font-black tabular-nums">{periodUnavailable(t)?"—":cardCounts[t]}</p>
        <p className="text-xs font-semibold">{allTime?"All-time recorded enrollments":"New in selected period"}</p>
        <p className="mt-1 text-[11px]">{periodUnavailable(t)?"Source unavailable":partial?"Coverage may be incomplete":allTime?"No prior-period comparison":comparison?(delta>0?"+":"")+delta+" vs "+comparison.prior.toLowerCase()+(growth===null?" · no prior baseline":" · "+(growth>0?"+":"")+growth.toFixed(1)+"%"):(delta>=0?"+":"")+delta+" vs prior comparable days"}</p>
        <div className="mt-3 border-t border-current/20 pt-2"><p className="text-2xl font-black tabular-nums">{total??"—"}</p><p className="text-xs font-bold">Total eligible members</p>{t==="partner"&&snapshot.activePartnerCount!==null&&<p className="mt-1 text-[11px]">{snapshot.activePartnerCount} active partners</p>}</div>
      </button>;
    })}</div>
    {!current.length&&<div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"><p className="font-bold">No matching new registrations in this period.</p><p>Existing members may have joined before the selected date range. {allTime?"Try clearing the other filters.":"Choose All time to see earlier registrations on the map and in the feed."}</p>{!allTime&&<Link href={basePath+"?registrationPeriod=all"} className="mt-2 inline-flex min-h-10 items-center font-bold text-emerald-800 underline">Show all-time registrations →</Link>}</div>}
    <GrowthIntelligenceCharts snapshot={snapshot} rows={current} priorRows={priorRows} extras={chartExtras} admin={basePath.startsWith("/admin/")}/>
    <ScoutGrowthAdvisor key={snapshot.window.period} period={snapshot.window.period}/>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 p-4"><p className="text-xs font-bold text-slate-600">Matching registration / enrollment records</p><p className="text-3xl font-black text-[#17634B]">{current.length}</p><div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-100">{REGISTRATION_TYPES.map(t=><div key={t} style={{width:(current.length?counts[t]/current.length*100:0)+"%",background:REGISTRATION_STYLE[t].color}}/>)}</div></div>
      <div className="rounded-2xl border border-slate-200 p-4"><p className="text-xs font-bold text-slate-600">City/state coverage</p><p className="text-3xl font-black text-[#17634B]">{current.length?Math.round((current.length-missing)/current.length*100)+"%":"—"}</p><p className="text-xs text-slate-600">{missing} missing city or state · retained in totals</p></div>
    </div>
    <section className="rounded-2xl border border-amber-200 bg-[#FCF3DF] p-4"><p className="text-sm font-bold text-[#79510F]">Partner pipeline · new applications</p><p className="mt-1 text-2xl font-black text-[#79510F]">{unavailable("partner_applications")?"—":leads.length}</p><p className="text-xs text-[#79510F]">Separate from partner registrations; do not add these milestones together.</p></section>
    <section className="rounded-2xl border border-slate-200 p-4"><h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><MapPinned size={20}/> Live registration map</h2><p className="mt-1 text-sm text-slate-600">Select a marker to see its member mix and filter that market. Markers use public ZIP or city centers, not home addresses.</p><div className="my-3 flex flex-wrap gap-3">{REGISTRATION_TYPES.map(t=><span key={t} className="flex items-center gap-1 text-xs font-semibold text-slate-700"><span className="h-3 w-3 rounded-full" style={{background:REGISTRATION_STYLE[t].color}}/>{REGISTRATION_STYLE[t].label}</span>)}</div>{points.length?<RegistrationMarketMap points={points} onSelect={selectPoint}/>:<p className="rounded-xl bg-slate-100 p-5 text-sm text-slate-600">No geocoded markets for these filters. Registration totals and market cards remain available.</p>}<p className="mt-2 text-xs text-slate-600">{unmapped} registrations could not be mapped; they are still included in the counts.</p></section>
    <section className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black text-slate-900">New registrations by market</h2><label className="text-xs text-slate-700">Group by <select className="rounded-lg border border-slate-300 p-2" value={level} onChange={e=>setLevel(e.target.value as typeof level)}><option value="city">City</option><option value="zip">ZIP</option><option value="state">State</option></select></label></div>
      {!markets.length&&<p className="mt-3 text-sm text-slate-600">No matching registrations for this period.</p>}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">{markets.map(m=><article key={m.key} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between"><p className="font-bold text-slate-900">{m.label}</p><span className="font-black text-[#17634B]">{m.total}</span></div><div className="mt-2 flex h-3 overflow-hidden rounded-full bg-slate-100">{REGISTRATION_TYPES.map(t=><div key={t} style={{width:m.counts[t]/Math.max(1,m.total)*100+"%",background:REGISTRATION_STYLE[t].color}}/>)}</div><div className="mt-2 grid grid-cols-2 gap-1">{REGISTRATION_TYPES.map(t=><p key={t} className="text-xs font-semibold" style={{color:REGISTRATION_STYLE[t].text}}>{REGISTRATION_STYLE[t].label}: {m.counts[t]}</p>)}</div><button type="button" className="mt-2 min-h-10 text-xs font-bold text-emerald-800 underline" disabled={level==="zip"?!m.zip:level==="state"?!m.state:!m.city||!m.state} onClick={()=>setMarket(level==="zip"?m.zip:level==="state"?m.state:[m.city,m.state].filter(Boolean).join(", "))}>Filter this market</button></article>)}</div>
    </section>
    <div className="grid gap-4 xl:grid-cols-2"><section className="rounded-2xl border border-slate-200 p-4"><h2 className="text-lg font-black text-slate-900">Recorded acquisition sources</h2><p className="text-xs text-slate-600">Sources from recorded signup fields, links and uniquely linked events. Self-reported answers are shown as such; unknown sources are not credited.</p>{sourceCounts.map(([s,n])=><div key={s} className="mt-3"><div className="flex justify-between text-sm"><span>{s}</span><b>{n}</b></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#3478CF]" style={{width:n/Math.max(1,current.length)*100+"%"}}/></div></div>)}</section>
    <section id="recent-registration-feed" className="scroll-mt-24 rounded-2xl border border-slate-200 p-4">
      <h2 className="text-lg font-black text-slate-900">Recent registrations</h2>
      <p className="text-xs text-slate-600">Latest 30 matching records · authorized staff only · no residential addresses</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-bold text-slate-700">Search member name<input className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" value={nameSearch} onChange={e=>setNameSearch(e.target.value)} placeholder="Find a member"/></label>
        <label className="text-xs font-bold text-slate-700">Data quality<select className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-2 text-sm" value={qualityFilter} onChange={e=>setQualityFilter(e.target.value as typeof qualityFilter)}><option value="all">All records</option><option value="untracked">Not attributed</option><option value="location">Location needs review</option><option value="resolved">ZIP-resolved locations</option></select></label>
      </div>
      <p className="mt-2 text-xs text-slate-600">Showing {Math.min(feed.length,30)} of {feed.length} matching registrations</p>
      <div className="mt-3 space-y-2">
        {feed.slice(0,30).map((r,i)=>{const s=REGISTRATION_STYLE[r.type],area=[r.city,r.state,r.zip].filter(Boolean).join(" · ")||"Location unknown";const needsReview=r.locationQuality&&["missing","zip_unverified","state_conflict","city_review"].includes(r.locationQuality);
          return <details key={[r.type,r.createdAt,r.memberName,r.zip,i].join("|")} className="group overflow-hidden rounded-xl border border-white/60" style={{background:s.tint,color:s.text}}>
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
              <RegistrationAvatar record={r}/>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-black">{r.memberName||s.singular+" · name not provided"}</p>
                <p className="text-xs font-bold">{s.singular}{r.enrollmentBasis==="verified_role"?" · verified role enrollment":""} · {area}</p>
                <p className="text-xs">{r.source==="Unknown / untracked"?"Not attributed":r.source+(r.sourceEvidence==="self_reported"?" · self-reported":"")}{needsReview?" · Location review":""}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1"><time className="text-xs font-semibold" dateTime={r.createdAt}>{new Date(r.createdAt).toLocaleDateString("en-US",{timeZone:"America/New_York",month:"short",day:"numeric"})}</time><span className="text-xs font-bold group-open:rotate-90" aria-hidden="true">›</span></div>
            </summary>
            <div className="space-y-2 border-t border-white/70 p-3 text-xs">
              <p><b>{r.enrollmentBasis==="verified_role"?"Role enrolled":"Registered"}:</b> {new Date(r.createdAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET</p>
              <p><b>Source:</b> {r.source==="Unknown / untracked"?"Not attributed":r.source}{r.sourceEvidence?" · "+evidenceLabels[r.sourceEvidence]:""}</p>
              {r.campaign&&<p className="break-words"><b>Linked campaign:</b> {r.campaign}</p>}
              {r.locationNote&&<p className="rounded-lg bg-white/75 p-2 font-semibold">{r.locationNote}</p>}
              {r.type==="guru"&&<p><b>Services:</b> {r.services?.length?r.services.join(", "):"Review the Guru's profile for service availability."}</p>}
              <div className="flex flex-wrap gap-3">
                {r.profileHref&&<Link href={r.profileHref} className="font-bold underline">View Guru profile</Link>}
                {r.city&&r.state&&<><Link href={"/manager/community-studio/guru-match?"+new URLSearchParams({city:r.city,state:r.state}).toString()} className="font-bold underline">Find nearby Gurus</Link><Link href={"/manager/assignments?"+new URLSearchParams({create:"true",market:r.city+", "+r.state}).toString()} className="font-bold underline">Prepare outreach</Link></>}
              </div>
            </div>
          </details>;
        })}
        {!feed.length&&<p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No registrations match the selected filters.</p>}
      </div>
    </section></div>
    <section className="rounded-2xl border border-slate-200 p-4"><h2 className="text-lg font-black text-slate-900">Growth Data Quality Center</h2><p className="mt-1 text-sm text-slate-600">Identify missing attribution and geographic details within the selected period. Click a card to inspect matching registrations.</p>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[{label:"Not attributed",n:quality.untracked,tone:"bg-rose-50 text-rose-900",filter:"untracked" as const},{label:"Missing locations",n:quality.missing,tone:"bg-amber-50 text-amber-900",filter:"location" as const},{label:"ZIP-resolved locations",n:quality.resolved,tone:"bg-blue-50 text-blue-900",filter:"resolved" as const},{label:"State / ZIP conflicts",n:quality.conflicts,tone:"bg-rose-50 text-rose-900",filter:"location" as const},{label:"Other location reviews",n:quality.review,tone:"bg-amber-50 text-amber-900",filter:"location" as const}].map(item=><button type="button" key={item.label} onClick={()=>viewQuality(item.filter)} className={"min-h-24 rounded-xl p-3 text-left "+item.tone}><p className="text-2xl font-black">{item.n}</p><p className="text-xs font-bold">{item.label}</p></button>)}
        <div className="min-h-24 rounded-xl bg-violet-50 p-3 text-violet-900"><p className="text-2xl font-black">{quality.sharedAreaGroups}</p><p className="text-xs font-bold">Shared city / ZIP groups</p><p className="mt-1 text-[11px]">Not duplicate accounts</p></div>
      </div><p className="mt-3 text-xs text-slate-600">ZIP-derived display corrections do not change the member&apos;s stored profile. Confirm conflicting values before outreach. Missing or unknown historical sources are not guessed.</p>
    </section>
    <GuruSocialReport key={snapshot.window.period} initialPeriod={["week","last_week","lmtd","lytd","all"].includes(snapshot.window.period)?snapshot.window.period:"week"}/>
    <section className="rounded-2xl border border-violet-200 bg-violet-50 p-4"><h2 className="flex items-center gap-2 text-lg font-black text-violet-950"><Megaphone size={20}/> Campaign attribution</h2><p className="mt-1 text-sm text-violet-950">{linkedCampaigns} of {current.length} matching registrations have a uniquely linked campaign. This is recorded attribution, not proof that outreach caused the signup.</p>{campaignCounts.map(([c,n])=><div key={c} className="mt-3"><div className="flex justify-between gap-2 text-sm text-violet-950"><span className="min-w-0 break-all">{c}</span><b>{n}</b></div><div className="mt-1 h-2 rounded-full bg-violet-100"><div className="h-2 rounded-full" style={{width:n/Math.max(1,current.length)*100+"%",background:c==="Unknown / unlinked"?"#64748b":"#9254CA"}}/></div></div>)}</section>
    <section className="rounded-2xl border border-slate-200 p-4"><h2 className="flex items-center gap-2 text-lg font-black text-slate-950"><Target size={20}/> Market opportunities</h2><p className="mt-1 text-sm text-slate-600">Review growing cities against current bookable Gurus and registered Pet Parents. Member counts are not confirmed service demand or availability.</p><p className="mt-1 text-xs text-slate-600">{snapshot.missingBaselineLocations} eligible Guru or Pet Parent records lack city/state; known-location counts only.</p><div className="mt-3 grid gap-3 xl:grid-cols-2">{opportunities.map(m=><article key={m.key} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-center justify-between gap-2"><p className="font-black text-slate-950">{m.label}</p><p className="text-xs font-semibold text-slate-600">{m.total} new</p></div>{m.baseline&&<div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-[#E6F4EB] p-3 text-[#12623F]"><p className="text-xl font-black">{m.baseline.bookableCount}</p><p className="text-xs font-bold">Bookable Gurus</p></div><div className="rounded-lg bg-[#EAF2FD] p-3 text-[#205CA8]"><p className="text-xl font-black">{m.baseline.parentCount}</p><p className="text-xs font-bold">Registered Pet Parents</p></div></div>}<p className="mt-3 text-sm font-bold text-[#17634B]">{m.action}</p><p className="mt-1 text-xs text-slate-600">{m.reason}</p><div className="mt-3 flex flex-wrap gap-3"><Link className="text-xs font-bold text-emerald-800 underline" href={"/manager/community-studio/guru-match?"+new URLSearchParams({city:m.city,state:m.state}).toString()}>Guru Match &amp; Share</Link><Link className="text-xs font-bold text-emerald-800 underline" href={"/manager/assignments?"+new URLSearchParams({create:"true",market:m.label}).toString()}>Assign outreach</Link></div></article>)}</div>{!opportunities.length&&<p className="mt-3 text-sm text-slate-600">No city/state matches in the selected registrations yet.</p>}</section>
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><h2 className="flex items-center gap-2 text-lg font-black text-emerald-950"><CalendarDays size={20}/> {snapshot.window.period==="week"||snapshot.window.period==="last_week"?"Weekly growth briefing":"Selected-period growth briefing"}</h2><p className="mt-2 text-sm text-emerald-950">{current.length} matching registrations across {registrationMarkets(current).filter(m=>m.city&&m.state).length} known cities. {opportunities[0]?"Top market: "+opportunities[0].label+" ("+opportunities[0].total+" new).":"No known city can be ranked for these filters."}</p><div className="mt-3 space-y-2">{opportunities.slice(0,3).map(m=><div key={m.key} className="flex items-start gap-2 rounded-xl bg-white p-3"><BarChart3 className="shrink-0 text-[#17634B]" size={18}/><div><p className="text-sm font-bold text-emerald-950">{m.label} · {m.action}</p><p className="text-xs text-slate-600">{m.reason}</p></div></div>)}</div><p className="mt-3 text-xs text-emerald-900">Rule-based briefing from the selected period, not AI-generated. Review campaign coverage and availability before assigning work.</p><Link href="/manager/reports" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#17634B] px-4 text-sm font-bold !text-white"><Users size={17}/> Open Business Growth Report</Link><Link href={basePath+"?registrationPeriod=last_week"} className="ml-3 inline-flex min-h-11 items-center text-sm font-bold text-emerald-900 underline">Last completed week</Link></section>
    <section className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4"><h2 className="font-black text-emerald-950">Take action</h2><p className="text-sm text-emerald-950">New signup counts are not booking demand. Compare with bookable Gurus and actual bookings before assigning outreach.</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{[["Market Density & heat map","/manager/market-density"],["Guru Match & Share","/manager/community-studio/guru-match"],["Social Intelligence","/manager/metrics?view=social-intelligence"],["Referral & Partner Results","/manager/referrals"],["Campus Growth","/manager/campus-growth"],["Team assignments","/manager/assignments"]].map(([label,href])=><Link key={href} href={href} className="rounded-xl border border-emerald-200 bg-white p-3 text-sm font-bold !text-emerald-900">{label} →</Link>)}</div></section>
    <p className="text-xs text-slate-600">Counts are role records, not unique people across roles. Partner applications are a separate pipeline milestone, not registered partners. Week-to-date compares matching weekdays of the previous week; today may be incomplete. All time covers available eligible records with no prior-period comparison. Locations reflect current recorded profiles, not historical signup GPS. Demo and test flags are excluded where available.</p>
  </section>;
}
