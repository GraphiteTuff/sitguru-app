"use client";
import { useMemo,useState } from "react";
import { ChevronLeft,ChevronRight,CalendarDays } from "lucide-react";
type TaskDate={id:string;due_at:string;status:string};
export default function PackCalendarGrid({tasks,selected,onChoose}:{tasks:TaskDate[];selected:string;onChoose:(day:string)=>void}){
 const [cursor,setCursor]=useState(()=>new Date().toISOString().slice(0,7));
 const [year,month]=cursor.split("-").map(Number);
 const cells=useMemo(()=>{
  const first=new Date(Date.UTC(year,month-1,1));
  const start=first.getUTCDay();
  return Array.from({length:42},(_,i)=>{
   const d=new Date(Date.UTC(year,month-1,i-start+1));
   return {day:d.getUTCDate(),date:d.toISOString().slice(0,10),current:d.getUTCMonth()===month-1};
  });
 },[year,month]);
 const byDate=new Map<string,number>();
 for(const task of tasks){if(task.status==="cancelled")continue;const day=task.due_at.slice(0,10);byDate.set(day,(byDate.get(day)||0)+1);}
 function move(n:number){const d=new Date(Date.UTC(year,month-1+n,1));setCursor(d.toISOString().slice(0,7));}
 return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><CalendarDays className="text-violet-700" size={20}/><h2 className="text-lg font-black text-slate-900">Team follow-up calendar</h2></div><div className="flex items-center gap-2"><button type="button" aria-label="Previous month" onClick={()=>move(-1)} className="rounded-lg border px-3 py-2 font-bold">‹</button><span className="min-w-32 text-center text-sm font-bold text-slate-800">{new Date(Date.UTC(year,month-1,1)).toLocaleDateString("en-US",{timeZone:"UTC",month:"long",year:"numeric"})}</span><button type="button" aria-label="Next month" onClick={()=>move(1)} className="rounded-lg border px-3 py-2 font-bold">›</button></div></div>
  <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-500">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><span key={d}>{d}</span>)}</div>
  <div className="mt-1 grid grid-cols-7 gap-1">{cells.map(cell=><button type="button" key={cell.date} onClick={()=>onChoose(selected===cell.date?"":cell.date)} aria-label={`${cell.date}, ${byDate.get(cell.date)||0} follow-ups`} className={`flex min-h-14 flex-col items-center justify-center rounded-lg border p-1 text-xs font-bold ${selected===cell.date?"border-violet-700 bg-violet-700 text-white":cell.current?"border-slate-100 bg-slate-50 text-slate-800":"border-slate-100 bg-white text-slate-400"}`}>{cell.day}{byDate.has(cell.date)&&<span className={`mt-1 rounded-full px-2 py-0.5 text-[10px] ${selected===cell.date?"bg-white/20":"bg-emerald-100 text-emerald-900"}`}>{byDate.get(cell.date)}</span>}</button>)}</div>
  {selected&&<button type="button" onClick={()=>onChoose("")} className="mt-3 text-xs font-bold text-violet-700">Clear selected date · {selected}</button>}
 </section>;
}
