"use client";
import { TrustFramework } from "@/components/sitguru/CorporateIdentity";
import {useState} from "react";
import {playbookChapters,parsePlaybookFinding} from "@/lib/internship/growth-program-plan";

export default function LivingGrowthPlaybook({findings}:{findings:{id:string;verified_result:string}[]}){
  const rows=findings.map(f=>({id:f.id,...parsePlaybookFinding(f.verified_result)}));
  const semesters=Array.from(new Set(["Spring 2027",...rows.map(r=>r.semester)]));
  const [edition,setEdition]=useState("Spring 2027");
  const [query,setQuery]=useState("");
  const filtered=rows.filter(r=>(edition==="all"||r.semester===edition)&&(!query.trim()||(r.chapter+" "+r.summary+" "+r.status).toLowerCase().includes(query.trim().toLowerCase())));
  return <section className="space-y-3 rounded-3xl border border-violet-200 bg-white p-4 text-slate-950 sm:p-6">
    <header className="rounded-2xl bg-violet-50 p-4 text-violet-950"><h2 className="text-2xl font-black">Living Growth Playbook</h2><p className="font-semibold">{edition==="Spring 2027"?"Spring 2027 · Foundational Edition":edition==="all"?"All editions":edition}</p><p className="text-sm">Supervisor-approved findings, limitations, costs, recommendations and next experiments. Revisit and test these lessons in future semesters.</p></header>
    <TrustFramework audience="intern" compact />
    <p className="text-sm font-bold">Spring 2027 plan · 4 interns × 4 individual academic deliverables = 16 deliverables feeding one company playbook.</p>
    <div className="grid gap-2 sm:grid-cols-2"><label className="font-bold">Semester<select value={edition} onChange={e=>setEdition(e.target.value)} className="block min-h-11 w-full rounded-xl border bg-white p-2"><option value="all">All editions</option>{semesters.map(s=><option key={s}>{s}</option>)}</select></label><label className="font-bold">Search findings<input value={query} onChange={e=>setQuery(e.target.value)} className="block min-h-11 w-full rounded-xl border p-2" placeholder="Campus, referrals, results..."/></label></div>
    <p className="text-sm">{filtered.length} reviewed and shared findings · 17 chapters</p>
    <div className="grid gap-2 md:grid-cols-2">{playbookChapters.map((chapter,i)=>{const entries=filtered.filter(r=>r.chapter===chapter);return <details key={chapter} className="rounded-xl border border-slate-200 p-3">
      <summary className="cursor-pointer font-bold text-violet-950">{i+1}. {chapter} <span className="text-sm font-normal text-slate-600">· {entries.length}</span></summary>{entries.length?entries.map(r=><article key={r.id} className="mt-3 whitespace-pre-wrap break-words border-t pt-2 text-sm"><p className="font-bold text-teal-800">{r.semester} · {r.date} · {r.status}</p><p>{r.summary}</p></article>):<p className="mt-2 text-sm text-slate-600">No matching approved findings yet.</p>}
    </details>})}</div>
  </section>
}
