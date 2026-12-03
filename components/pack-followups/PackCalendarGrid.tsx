"use client";
import { useMemo,useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { easternDayKey, weekWindow, dayShift, taskDayKey } from "@/lib/pack-followups/week";
type TaskDate={id:string;due_at:string;status:string;member_type?:string;escalation_status?:string};
type DayCount={total:number,guru:number,parent:number,partner:number,escalated:number,done:number};
function monthLabel(year:number,month:number){return new Date(Date.UTC(year,month-1,1)).toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"UTC"});}
export default function PackCalendarGrid({tasks,selected,onChoose}:{tasks:TaskDate[];selected:string;onChoose:(day:string)=>void}){
 const today=easternDayKey();
 const [cursor,setCursor]=useState(()=>today.slice(0,7));
 const [highlightWeek,setHighlightWeek]=useState(true);
 const [year,month]=cursor.split("-").map(Number);
 const activeWeek=weekWindow(today);
 const cells=useMemo(()=>{
  const first=new Date(Date.UTC(year,month-1,1));
  return Array.from({length:42},(_,i)=>{
   const d=new Date(Date.UTC(year,month-1,i-first.getUTCDay()+1));
   return {day:d.getUTCDate(),date:d.toISOString().slice(0,10),current:d.getUTCMonth()===month-1};
  });
 },[year,month]);
 const byDate=useMemo(()=>{
  const map=new Map<string,DayCount>();
  for(const task of tasks){
   if(task.status==="cancelled")continue;
   const day=taskDayKey(task.due_at),n=map.get(day)||{total:0,guru:0,parent:0,partner:0,escalated:0,done:0};
   n.total++;if(task.member_type==="guru")n.guru++;if(task.member_type==="pet_parent")n.parent++;if(task.member_type==="partner")n.partner++;
   if(task.escalation_status==="open")n.escalated++;if(task.status==="done")n.done++;
   map.set(day,n);
  }
  return map;
 },[tasks]);
 function move(delta:number){setCursor(new Date(Date.UTC(year,month-1+delta,1)).toISOString().slice(0,7));}
 function thisWeek(){setCursor(today.slice(0,7));setHighlightWeek(true);onChoose("");}
 const currentWeekTasks=tasks.filter(t=>t.status!=="cancelled"&&taskDayKey(t.due_at)>=activeWeek.start&&taskDayKey(t.due_at)<=activeWeek.end).length;
 return <section aria-label="SitGuru Pack Follow-Ups calendar" className="overflow-hidden rounded-[28px] border border-emerald-200 bg-white shadow-md">
  <div className="relative overflow-hidden bg-gradient-to-r from-[#14532d] via-[#0f766e] to-[#3730a3] px-4 py-5 text-white sm:px-6">
   <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="min-w-0">
     <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest !text-emerald-100"><CalendarDays size={17}/> Pack planning headquarters</p>
     <h2 className="mt-2 text-2xl font-black !text-white sm:text-3xl">Team Follow-Up Calendar</h2>
     <p className="mt-2 max-w-2xl text-sm font-semibold !text-white">Color-coded Guru, Pet Parent, and escalation schedules. Your workweek runs Sunday through Saturday (Eastern Time).</p>
    </div>
    <div className="rounded-2xl border border-white/30 bg-white/15 px-4 py-3 text-center backdrop-blur-sm">
     <p className="text-xs font-bold !text-white">This week</p>
     <p className="text-2xl font-black !text-white">{currentWeekTasks}</p>
     <p className="text-[11px] !text-white">scheduled follow-ups</p>
    </div>
   </div>
  </div>
  <div className="space-y-4 px-3 py-4 sm:px-5">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2">
     <button type="button" aria-label="Previous month" onClick={()=>move(-1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-100"><ChevronLeft size={18}/></button>
     <h3 className="min-w-32 text-center text-lg font-black text-slate-950 sm:text-xl">{monthLabel(year,month)}</h3>
     <button type="button" aria-label="Next month" onClick={()=>move(1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-100"><ChevronRight size={18}/></button>
    </div>
    <div className="flex flex-wrap gap-2">
     <button type="button" onClick={thisWeek} className="rounded-xl bg-violet-100 px-4 py-2 text-xs font-black text-violet-900 hover:bg-violet-200">This week · Sun–Sat</button>
     <button type="button" onClick={()=>{setHighlightWeek(false);onChoose(today);setCursor(today.slice(0,7));}} className="rounded-xl bg-emerald-100 px-4 py-2 text-xs font-black text-emerald-900 hover:bg-emerald-200">Today</button>
    </div>
   </div>
   <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-50 p-3 text-xs font-bold text-slate-800">
    <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-emerald-500"/> Guru</span>
    <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-sky-500"/> Pet Parent</span>
    <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-violet-500"/> Partner</span><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-orange-500"/> Other</span>
    <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-rose-500"/> Escalation</span>
    <span className="ml-auto flex items-center gap-2"><Sparkles size={14} className="text-violet-700"/> Click a day to filter tasks</span>
   </div>
   <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black uppercase tracking-wide text-slate-900 sm:gap-2">
    {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><span key={d} className="rounded-lg bg-slate-100 py-2">{d}</span>)}
   </div>
   <div className="grid grid-cols-7 gap-1 sm:gap-2">
    {cells.map(cell=>{
     const n=byDate.get(cell.date),selectedDay=selected===cell.date,currentDay=cell.date===today;
     const inWeek=highlightWeek&&cell.date>=activeWeek.start&&cell.date<=activeWeek.end;
     return <button type="button" key={cell.date} onClick={()=>{onChoose(selectedDay?"":cell.date);setHighlightWeek(false);}} aria-pressed={selectedDay} aria-label={`${cell.date}, ${n?.total||0} follow-ups`} className={`relative flex min-h-[64px] flex-col items-center gap-1 rounded-xl border-2 px-1 py-2 text-xs font-bold transition sm:min-h-[86px] ${selectedDay?"border-violet-700 bg-violet-700 !text-white shadow-md":currentDay?"border-emerald-600 bg-emerald-50 text-emerald-950":inWeek?"border-violet-200 bg-violet-50 text-slate-950":cell.current?"border-slate-100 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50":"border-transparent bg-slate-50 text-slate-400"}`}>
       <span className={`text-sm font-black ${selectedDay?"text-white":""}`}>{cell.day}</span>
       {n&&<><span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${selectedDay?"bg-white/20 text-white":"bg-slate-200 text-slate-900"}`}>{n.total}</span><span className="flex max-w-full items-center justify-center gap-0.5">{n.guru>0&&<i className="h-2 w-2 rounded-full bg-emerald-500"/>}{n.parent>0&&<i className="h-2 w-2 rounded-full bg-sky-500"/>}{n.partner>0&&<i className="h-2 w-2 rounded-full bg-violet-500"/>}{n.total>n.guru+n.parent+n.partner&&<i className="h-2 w-2 rounded-full bg-orange-500"/>}{n.escalated>0&&<i className="h-2 w-2 rounded-full bg-rose-500"/>}</span></>}
      </button>;
    })}
   </div>
   <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-violet-50 px-4 py-3 text-xs font-semibold text-violet-950">
    <span>Week of {activeWeek.start} through {activeWeek.end} · Sunday–Saturday</span>
    {selected&&<button type="button" onClick={()=>onChoose("")} className="rounded-lg bg-white px-3 py-2 font-extrabold text-violet-800">Clear date: {selected}</button>}
   </div>
  </div>
 </section>;
}
