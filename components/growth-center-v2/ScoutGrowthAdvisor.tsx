"use client";
import { useState } from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import { SCOUT_AVATAR } from "@/lib/companions/avatar-assets";
import { REGISTRATION_TYPES,REGISTRATION_STYLE,REGISTRATION_PERIODS } from "@/lib/growth-center-v2/registration-intelligence";

const prompts=["Where should the interns focus this week?","How can we recruit more Pet Parents?","Which markets should we prioritize?","How much acquisition attribution is missing?"];
type Reply={answer:string;mode:"ai"|"rule-based";capturedAt:string;facts?:{period:string;start:string;end:string;enrollments:Record<typeof REGISTRATION_TYPES[number],number|null>;membership:Record<typeof REGISTRATION_TYPES[number],number|null>;coverageComplete:boolean}};
export default function ScoutGrowthAdvisor({period}:{period:string}){
  const [question,setQuestion]=useState("");
  const [reply,setReply]=useState<Reply|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function ask(value:string){
    if(busy||!value.trim())return;
    setBusy(true);setError("");setReply(null);setQuestion(value);
    try{
      const res=await fetch("/api/growth-center/v2/advisor",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({period,question:value.trim()})});
      const data=await res.json();
      if(!res.ok||typeof data.answer!=="string")throw Error(typeof data.error==="string"?data.error:"Scout could not load the growth report.");
      setReply(data);
    }catch(e){setError(e instanceof Error?e.message:"Scout is temporarily unavailable.");}
    finally{setBusy(false);}
  }
  return <section id="scout-growth-advisor" className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <Image src={SCOUT_AVATAR.src} width={48} height={48} alt="Scout" className="h-12 w-12 shrink-0 rounded-full bg-emerald-50 object-cover" style={{objectPosition:SCOUT_AVATAR.objectPosition}}/>
      <div><h2 className="text-lg font-black text-[#17634B]">Scout Growth Advisor</h2><p className="text-sm text-slate-600">Ask about company-wide membership, geographic growth and outreach priorities. The selected date range is the default; you can ask about another period. Scout uses aggregate reporting data. Do not enter private member details.</p></div>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">{prompts.map(p=><button key={p} type="button" disabled={busy} onClick={()=>void ask(p)} className="min-h-10 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-left text-xs font-bold text-emerald-900 disabled:opacity-60">{p}</button>)}</div>
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void ask(question);}}>
      <label className="min-w-0 flex-1 text-xs font-bold text-slate-700">Ask Scout<input value={question} maxLength={600} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about your market growth..." className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"/></label>
      <button type="submit" disabled={busy||!question.trim()} className="min-h-11 rounded-xl bg-[#17634B] px-4 text-sm font-bold !text-white disabled:opacity-60">{busy?"Analyzing…":"Ask Scout"}</button>
    </form>
    {error&&<p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
    {reply&&<div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4" aria-live="polite"><p className="text-xs font-bold text-emerald-900">{reply.mode==="ai"?"AI analysis":"Rule-based briefing · AI unavailable"}</p>{reply.facts&&<div className="mt-3 space-y-2"><p className="flex items-center gap-2 text-xs font-bold text-slate-700"><Sparkles size={14}/> Verified snapshot · {REGISTRATION_PERIODS.find(p=>p.value===reply.facts?.period)?.label||reply.facts.period}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{REGISTRATION_TYPES.map(t=><div key={t} className="rounded-xl p-3" style={{background:REGISTRATION_STYLE[t].tint,color:REGISTRATION_STYLE[t].text}}><p className="text-xs font-bold">{REGISTRATION_STYLE[t].label}</p><p className="text-xl font-black tabular-nums">{reply.facts?.enrollments[t]??"—"}</p><p className="text-[11px]">Period enrollments</p><p className="mt-2 text-sm font-bold">Total: {reply.facts?.membership[t]??"—"}</p></div>)}</div>{!reply.facts.coverageComplete&&<p className="text-xs font-semibold text-amber-900">Some reporting sources are incomplete.</p>}</div>}<p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-900">{reply.answer}</p><p className="mt-2 text-xs text-slate-600">Snapshot: {new Date(reply.capturedAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET. Recommendations require manager review.</p></div>}
  </section>;
}
