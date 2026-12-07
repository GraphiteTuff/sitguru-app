"use client";
import {useState} from "react";
import {Mail,MessageCircle,UserRound,CalendarDays,NotebookPen,Sparkles} from "lucide-react";
import {followupKey} from "@/lib/pack-crm/types";
import {emailComposeLinks,outreachDraft,outreachSummary} from "@/lib/pack-followups/outreach";
type ContactTask={id:string;crm_relationship_key?:string|null;source_type?:string|null;source_record_id?:string|null;member_name:string;member_type:string;task_type?:string;member_contact_email?:string|null;member_contact_location?:string;member_profile_url?:string|null;member_email:string|null;status:string};
type Activity={summary:string;actor_user_id:string;created_at:string};
export default function PackContactCard({task,activity,audience,refresh}:{task:ContactTask;activity:Activity[];audience:"admin"|"manager"|"intern";refresh:()=>Promise<void>}){
 const logs=activity.filter(a=>outreachSummary(a.summary));
 const contacted=logs.some(a=>{const r=outreachSummary(a.summary)?.result;return r==="sent"||r==="reply_received";});
 const [draft,setDraft]=useState(()=>outreachDraft({name:task.member_name,memberType:task.member_type,taskType:task.task_type,hasContact:contacted}));
 const [draftBusy,setDraftBusy]=useState(false),[draftMode,setDraftMode]=useState<"ai"|"template">("template");
 async function askScout(){setDraftBusy(true);setError("");try{const r=await fetch("/api/pack-followups/draft",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:task.id})});const j=await r.json();if(!r.ok||typeof j.subject!=="string"||typeof j.body!=="string")throw Error(j.error||"Scout could not prepare a draft.");setDraft({subject:j.subject.slice(0,180),body:j.body.slice(0,3000)});setDraftMode(j.mode==="ai"?"ai":"template");}catch(e){setError(e instanceof Error?e.message:"Scout is unavailable.");}finally{setDraftBusy(false);}}
 const [panel,setPanel]=useState<"email"|"log"|"schedule"|null>(null),[channel,setChannel]=useState("email"),[result,setResult]=useState("sent"),[note,setNote]=useState(""),[date,setDate]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const email=task.member_contact_email;
 const links=email?emailComposeLinks(email,draft.subject,draft.body):null;
 const toggle=(value:"email"|"log"|"schedule")=>{setPanel(p=>p===value?null:value);setNotice("");setError("");};
 async function save(payload:object){
  setBusy(true);setError("");setNotice("");
  try{
   const r=await fetch("/api/pack-followups",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:task.id,...payload})});
   const j=await r.json();if(!r.ok)throw Error(j.error||"Unable to save.");
   setNotice("Saved to Pack Follow-Ups.");setPanel(null);setNote("");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Unable to save.");}finally{setBusy(false);}
 }
 const control="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold";
 return <section aria-label={"Contact "+task.member_name} className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
  <div className="flex flex-wrap items-start justify-between gap-2">
   <div className="min-w-0">
    <h4 className="text-xs font-black uppercase tracking-wide text-emerald-900">Member contact & outreach</h4>
    <p className="mt-1 break-all text-sm font-semibold text-slate-800"><Mail className="mr-1 inline" size={15}/>{email||"No verified contact email available"}</p>
    {task.member_contact_location&&<p className="mt-1 text-xs text-slate-600">{task.member_contact_location}</p>}
   </div>
   <span className="rounded-full bg-white px-2 py-1 text-xs font-bold text-emerald-800">{logs.length} logged contacts</span>
  </div>
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
   <button type="button" disabled={!links} onClick={()=>toggle("email")} className={control+" bg-emerald-700 !text-white disabled:opacity-50"}><Mail size={15}/> Compose email</button>
   {followupKey(task)&&<a href={"/"+audience+"/pack-crm?key="+encodeURIComponent(followupKey(task)!)} className={control+" bg-emerald-100 text-emerald-900"}><UserRound size={15}/> CRM relationship</a>}
   <a href={"/"+audience+"/messages"} className={control+" bg-sky-100 text-sky-900"}><MessageCircle size={15}/> Open messaging</a>
   {task.member_profile_url&&<a href={task.member_profile_url} target="_blank" rel="noreferrer" className={control+" bg-violet-100 text-violet-900"}><UserRound size={15}/> View Guru profile</a>}
   <button type="button" onClick={()=>toggle("log")} className={control+" bg-amber-100 text-amber-900"}><NotebookPen size={15}/> Log contact</button>
   <button type="button" disabled={task.status==="cancelled"} onClick={()=>toggle("schedule")} className={control+" bg-indigo-100 text-indigo-900 disabled:opacity-50"}><CalendarDays size={15}/> Next follow-up</button>
  </div>
  {panel==="email"&&links&&<div className="space-y-3 rounded-xl border bg-white p-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><h5 className="font-bold text-slate-900">Personalized email draft</h5><button type="button" disabled={draftBusy} onClick={()=>void askScout()} className={control+" bg-violet-100 text-violet-900"}><Sparkles size={15}/> {draftBusy?"Scout is writing…":"Ask Scout to draft"}</button></div>
   <label className="block text-xs font-bold text-slate-700">Subject<input value={draft.subject} maxLength={180} onChange={e=>setDraft(d=>({...d,subject:e.target.value}))} className="mt-1 w-full rounded-lg border p-2 text-sm"/></label>
   <label className="block text-xs font-bold text-slate-700">Email<textarea rows={8} value={draft.body} maxLength={3000} onChange={e=>setDraft(d=>({...d,body:e.target.value}))} className="mt-1 w-full rounded-lg border p-2 text-sm"/></label>
   <div className="flex flex-wrap gap-2"><a href={links.outlook} target="_blank" rel="noreferrer" className={control+" bg-blue-700 !text-white"}>Open Outlook draft</a><a href={links.mail} className={control+" border text-slate-800"}>Open email app</a><button type="button" onClick={()=>{setChannel("email");setPanel("log");}} className={control+" border text-slate-800"}>Log after sending</button></div>
   <p className="text-xs text-slate-600">Review the recipient and message in your SitGuru mailbox before sending. Opening a draft does not send or log an email. {draftMode==="ai"?"Scout AI generated this draft from the member category and outreach outcome.":"Suggested text is template-based."}</p>
  </div>}
  {panel==="log"&&<form onSubmit={e=>{e.preventDefault();void save({action:"outreach",channel,result,summary:note});}} className="grid gap-2 rounded-xl border bg-white p-3 sm:grid-cols-2">
   <label className="text-xs font-bold">Channel<select value={channel} onChange={e=>setChannel(e.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="email">Email</option><option value="sitguru">SitGuru message</option><option value="phone">Phone</option><option value="other">Other</option></select></label>
   <label className="text-xs font-bold">Outcome<select value={result} onChange={e=>setResult(e.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="sent">Sent / completed contact</option><option value="reply_received">Reply received</option><option value="no_response">No response</option><option value="attempted">Contact attempted</option></select></label>
   <label className="text-xs font-bold sm:col-span-2">Outreach notes<textarea required maxLength={1000} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="What did you discuss? What is the next step?" className="mt-1 w-full rounded-lg border p-2"/></label>
   <button disabled={busy} className={control+" bg-emerald-700 !text-white disabled:opacity-50"}>Save contact record</button>
  </form>}
  {panel==="schedule"&&<form onSubmit={e=>{e.preventDefault();const due=new Date(date+"T15:00:00");if(Number.isNaN(due.getTime()))return;void save({action:"reschedule",due_at:due.toISOString()});}} className="space-y-2 rounded-xl border bg-white p-3">
   <label className="block text-xs font-bold">Next follow-up date<input type="date" required value={date} onChange={e=>setDate(e.target.value)} className="mt-1 w-full rounded-lg border p-2"/></label>
   <div className="flex flex-wrap gap-2">{[7,14,30].map(days=><button key={days} type="button" onClick={()=>{const d=new Date();d.setDate(d.getDate()+days);setDate([d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"));}} className={control+" bg-indigo-100 text-indigo-900"}>In {days} days</button>)}</div>
   <p className="text-xs text-slate-600">Reschedules this task and reopens it while preserving its activity history. An internal reminder is set one day before the new date.</p>
   <button disabled={busy} className={control+" bg-indigo-700 !text-white disabled:opacity-50"}>Save next follow-up</button>
  </form>}
  {notice&&<p role="status" className="text-xs font-bold text-emerald-900">{notice}</p>}
  {error&&<p role="alert" className="text-xs font-bold text-rose-900">{error}</p>}
 </section>;
}
