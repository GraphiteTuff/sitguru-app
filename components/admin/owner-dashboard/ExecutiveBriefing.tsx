"use client";
import {useState} from "react";
import Link from "next/link";
import {Sparkles} from "lucide-react";
export default function ExecutiveBriefing({topics}:{topics:{label:string;answer:string;href:string}[]}){
 const [selected,setSelected]=useState(0),topic=topics[selected]||topics[0];
 if(!topic)return null;
 return <section className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-4 sm:p-6">
  <div className="flex items-start gap-3"><span className="rounded-2xl bg-emerald-100 p-3 text-emerald-700"><Sparkles size={24}/></span><div><h2 className="text-xl font-black text-[#0F2744]">Scout &amp; Rogue · Executive briefing</h2><p className="mt-1 text-sm text-slate-600">Read-only, rules-based insights from this snapshot. No invented forecasts or external AI transmission.</p></div></div>
  <div className="mt-4 flex flex-wrap gap-2">{topics.map((t,i)=><button type="button" aria-pressed={selected===i} key={t.label} onClick={()=>setSelected(i)} className={"min-h-11 rounded-xl border px-3 py-2 text-sm font-bold "+(selected===i?"border-emerald-700 bg-emerald-700 !text-white":"border-emerald-100 bg-white text-emerald-800")}>{t.label}</button>)}</div>
  <div className="mt-4 rounded-2xl border border-emerald-100 bg-white p-4"><p className="text-sm font-medium leading-relaxed text-slate-700">{topic.answer}</p><Link href={topic.href} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold !text-emerald-700">Open detailed report →</Link></div>
 </section>;
}
