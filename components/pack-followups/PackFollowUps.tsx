"use client";
import PackCalendarGrid from "./PackCalendarGrid";
import ScoutPackAssistant from "./ScoutPackAssistant";
import PackMemberAvatar from "./PackMemberAvatar";
import PackContactCard from "./PackContactCard";
import {outreachSummary} from "@/lib/pack-followups/outreach";
import { useCallback,useEffect,useState } from "react";
import {internDraftStorageKey,readInternDraft,writeInternDraft,clearInternDraft} from "@/lib/internship/intern-draft-storage";
import { PawPrint,Plus,RefreshCw,AlertTriangle,CalendarDays } from "lucide-react";
type Activity={followup_id:string;actor_user_id:string;action:string;summary:string;created_at:string};
type StaffOption={id:string;name:string;role:string};
type Task={id:string;crm_relationship_key?:string|null;source_type?:string|null;source_record_id?:string|null;member_avatar_url?:string|null;member_name:string;member_email:string|null;member_contact_email?:string|null;member_contact_location?:string;member_profile_url?:string|null;task_type?:string;member_type:string;title:string;notes:string;due_at:string;assigned_user_id:string;created_by:string;status:string;escalation_status:string;escalation_reason:string|null;escalation_target:string|null;escalation_priority:string|null};
export default function PackFollowUps({audience,actorId}:{audience:"admin"|"manager"|"intern";actorId:string}){
 const [activity,setActivity]=useState<Activity[]>([]),[team,setTeam]=useState<StaffOption[]>([]),[tasks,setTasks]=useState<Task[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true),[creating,setCreating]=useState(false),[busy,setBusy]=useState(false),[filter,setFilter]=useState("all"),[selectedDate,setSelectedDate]=useState("");
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[memberType,setMemberType]=useState("guru"),[kind,setKind]=useState("welcome"),[title,setTitle]=useState("Personal welcome follow-up"),[date,setDate]=useState(""),[notes,setNotes]=useState(""),[assignee,setAssignee]=useState(actorId);
 const [reminderDays,setReminderDays]=useState(1),[historyId,setHistoryId]=useState<string|null>(null);
 const [followDraftReady,setFollowDraftReady]=useState(audience!=="intern");
 const followDraftKey=internDraftStorageKey(["pack-followup",audience,actorId]);
 const [importing,setImporting]=useState(false),[importResult,setImportResult]=useState("");
 const [escalateId,setEscalateId]=useState<string|null>(null),[target,setTarget]=useState("manager"),[priority,setPriority]=useState("normal"),[reason,setReason]=useState("");
 const refresh=useCallback(async()=>{setLoading(true);try{const r=await fetch("/api/pack-followups",{cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.error||"Could not load");setTasks(j.tasks||[]);setTeam(j.team||[]);setActivity(j.activity||[]);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not load");}finally{setLoading(false);}},[]);
 const [today,setToday]=useState<number|null>(null);
 useEffect(()=>{
  // Hydrate the browser-only query and clock after mount, and keep the overdue display fresh.
  const initialize=window.setTimeout(()=>{
   setToday(Date.now());
   const params=new URLSearchParams(window.location.search);const member=params.get("member");
   if(member){setName(member.slice(0,180));setEmail((params.get("email")||"").slice(0,254));const category=params.get("type");if(category==="guru"||category==="pet_parent")setMemberType(category);setCreating(true);}
   void refresh();
   if(audience==="intern"){
    const draft=readInternDraft(followDraftKey);
    if(draft){
     if(typeof draft.name==="string"&&draft.name)setName(draft.name);
     if(typeof draft.email==="string")setEmail(draft.email);
     if(typeof draft.memberType==="string")setMemberType(draft.memberType);
     if(typeof draft.kind==="string")setKind(draft.kind);
     if(typeof draft.title==="string"&&draft.title)setTitle(draft.title);
     if(typeof draft.date==="string")setDate(draft.date);
     if(typeof draft.notes==="string")setNotes(draft.notes);
     if(draft.name||draft.notes||draft.email)setCreating(true);
    }
    setFollowDraftReady(true);
   }
  },0);
  const clock=window.setInterval(()=>setToday(Date.now()),60000);
  return()=>{window.clearTimeout(initialize);window.clearInterval(clock);};
 },[audience,followDraftKey,refresh]);
 useEffect(()=>{
  if(audience!=="intern"||!followDraftReady)return;
  writeInternDraft(followDraftKey,{name,email,memberType,kind,title,date,notes});
 },[audience,date,email,followDraftKey,followDraftReady,kind,memberType,name,notes,title]);
 async function send(payload:object,method:"POST"|"PATCH"){setBusy(true);try{const r=await fetch("/api/pack-followups",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const j=await r.json();if(!r.ok)throw Error(j.error||"Could not save");setCreating(false);setEscalateId(null);setReason("");if(audience==="intern")clearInternDraft(followDraftKey);await refresh();}catch(e){setError(e instanceof Error?e.message:"Could not save");}finally{setBusy(false);}}
 async function importRecent(){
  if(importing)return;
  setImporting(true);setImportResult("");
  try{
   const r=await fetch("/api/pack-followups/import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({dryRun:false})});
   const j=await r.json();
   if(!r.ok)throw Error(j.error||"Import failed.");
   setImportResult(`Added ${j.created} follow-ups · ${j.skipped} already represented · ${j.failed||0} errors. Gurus: ${j.candidates.gurus}; Pet Parents: ${j.candidates.petParents}; Partners: ${j.candidates.partners}.`);
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Import failed.");}
  finally{setImporting(false);}
 }
 const open=tasks.filter(t=>!["done","cancelled"].includes(t.status)),overdue=open.filter(t=>today!==null&&new Date(t.due_at).getTime()<today);
 const outreach=activity.map(a=>({id:a.followup_id,record:outreachSummary(a.summary)})).filter(a=>a.record!==null);
 const contacted=new Set(outreach.filter(a=>a.record?.result==="sent"||a.record?.result==="reply_received").map(a=>a.id));
 const replies=new Set(outreach.filter(a=>a.record?.result==="reply_received").map(a=>a.id));
 const shown=tasks.filter(t=>(!selectedDate||t.due_at.slice(0,10)===selectedDate)&&(filter==="all"||filter==="mine"&&t.assigned_user_id===actorId||filter==="overdue"&&overdue.includes(t)||filter==="escalated"&&t.escalation_status==="open"||filter==="completed"&&t.status==="done"));
 return <main className="mx-auto max-w-7xl space-y-5 pb-10">
  <div aria-label="Pack Follow-Ups heading" className="rounded-[1.75rem] border border-emerald-700 p-6 shadow-lg" style={{background:"linear-gradient(110deg,#065f46 0%,#0f766e 52%,#3730a3 100%)",color:"#ffffff"}}><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest !text-emerald-100" style={{color:"#d1fae5"}}><PawPrint size={17}/> SitGuru Team Success</p><h1 className="mt-2 text-3xl font-black !text-white" style={{color:"#ffffff",textShadow:"0 1px 3px rgba(0,0,0,.22)"}}>Pack Follow-Ups</h1><p className="mt-1 !text-emerald-50" style={{color:"#ecfdf5"}}>Bring new people into the pack, stay connected, and escalate concerns together.</p></div><button onClick={()=>setCreating(v=>!v)} className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-bold !text-emerald-900 shadow-sm" style={{color:"#064e3b"}}><Plus size={17}/> New Follow-Up</button><a href={"/"+audience+"/pack-crm"} className="flex min-h-11 items-center rounded-xl bg-emerald-100 px-4 font-bold !text-emerald-900">Pack Relationship Center</a></div></div>
  {audience==="admin"&&<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4"><div><h2 className="font-black text-violet-950">New member follow-ups · last 30 days</h2><p className="mt-1 text-xs font-semibold text-violet-800">Automatically syncs registered Gurus, Pet Parents, and Partners daily. Existing records are deduplicated. Assignments begin with Ava for distribution; no emails are sent.</p></div><button type="button" disabled={importing} onClick={()=>void importRecent()} className="rounded-xl bg-violet-700 px-4 py-3 text-sm font-black !text-white disabled:opacity-50">{importing?"Syncing…":"Sync past 30 days"}</button>{importResult&&<p role="status" className="w-full rounded-xl bg-white p-3 text-xs font-bold text-violet-950">{importResult}</p>}</div>}
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Total",tasks.length,"text-blue-700"],["Active",open.length,"text-emerald-700"],["Overdue",overdue.length,"text-orange-700"],["Escalated",tasks.filter(t=>t.escalation_status==="open").length,"text-rose-700"]].map(([label,value,color])=><div key={label} className="rounded-2xl border bg-white p-4 shadow-sm"><p className={`text-3xl font-black ${color}`}>{value}</p><p className="text-sm font-semibold text-slate-600">{label}</p></div>)}</div>
  <section aria-label="Outreach overview" className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Contact email available",tasks.filter(t=>t.member_contact_email).length,"bg-sky-50 text-sky-900"],["Contacted follow-ups",contacted.size,"bg-emerald-50 text-emerald-900"],["Replies logged",replies.size,"bg-violet-50 text-violet-900"],["Outreach records",outreach.length,"bg-amber-50 text-amber-900"]].map(([label,value,color])=><div key={label} className={"rounded-xl border p-4 "+color}><p className="text-2xl font-black">{value}</p><p className="text-xs font-bold">{label}</p></div>)}<p className="col-span-full text-xs text-slate-500">Based on accessible follow-ups and the latest 500 activity records; email delivery and responses are recorded by staff.</p></section>
  <ScoutPackAssistant onSelectDay={(day)=>{setSelectedDate(day);setFilter("all");document.getElementById("pack-task-list")?.scrollIntoView({behavior:"smooth",block:"start"});}}/>
  <PackCalendarGrid tasks={tasks} selected={selectedDate} onChoose={setSelectedDate}/>
  {error&&<p role="alert" className="rounded-xl bg-rose-50 p-4 font-semibold text-rose-900">{error}</p>}
  {creating&&<form onSubmit={e=>{e.preventDefault();void send({member_type:memberType,member_name:name,member_email:email,task_type:kind,title,notes,due_at:new Date(date+"T15:00:00").toISOString(),reminder_at:new Date(new Date(date+"T09:00:00").getTime()-reminderDays*86400000).toISOString(),assigned_user_id:assignee},"POST");}} className="grid gap-3 rounded-2xl border bg-white p-5 shadow-sm sm:grid-cols-2">
   <h2 className="sm:col-span-2 text-xl font-black text-slate-950">Create follow-up</h2>
   <label className="text-sm font-bold">Member name<input required value={name} onChange={e=>setName(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
   <label className="text-sm font-bold">Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
   <label className="text-sm font-bold">Member category<select value={memberType} onChange={e=>setMemberType(e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="guru">Guru</option><option value="pet_parent">Pet Parent</option><option value="partner">Partner</option><option value="other">Other</option></select></label>
   <label className="text-sm font-bold">Purpose<select value={kind} onChange={e=>setKind(e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="welcome">Welcome</option><option value="profile">Profile assistance</option><option value="referral">Referral / growth</option><option value="support">Member support</option><option value="other">Other</option></select></label>
   <label className="text-sm font-bold">Task title<input required value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
   <label className="text-sm font-bold">Due date<input type="date" required value={date} onChange={e=>setDate(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
   <label className="text-sm font-bold">Remind me<select value={reminderDays} onChange={e=>setReminderDays(Number(e.target.value))} className="mt-1 w-full rounded-xl border p-3"><option value={0}>On the due date</option><option value={1}>1 day before</option><option value={2}>2 days before</option><option value={3}>3 days before</option></select></label>
   {audience!=="intern"&&<label className="text-sm font-bold sm:col-span-2">Assigned to<select required value={assignee} onChange={e=>setAssignee(e.target.value)} className="mt-1 w-full rounded-xl border p-3">{team.map(person=><option key={person.id} value={person.id}>{person.name} ({person.role})</option>)}</select></label>}
   <label className="text-sm font-bold sm:col-span-2">Notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border p-3"/></label>
   <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Save follow-up</button>{audience==="intern"?<button type="button" onClick={()=>writeInternDraft(followDraftKey,{name,email,memberType,kind,title,date,notes})} className="rounded-xl border px-5 py-3 font-bold">Save draft</button>:null}<button type="button" onClick={()=>setCreating(false)} className="rounded-xl border px-5 py-3">Cancel</button></div>
  </form>}
  <section id="pack-task-list" className="scroll-mt-24 rounded-2xl border bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2">{[["all","All"],["mine","Mine"],["overdue","Overdue"],["escalated","Escalated"],["completed","Completed"]].map(([v,l])=><button key={v} onClick={()=>setFilter(v)} className={`rounded-xl px-3 py-2 text-sm font-bold ${filter===v?"bg-emerald-700 text-white":"bg-slate-100 text-slate-700"}`}>{l}</button>)}</div><button onClick={()=>void refresh()} className="flex items-center gap-2 text-sm font-bold text-slate-700"><RefreshCw size={16}/> Refresh</button></div>
  <div className="mt-4 space-y-3">{loading&&tasks.length===0?<p className="p-4">Loading…</p>:shown.length===0?<p className="p-4 text-slate-600">No follow-ups here yet.</p>:shown.map(t=><article key={t.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex items-center gap-3"><PackMemberAvatar name={t.member_name} memberType={t.member_type} url={t.member_avatar_url}/><h3 className="min-w-0 text-base font-black text-slate-950"><span className="break-words">{t.member_name}</span> <span className="ml-1 inline-block rounded-full bg-blue-50 px-2 py-1 align-middle text-xs text-blue-800">{t.member_type.replace("_"," ")}</span></h3></div><p className="mt-1 font-semibold text-slate-800">{t.title}</p><p className="text-xs text-slate-600"><CalendarDays className="mr-1 inline" size={13}/> {new Date(t.due_at).toLocaleDateString()} · {t.status} · {t.assigned_user_id===actorId?"Your follow-up":`Assigned: ${team.find(p=>p.id===t.assigned_user_id)?.name||"Team member"}`}</p>{t.notes&&<p className="mt-2 text-sm text-slate-700">{t.notes}</p>}{t.escalation_status==="open"&&<p className="mt-2 rounded-lg bg-rose-50 p-2 text-sm font-bold text-rose-900"><AlertTriangle className="mr-1 inline" size={15}/> Escalated to {t.escalation_target} ({t.escalation_priority}): {t.escalation_reason}</p>}</div><div className="flex flex-wrap gap-2">{t.status!=="done"&&t.status!=="cancelled"&&<><button disabled={busy} onClick={()=>void send({action:"status",id:t.id,status:"in_progress"},"PATCH")} className="rounded-lg border px-3 py-2 text-xs font-bold">In progress</button><button disabled={busy} onClick={()=>void send({action:"status",id:t.id,status:"done"},"PATCH")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Complete</button></>}<button type="button" onClick={()=>setHistoryId(historyId===t.id?null:t.id)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800">History</button>{audience!=="intern"&&<select aria-label="Reassign follow-up" disabled={busy} value={t.assigned_user_id} onChange={e=>void send({action:"reassign",id:t.id,assigned_user_id:e.target.value},"PATCH")} className="rounded-lg border bg-white px-2 py-2 text-xs font-bold">{team.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}<button onClick={()=>setEscalateId(escalateId===t.id?null:t.id)} className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-800">Escalate issue</button>{audience!=="intern"&&t.escalation_status==="open"&&<button disabled={busy} onClick={()=>{const resolution=window.prompt("Describe how the issue was resolved:");if(resolution&&resolution.trim().length>=5)void send({action:"resolve",id:t.id,resolution},"PATCH");}} className="rounded-lg border border-green-200 px-3 py-2 text-xs font-bold">Resolve escalation</button>}</div></div>
   <PackContactCard task={t} activity={activity.filter(item=>item.followup_id===t.id)} audience={audience} refresh={refresh}/>
   {historyId===t.id&&<div className="mt-3 rounded-xl bg-indigo-50 p-3"><h4 className="text-sm font-black text-indigo-900">Outreach activity</h4>{activity.filter(item=>item.followup_id===t.id).length===0?<p className="text-sm">No activity logged yet.</p>:activity.filter(item=>item.followup_id===t.id).map((item,i)=><p key={i} className="border-b border-indigo-100 py-2 text-xs text-indigo-900"><strong>{outreachSummary(item.summary)?"Contact":item.action}</strong> · {team.find(p=>p.id===item.actor_user_id)?.name||"Team member"} · {new Date(item.created_at).toLocaleString()} · {item.summary}</p>)}</div>}
   {escalateId===t.id&&<form onSubmit={e=>{e.preventDefault();void send({action:"escalate",id:t.id,target,priority,reason},"PATCH");}} className="mt-4 grid gap-3 rounded-xl bg-orange-50 p-3 sm:grid-cols-2"><label className="text-sm font-bold">Escalate to<select value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="manager">Ava / manager</option><option value="admin">Admin</option><option value="both">Ava and Admin</option></select></label><label className="text-sm font-bold">Priority<select value={priority} onChange={e=>setPriority(e.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="normal">Normal</option><option value="urgent">Urgent</option></select></label><label className="text-sm font-bold sm:col-span-2">Reason<textarea required minLength={5} value={reason} onChange={e=>setReason(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border p-2"/></label><button disabled={busy} className="rounded-lg bg-orange-700 px-4 py-2 font-bold text-white">Escalate</button></form>}
  </article>)}</div></section><p className="text-xs text-slate-500">Team activity is shared. Email reminders, automatic welcome campaigns, and Outlook calendar sync require a separate verified integration.</p>
 </main>;
}
