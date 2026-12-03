"use client";
import { useState } from "react";
import Image from "next/image";
import { Bot,CalendarCheck,MessageCircle,ShieldCheck,Sparkles } from "lucide-react";
import { SCOUT_AVATAR } from "@/lib/companions/avatar-assets";
type Report={answer:string;advice:string;mode:"ai"|"rule-based";facts:{start:string;end:string;timezone:string;total:number;open:number;overdue:number;escalated:number};items:Array<{id:string;name:string;due:string;status:string;kind:string;assignedTo:string;escalated:boolean}>;capturedAt:string};
const prompts=["What follow-ups are due this week?","Show next week, Sunday through Saturday.","What is overdue?","Help me prioritize outreach this week."];
export default function ScoutPackAssistant({onSelectDay}:{onSelectDay:(day:string)=>void}){
 const [question,setQuestion]=useState("");
 const [reply,setReply]=useState<Report|null>(null);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 async function ask(value:string){
  if(busy||!value.trim())return;
  setBusy(true);setQuestion(value);setReply(null);setError("");
  try{
   const response=await fetch("/api/pack-followups/advisor",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:value.trim()})});
   const data=await response.json();
   if(!response.ok||typeof data.answer!=="string")throw new Error(data.error||"Scout could not load the follow-up schedule.");
   setReply(data);
  }catch(e){setError(e instanceof Error?e.message:"The assistant is temporarily unavailable.");}
  finally{setBusy(false);}
 }
 return <section aria-label="Scout Pack Assistant" className="overflow-hidden rounded-[28px] border border-violet-200 bg-white shadow-md">
  <div className="bg-gradient-to-r from-violet-900 via-indigo-800 to-sky-800 px-4 py-5 sm:px-6">
   <div className="flex items-start gap-4">
    <Image src={SCOUT_AVATAR.src} width={64} height={64} alt="Scout, SitGuru's assistant" className="h-14 w-14 shrink-0 rounded-full border-2 border-white bg-white object-cover shadow-md" style={{objectPosition:SCOUT_AVATAR.objectPosition}}/>
    <div className="min-w-0">
     <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest !text-violet-100"><Sparkles size={15}/> Your SitGuru AI companion</p>
     <h2 className="mt-1 text-2xl font-black !text-white">Ask Scout about follow-ups</h2>
     <p className="mt-2 text-sm font-medium !text-white">“Who needs a follow-up this week?” Get verified tasks, Sunday–Saturday reminders, escalation counts, and practical outreach guidance.</p>
    </div>
   </div>
  </div>
  <div className="space-y-4 p-4 sm:p-5">
   <div className="flex flex-wrap gap-2">{prompts.map(p=><button key={p} disabled={busy} onClick={()=>void ask(p)} type="button" className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-left text-xs font-bold text-violet-900 transition hover:bg-violet-100 disabled:opacity-60">{p}</button>)}</div>
   <form onSubmit={e=>{e.preventDefault();void ask(question);}} className="flex flex-col gap-2 sm:flex-row sm:items-end">
    <label className="block min-w-0 flex-1 text-xs font-bold text-slate-800">Ask Scout anything about your Pack Follow-Ups
     <input value={question} maxLength={600} onChange={e=>setQuestion(e.target.value)} placeholder="Which Gurus and Pet Parents should I contact this week?" className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"/>
    </label>
    <button disabled={busy||!question.trim()} type="submit" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-black !text-white hover:bg-violet-800 disabled:opacity-60"><MessageCircle size={17}/>{busy?"Checking schedule…":"Ask Scout"}</button>
   </form>
   {error&&<p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-900">{error}</p>}
   {reply&&<div aria-live="polite" className="space-y-3 rounded-2xl border border-violet-200 bg-gradient-to-b from-violet-50 to-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
     <p className="flex items-center gap-2 text-sm font-black text-violet-900"><CalendarCheck size={18}/> Verified schedule · {reply.facts.start} – {reply.facts.end}</p>
     <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-violet-900">{reply.mode==="ai"?"Scout AI + live tasks":"Verified schedule briefing"}</span>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
     {([{label:"Scheduled",value:reply.facts.total,color:"bg-sky-100 text-sky-950"},{label:"Still open",value:reply.facts.open,color:"bg-emerald-100 text-emerald-950"},{label:"Overdue before week",value:reply.facts.overdue,color:"bg-amber-100 text-amber-950"},{label:"Escalated",value:reply.facts.escalated,color:"bg-rose-100 text-rose-950"}]).map(c=><div key={c.label} className={`rounded-xl p-3 ${c.color}`}><p className="text-2xl font-black">{c.value}</p><p className="text-xs font-bold">{c.label}</p></div>)}
    </div>
    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">{reply.answer}</p>
    {!!reply.advice&&<div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3"><p className="flex items-center gap-2 text-xs font-black text-indigo-900"><Sparkles size={15}/> Scout&apos;s recommendations</p><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-900">{reply.advice}</p></div>}
    {reply.items.length>0&&<div className="space-y-2"><h3 className="text-sm font-black text-slate-950">Open the date on your calendar</h3><div className="flex flex-wrap gap-2">{[...new Set(reply.items.map(t=>t.due))].map(d=><button key={d} type="button" onClick={()=>onSelectDay(d)} className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-violet-900 ring-1 ring-violet-200 hover:bg-violet-100">{d} · view tasks</button>)}</div></div>}
    <p className="flex items-start gap-2 text-[11px] font-medium text-slate-600"><ShieldCheck size={15} className="shrink-0"/>Scout reads saved Pack Follow-Ups only. Asking a question does not create, send, or change a reminder. Stored member names are not sent to the AI model. Snapshot: {new Date(reply.capturedAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET.</p>
   </div>}
   {!reply&&<p className="flex items-center gap-2 text-xs font-medium text-slate-600"><Bot size={15}/> Scout can help plan outreach and summarize saved reminders. Create or edit assignments using the follow-up controls.</p>}
  </div>
 </section>;
}
