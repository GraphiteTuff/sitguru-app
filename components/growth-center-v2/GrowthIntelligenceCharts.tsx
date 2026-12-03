"use client";

import { useId,useState,type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { SCOUT_AVATAR } from "@/lib/companions/avatar-assets";
import { Activity,BarChart3,GraduationCap,Target,TrendingUp,Users } from "lucide-react";
import { REGISTRATION_TYPES,REGISTRATION_STYLE,REGISTRATION_COMPARISONS,isRegistrationComparison,registrationMonthlyTrend,registrationTrend,registrationOpportunities,type Registration,type RegistrationType } from "@/lib/growth-center-v2/registration-intelligence";
import { growthTrendSeries,marketBalanceSeries,registrationSourceSeries,enrollmentSummary,savedGoalProgress,registrationGrowthChange,type GrowthChartExtras } from "@/lib/growth-center-v2/growth-chart-data";
import type { RegistrationIntelligenceSnapshot } from "@/lib/growth-center-v2/load-registration-intelligence";

const roleColors={guru:"#34d399",pet_parent:"#60a5fa",ambassador:"#a78bfa",partner:"#fbbf24"};
const number=(n:number|null|undefined)=>n==null?"—":n.toLocaleString("en-US");
const percent=(n:number|null)=>n===null?"—":n.toFixed(1)+"%";
const shell="min-w-0 rounded-2xl border border-slate-700 bg-[#14263A] p-4 sm:p-5";
const ink="!text-slate-100";
function Heading({title,description,icon}:{title:string;description:string;icon:ReactNode}){
 return <div className="mb-4 flex items-start gap-3"><span className="rounded-xl bg-[#233B50] p-2 text-emerald-300">{icon}</span><div className="min-w-0"><h3 className="text-lg font-black !text-white">{title}</h3><p className="mt-1 text-xs leading-relaxed !text-slate-300">{description}</p></div></div>;
}
function Metric({label,value,detail,color="#6ee7b7"}:{label:string;value:string;detail?:string;color?:string}){
 return <div className="min-w-0 rounded-xl border border-slate-700 bg-[#0E1D2F] p-3"><p className="text-xs font-semibold !text-slate-300">{label}</p><p className="mt-1 text-2xl font-black tabular-nums" style={{color}}>{value}</p>{detail&&<p className="mt-1 text-[11px] !text-slate-400">{detail}</p>}</div>;
}
function signed(n:number){return (n>0?"+":"")+n.toLocaleString("en-US");}
function rangeLabel(start:string,end:string){
 const format=(value:string)=>new Date(value).toLocaleDateString("en-US",{timeZone:"America/New_York",month:"short",day:"numeric",year:"numeric"});
 return format(start)+" – "+format(new Date(Math.max(Date.parse(start),Date.parse(end)-1)).toISOString());
}
function TrendChart({snapshot,rows,priorRows}:{snapshot:RegistrationIntelligenceSnapshot;rows:Registration[];priorRows:Registration[]}){
 const [cumulative,setCumulative]=useState(false);
 const [overlay,setOverlay]=useState(true);
 const [visible,setVisible]=useState<RegistrationType[]>([...REGISTRATION_TYPES]);
 const id=useId().replace(/:/g,"");
 const window=snapshot.window;
 const comparison=isRegistrationComparison(window.period)?REGISTRATION_COMPARISONS[window.period]:null;
 const monthly=window.period==="all"||Boolean(comparison?.monthly);
 const buckets=monthly?registrationMonthlyTrend(rows,window.end,comparison?window.start:undefined):registrationTrend(rows,window.start,window.end);
 const priorBuckets=comparison?(monthly?registrationMonthlyTrend(priorRows,window.priorEnd,window.priorStart):registrationTrend(priorRows,window.priorStart,window.priorEnd)):[];
 const points=growthTrendSeries(buckets,cumulative);
 const previous=growthTrendSeries(priorBuckets,cumulative);
 const showPrior=Boolean(comparison&&overlay);
 const max=Math.max(4,...points.flatMap(p=>visible.map(t=>p.counts[t])),...(showPrior?previous.flatMap(p=>visible.map(t=>p.counts[t])):[]));
 const top=Math.ceil(max/4)*4;
 const width=680,height=244,left=42,right=16,plotWidth=width-left-right,plotHeight=height-45;
 const length=Math.max(points.length,showPrior?previous.length:0);
 const x=(i:number)=>left+(length===1?plotWidth/2:i/Math.max(1,length-1)*plotWidth);
 const y=(value:number)=>12+(1-value/top)*plotHeight;
 const stride=Math.max(1,Math.ceil(points.length/6));
 const totals=enrollmentSummary(rows).counts;
 const prevTotals=enrollmentSummary(priorRows).counts;
 const complete=snapshot.issues.length===0;
 const totalChange=registrationGrowthChange(rows.length,priorRows.length,complete);
 const deltaLabel=(current:number,prior:number)=>{
  const change=registrationGrowthChange(current,prior,complete);
  if(change.delta===null)return "Comparison incomplete";
  return signed(change.delta)+" · "+(change.percent===null?"No prior baseline":(change.percent>0?"+":"")+change.percent.toFixed(1)+"%");
 };
 return <section className={shell}>
  <Heading title="Community growth trends" description={comparison?comparison.current+" versus "+comparison.prior+" · matching calendar cutoffs, Eastern Time.":monthly?"Monthly registration and role-enrollment history.":"Daily registrations and verified role enrollments in the selected period."} icon={<TrendingUp size={21}/>}/>
  {comparison&&<div className="mb-4 rounded-xl border border-slate-700 bg-[#0E1D2F] p-3">
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    <Metric label={comparison.current} value={number(rows.length)} detail={rangeLabel(window.start,window.end)}/>
    <Metric label={comparison.prior} value={number(priorRows.length)} detail={rangeLabel(window.priorStart,window.priorEnd)} color="#94a3b8"/>
    <Metric label="Enrollment growth" value={totalChange.percent===null?"—":(totalChange.percent>0?"+":"")+totalChange.percent.toFixed(1)+"%"} detail={totalChange.delta===null?"Comparison incomplete":signed(totalChange.delta)+" enrollments"+(priorRows.length===0?" · no prior baseline":"")} color={totalChange.delta!==null&&totalChange.delta<0?"#fda4af":"#6ee7b7"}/>
   </div>
   {window.comparisonClamped&&<p className="mt-2 text-xs !text-amber-300">The prior calendar period is shorter. Both periods use the latest matching day and time.</p>}
   <p className="mt-2 text-xs !text-slate-300">Counts use eligible records still on file, not a historical snapshot of total membership. A zero prior count has no valid percentage denominator.</p>
  </div>}
  <div className="flex flex-wrap items-center justify-between gap-2">
   <div className="inline-flex rounded-lg bg-[#0E1D2F] p-1">{[false,true].map(mode=><button type="button" key={String(mode)} aria-pressed={cumulative===mode} onClick={()=>setCumulative(mode)} className={"min-h-9 rounded-md px-3 text-xs font-bold "+(cumulative===mode?"bg-emerald-700 !text-white":"!text-slate-300")}>{mode?"Cumulative":"Per period"}</button>)}</div>
   {comparison&&<button type="button" aria-pressed={overlay} onClick={()=>setOverlay(v=>!v)} className={"min-h-10 rounded-lg border border-slate-600 px-3 text-xs font-bold "+(overlay?"bg-emerald-700 !text-white":"!text-slate-300")}>{overlay?"Hide prior overlay":"Show prior overlay"}</button>}
   <span className="text-xs !text-slate-300">{rows.length} matching enrollments</span>
  </div>
  {comparison&&<div className="mt-3 flex flex-wrap gap-3 text-xs !text-slate-300"><span className="flex items-center gap-2"><i className="w-6 border-t-2 border-white"/>Current period</span><span className="flex items-center gap-2"><i className="w-6 border-t-2 border-dashed border-slate-300"/>Prior period</span></div>}
  <div className="my-3 flex flex-wrap gap-2">{REGISTRATION_TYPES.map(t=><button type="button" key={t} aria-pressed={visible.includes(t)} onClick={()=>setVisible(v=>v.includes(t)?v.length===1?v:v.filter(k=>k!==t):[...v,t])} className={"flex min-h-9 items-center gap-2 rounded-lg border border-slate-700 px-2 text-xs font-bold "+(visible.includes(t)?"!text-white":"opacity-50 !text-slate-300")}><span className="h-2.5 w-2.5 rounded-full" style={{background:roleColors[t]}}/><span>{REGISTRATION_STYLE[t].label} · {totals[t]}{comparison&&<span className="block text-[10px] font-medium !text-slate-300">Prior {prevTotals[t]} · {deltaLabel(totals[t],prevTotals[t])}</span>}</span></button>)}</div>
  {points.length?<div className="overflow-x-auto"><svg className="h-auto min-w-[330px] w-full" viewBox={"0 0 "+width+" "+height} role="img" aria-labelledby={id+"-title"}><title id={id+"-title"}>{cumulative?"Cumulative":"Per-period"} enrollment trends by member type{showPrior?" with prior-period comparison":""}</title>
    <defs>{REGISTRATION_TYPES.map(t=><linearGradient key={t} id={id+t} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={roleColors[t]} stopOpacity=".22"/><stop offset="100%" stopColor={roleColors[t]} stopOpacity="0"/></linearGradient>)}</defs>
    {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={width-right} y1={y(i*top/4)} y2={y(i*top/4)} stroke="#365066" strokeDasharray="4 5"/><text x={left-9} y={y(i*top/4)+4} textAnchor="end" fontSize="10" fill="#CBD5E1">{i*top/4}</text></g>)}
    {visible.map(t=>{const line=points.map((p,i)=>(i?"L":"M")+x(i)+" "+y(p.counts[t])).join(" ");const priorLine=previous.map((p,i)=>(i?"L":"M")+x(i)+" "+y(p.counts[t])).join(" ");return <g key={t}><path d={line+" L"+x(points.length-1)+" "+y(0)+" L"+x(0)+" "+y(0)+" Z"} fill={"url(#"+id+t+")"}/>{showPrior&&previous.length>0&&<g opacity=".78"><path d={priorLine} fill="none" stroke={roleColors[t]} strokeWidth="2" strokeDasharray="6 5" strokeLinejoin="round"/>{previous.map((p,i)=><circle key={p.day} cx={x(i)} cy={y(p.counts[t])} r={points.length>40?2:3} fill="#14263A" stroke={roleColors[t]}><title>Prior {p.day} · {REGISTRATION_STYLE[t].label}: {p.counts[t]}</title></circle>)}</g>}<path d={line} fill="none" stroke={roleColors[t]} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>{points.map((p,i)=><circle key={p.day} cx={x(i)} cy={y(p.counts[t])} r={points.length>40?2:3} fill={roleColors[t]}><title>Current {p.day} · {REGISTRATION_STYLE[t].label}: {p.counts[t]}</title></circle>)}</g>})}
    {points.map((p,i)=>i%stride===0||i===points.length-1?<text key={p.day} x={x(i)} y={height-6} textAnchor={i===0?"start":i===points.length-1?"end":"middle"} fill="#CBD5E1" fontSize="10">{monthly?(comparison?p.day.slice(5):p.day):p.day.slice(5)}</text>:null)}
  </svg></div>:<p className="py-12 text-sm !text-slate-300">No recorded time buckets in the selected period.</p>}
  <details className="mt-2 text-xs !text-slate-300"><summary className="cursor-pointer font-bold">View chart data</summary><div className="mt-2 max-h-56 overflow-auto"><table className="w-full text-left"><thead><tr><th className="p-1">Current date</th>{showPrior&&<th className="p-1">Prior date</th>}{REGISTRATION_TYPES.map(t=><th key={t} className="p-1">{REGISTRATION_STYLE[t].label}{showPrior?" (current / prior)":""}</th>)}</tr></thead><tbody>{points.map((p,i)=><tr key={p.day}><td className="p-1">{p.day}</td>{showPrior&&<td className="p-1">{previous[i]?.day??"—"}</td>}{REGISTRATION_TYPES.map(t=><td key={t} className="p-1">{p.counts[t]}{showPrior?" / "+(previous[i]?.counts[t]??"—"):""}</td>)}</tr>)}</tbody></table></div></details>
  {snapshot.issues.length>0&&<p className="mt-2 text-xs !text-amber-300">Some sources are incomplete; the plotted records are partial.</p>}
 </section>;
}
function Sources({rows}:{rows:Registration[]}){
 const data=registrationSourceSeries(rows),total=rows.length;
 let offset=0;
 const gradient=total?data.filter(s=>s.value>0).map(s=>{const from=offset;offset+=s.value/total*100;return s.color+" "+from+"% "+offset+"%";}).join(","):"";
 return <section className={shell}>
  <Heading title="Registration sources" description="Recorded acquisition sources for matching registrations. Self-reported answers are included; unknowns are retained." icon={<BarChart3 size={21}/>}/>
  <div className="grid items-center gap-5 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.2fr)]">
   <div className="mx-auto flex aspect-square w-full max-w-[180px] items-center justify-center rounded-full" style={{background:total?"conic-gradient("+gradient+")":"#334155"}} role="img" aria-label={total+" matching registration records; source distribution listed beside chart"}>
    <div className="flex h-[73%] w-[73%] flex-col items-center justify-center rounded-full bg-[#14263A]"><p className="text-3xl font-black !text-white">{total}</p><p className="text-[11px] !text-slate-300">Enrollments</p></div>
   </div>
   <div className="space-y-2">{data.map(s=><div key={s.label}><div className="mb-1 flex items-center justify-between gap-2 text-xs !text-slate-100"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{background:s.color}}/>{s.label}</span><b className="tabular-nums">{s.value} · {total?Math.round(s.value/total*100):0}%</b></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full" style={{width:(total?s.value/total*100:0)+"%",background:s.color}}/></div></div>)}</div>
  </div>
  <p className="mt-4 text-xs !text-slate-300">Other / Unknown includes recorded sources outside these six channels as well as unattributed records. It is not a single campaign.</p>
 </section>;
}
function Outreach({extras,rows}:{extras:GrowthChartExtras;rows:Registration[]}){
 const a=extras.activity,s=enrollmentSummary(rows);
 const stages=[{label:"Page views",n:a.views,c:"#60a5fa"},{label:"Clicks",n:a.clicks,c:"#38bdf8"},{label:"Lead events",n:a.leads,c:"#a78bfa"},{label:"Signup events",n:a.signupEvents,c:"#34d399"},{label:"Booking events",n:a.bookingEvents,c:"#fbbf24"}];
 const max=Math.max(1,...stages.map(s=>s.n??0));
 return <section className={shell}>
  <Heading title="Outreach Conversion Intelligence" description="Social media followers are important, but conversions are what grow SitGuru as a business." icon={<Activity size={21}/>}/>
  <h4 className="text-sm font-black !text-white">Community Growth Funnel</h4>
  <p className="mt-1 text-xs !text-slate-300">Recorded campaign activity · selected dates, all channels</p>
  <div className="my-4 space-y-2.5">{stages.map(stage=><div key={stage.label}><div className="mb-1 flex justify-between gap-3 text-xs !text-slate-100"><span>{stage.label}</span><b className="tabular-nums">{number(stage.n)}</b></div><div className="h-5 overflow-hidden rounded-md bg-[#0E1D2F]"><div className="h-full rounded-md" style={{width:(stage.n==null?0:stage.n/max*100)+"%",background:stage.c}}/></div></div>)}</div>
  <div className="grid gap-2 sm:grid-cols-2">
   <Metric label="Visitor-to-signup rate" value={percent(a.visitorToSignupRate)} detail="Visitor linkage unavailable"/>
   <Metric label="Signup-to-booking rate" value={percent(a.signupToBookingRate)} detail="Booking cohort linkage unavailable" color="#fbbf24"/>
   <Metric label="Identity-linked signup events" value={number(a.linkedSignupEvents)} detail="Event records, not distinct people" color="#60a5fa"/>
   <Metric label="Booking-linked events" value={number(a.linkedBookingEvents)} detail="Event records with booking IDs" color="#a78bfa"/>
  </div>
  <div className="mt-3 grid grid-cols-2 gap-2"><Metric label="Tracked visits / scans" value={a.visits==null||a.scans==null?"—":number(a.visits+a.scans)} detail="Event counts"/><Metric label="Campaign-linked enrollments" value={number(s.campaignLinked)} detail="Matching registration filters" color="#60a5fa"/></div>
  <p className="mt-3 rounded-lg bg-[#0E1D2F] p-3 text-xs leading-relaxed !text-slate-300">Events are not unique visitors or a linked conversion cohort. Live conversion rates require reliably linked campaign and registration events. No illustrative percentages are used.</p>
  {extras.issues.length>0&&<p className="mt-2 text-xs !text-amber-300">{extras.issues.join(" · ")}</p>}
 </section>;
}
function Balance({snapshot}:{snapshot:RegistrationIntelligenceSnapshot}){
 const data=marketBalanceSeries(snapshot.marketSupply),max=Math.max(1,...data.flatMap(m=>[m.bookableCount,m.parentCount]));
 return <section className={shell}>
  <Heading title="Market Balance Intelligence" description="Current eligible marketplace coverage · top eight known cities by bookable Gurus and Pet Parents." icon={<Users size={21}/>}/>
  <div className="mb-4 flex flex-wrap gap-4 text-xs !text-slate-100"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-emerald-400"/>Bookable Gurus</span><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-blue-400"/>Pet Parents</span></div>
  {!snapshot.supplyReliable?<p className="text-sm !text-amber-300">Marketplace coverage is incomplete.</p>:!data.length?<p className="text-sm !text-slate-300">No known markets.</p>:<div className="space-y-3">{data.map(m=><div key={m.label}><div className="mb-1 flex flex-wrap items-center justify-between gap-1"><p className="text-xs font-bold !text-white">{m.label}</p><p className="text-[11px] !text-slate-300">{m.bookableCount} Gurus · {m.parentCount} parents</p></div>{[{n:m.bookableCount,c:"#34d399"},{n:m.parentCount,c:"#60a5fa"}].map((b,i)=><div key={i} className="mb-1 h-3 rounded bg-[#0E1D2F]"><div className="h-full rounded" style={{width:b.n/max*100+"%",background:b.c}}/></div>)}</div>)}</div>}
  <p className="mt-4 text-xs !text-slate-300">{snapshot.missingBaselineLocations} eligible records lack known city/state. This is current recorded supply and membership, not actual booking demand or confirmed availability.</p>
 </section>;
}
function CampusAvatar({src,name}:{src:string;name:string}){
 const [failed,setFailed]=useState("");
 const photo=src.trim();
 const allowed=/^https:\/\//i.test(photo)||/^\/(?:images\/staff|about\/team)\/[a-z0-9._-]+\.(?:png|jpe?g|webp|avif)$/i.test(photo);
 const initials=name.trim().split(/\s+/).slice(0,2).map(s=>s[0]||"").join("").toUpperCase();
 return <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-white text-lg font-black !text-emerald-800 shadow-sm">
 {allowed&&failed!==photo?<Image src={photo} alt={name+" profile photo"} fill sizes="64px" unoptimized className="object-cover object-center" onError={()=>setFailed(photo)}/>:<span aria-hidden="true">{initials||"SG"}</span>}
 </span>;
}

function Campus({extras,admin}:{extras:GrowthChartExtras;admin:boolean}){
 return <section className={shell}>
  <Heading title="Campus Growth Network" description="Assigned intern outreach and saved milestone progress · lifetime campus activity, independent of registration date filter." icon={<GraduationCap size={21}/>}/>
  {extras.campusIssues.length>0&&<p className="mb-3 text-xs !text-amber-300">{extras.campusIssues.join(" · ")}</p>}
  <div className="grid gap-3 lg:grid-cols-2">{extras.campus.map(c=>{const progress=c.milestones===null||!c.milestoneTotal?null:Math.round(c.milestones/c.milestoneTotal*100);return <article key={c.id} className="rounded-xl border border-slate-700 bg-[#0E1D2F] p-3">
   <div className="flex items-center gap-3"><CampusAvatar src={c.avatar} name={c.intern}/><div className="min-w-0"><h4 className="break-words text-sm font-black !text-white">{c.campus}</h4><p className="text-xs !text-slate-300">{c.intern} · {c.status}</p></div></div>
   <div className="mt-3 flex justify-between text-xs !text-slate-100"><span>Saved milestones</span><b>{c.milestones??"—"} / {c.milestoneTotal??"—"}</b></div><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-emerald-400" style={{width:(progress??0)+"%"}}/></div>
   <div className="mt-3 grid grid-cols-2 gap-2 text-xs !text-slate-300">{[["Link visits",c.visits],["QR scans",c.scans],["Reported Pet Parents",c.reportedPetParents],["Reported Guru applications",c.reportedGuruApplications],["Reported bookings",c.reportedBookings]].map(([label,n])=><div key={label} className="rounded-lg bg-[#14263A] p-2"><b className="block text-lg !text-white">{n??"—"}</b>{label}</div>)}</div>
  </article>})}</div>
  {!extras.campus.length&&<p className="text-sm !text-slate-300">No active or accepted assigned campus records available.</p>}
  <p className="mt-3 text-xs !text-slate-300">Campus outcomes are intern-reported. They are not verified registration conversions, credits, or pay.</p>
  <Link href={admin?"/admin/university-assignments":"/manager/campus-growth"} className="mt-3 inline-flex min-h-10 items-center font-bold !text-emerald-300 underline">Open campus workspace →</Link>
 </section>;
}

function Goals({extras,snapshot}:{extras:GrowthChartExtras;snapshot:RegistrationIntelligenceSnapshot}){
 return <section className={shell}>
  <Heading title="Growth goals & milestones" description="Saved business targets and measurable progress for their own reporting windows. No illustrative goals." icon={<Target size={21}/>}/>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{extras.goals.map(g=>{const result=savedGoalProgress(g,snapshot);const p=result?Math.max(0,Math.min(100,result.percent)):0;return <article key={g.id} className="rounded-xl border border-slate-700 bg-[#0E1D2F] p-3"><div className="flex items-center gap-3"><div className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full" style={{background:"conic-gradient(#34d399 "+p+"%, #334155 0)"}}><div className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#0E1D2F] text-xs font-black !text-white">{result?Math.round(result.percent)+"%":"—"}</div></div><div className="min-w-0"><p className="break-words text-sm font-black !text-white">{g.label}</p><p className="mt-1 text-xs !text-slate-300">{number(result?.actual)} / {number(g.target)} target</p><p className="mt-1 text-[11px] !text-slate-400">{g.scope} · {g.start.slice(0,10)} to {g.end.slice(0,10)}</p></div></div>{!result&&<p className="mt-2 text-xs !text-slate-300">{g.companyWide?"Choose a date range covering this goal, or verify metric coverage.":"This target requires its own scoped reporting."}</p>}</article>})}</div>
  {!extras.goals.length&&<p className="text-sm !text-slate-300">No saved growth targets available for this workspace.</p>}
  <p className="mt-3 text-xs !text-slate-300">Targets retain their saved dates. Linked campaign signup progress uses uniquely linked enrollment records, not unverified signup events.</p>
 </section>;
}
function Briefing({snapshot,rows}:{snapshot:RegistrationIntelligenceSnapshot;rows:Registration[]}){
 const opportunities=registrationOpportunities(rows,snapshot.marketSupply,snapshot.supplyReliable);
 const summary=enrollmentSummary(rows);
 return <section className={shell}>
  <div className="flex items-start gap-3"><Image src={SCOUT_AVATAR.src} alt="Scout" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full border-2 border-emerald-400 bg-[#0E1D2F] object-cover" style={{objectPosition:SCOUT_AVATAR.objectPosition}}/><div><h3 className="text-lg font-black !text-white">Scout&apos;s Growth Briefing</h3><p className="text-xs !text-emerald-300">Reporting snapshot · rule-based insights</p><p className="mt-1 text-sm !text-slate-200">{summary.total} matching enrollments · {summary.total-summary.attributed} without recorded acquisition source.</p></div></div>
  <div className="mt-4 grid gap-2 lg:grid-cols-3">{opportunities.slice(0,3).map(m=><div key={m.key} className="rounded-xl border border-slate-700 bg-[#0E1D2F] p-3"><p className="text-xs font-bold !text-emerald-300">{m.label} · {m.total} new</p><p className="mt-1 text-sm font-bold !text-white">{m.action}</p><p className="mt-1 text-xs leading-relaxed !text-slate-300">{m.reason}</p></div>)}</div>
  {!opportunities.length&&<p className="mt-3 text-sm !text-slate-300">No known-city opportunities in the matching records. Try All time or review location coverage.</p>}
  <a href="#scout-growth-advisor" className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-bold !text-white">Ask Scout for deeper analysis →</a>
 </section>;
}

export default function GrowthIntelligenceCharts({snapshot,rows,priorRows,extras,admin=false}:{snapshot:RegistrationIntelligenceSnapshot;rows:Registration[];priorRows:Registration[];extras:GrowthChartExtras;admin?:boolean}){
 const sum=enrollmentSummary(rows);
 return <section className={"space-y-4 rounded-[24px] border border-slate-700 bg-[#0C1828] p-3 shadow-lg sm:p-5 "+ink} aria-label="Growth Intelligence charts">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[11px] font-black uppercase tracking-widest !text-emerald-300">SitGuru Growth Intelligence</p><h2 className="mt-1 text-2xl font-black !text-white">Understand. Connect. Grow.</h2><p className="mt-1 text-xs !text-slate-300">Enrollment charts follow the filters above. Market balance shows current coverage; outreach shows all recorded events for the selected dates.</p></div><span className="rounded-full border border-emerald-800 bg-emerald-950 px-3 py-1.5 text-xs font-bold !text-emerald-200">Live reporting</span></div>
  <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{REGISTRATION_TYPES.map(t=><Metric key={t} label={REGISTRATION_STYLE[t].label} value={number(sum.counts[t])} detail={"Current eligible: "+number(snapshot.totalMembership[t])} color={roleColors[t]}/>)}</div>
  <Briefing snapshot={snapshot} rows={rows}/>
  <TrendChart snapshot={snapshot} rows={rows} priorRows={priorRows}/>
  <div className="grid gap-3 xl:grid-cols-2"><Outreach extras={extras} rows={rows}/><Sources rows={rows}/></div>
  <div className="grid gap-3 xl:grid-cols-2"><Balance snapshot={snapshot}/><section className={shell}><Heading title="Outreach performance" description="Enrollment attribution coverage and saved campaign objectives." icon={<Target size={21}/>}/><div className="grid grid-cols-2 gap-2"><Metric label="Recorded acquisition source" value={number(sum.attributed)} detail="Includes self-reported answers"/><Metric label="Unknown source" value={number(sum.total-sum.attributed)} color="#fbbf24"/><Metric label="Attribution coverage" value={sum.total?percent(sum.attributed/sum.total*100):"—"} color="#60a5fa"/><Metric label="Linked campaign" value={number(sum.campaignLinked)} color="#a78bfa"/></div>
  <h4 className="mt-4 text-sm font-black !text-white">Saved campaign objectives</h4>{extras.campaigns.length?<div className="mt-2 space-y-2">{extras.campaigns.slice(0,6).map((c,i)=><div key={c.slug+"-"+i} className="rounded-xl bg-[#0E1D2F] p-3"><p className="break-words text-sm font-bold !text-white">{c.name}</p><p className="break-words text-xs !text-slate-300">{c.target||"No target KPI recorded"}</p><p className="mt-1 text-xs !text-emerald-300">{rows.filter(r=>r.campaign===c.slug).length} matching linked enrollments</p></div>)}</div>:<p className="mt-2 text-xs !text-slate-300">No saved campaign objectives loaded. Define measurable goals in the campaign workspace.</p>}</section></div>
  <Goals extras={extras} snapshot={snapshot}/>
  <Campus extras={extras} admin={admin}/>
 </section>;
}
