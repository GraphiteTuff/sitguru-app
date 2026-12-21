import type { InternshipIntern } from "@/lib/internship/types";
import { employerDecision, universityCountsAsVerified, universityDecision } from "@/lib/internship/approval-workflow";
import { isLegacyInternshipSeat } from "@/lib/internship/team-roster";
import PersonFace from "@/components/portal/PersonFace";
import { CalendarDays, GraduationCap, Hourglass, Users } from "lucide-react";

export default function CohortReadiness({interns,files=[],admin=false}:{interns:InternshipIntern[];files?:string[];admin?:boolean}) {
  const people=interns.filter(i=>!isLegacyInternshipSeat(i) && employerDecision(i.approvalStatus)==="approved" && !["withdrawn","declined","archived","rejected"].includes(i.status));
  if(!people.length) return null;
  const verified=people.filter(i=>universityCountsAsVerified(i.universityVerificationStatus)).length;
  const pending=people.filter(i=>!["verified","rejected"].includes(universityDecision(i.universityVerificationStatus))).length;
  const total=people.length;
  const pct=Math.round(100*verified/total);
  return <section aria-label="Internship readiness" className="mx-auto w-full min-w-0 max-w-7xl rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-black tracking-tight text-slate-950">Internship readiness</h2>
      <span className="text-sm font-bold text-emerald-800">{pct}% school approved</span>
    </div>
    <div className="my-4 flex h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden>
      <div className="bg-emerald-600" style={{width:100*verified/total+"%"}}/>
      <div className="bg-amber-400" style={{width:100*pending/total+"%"}}/>
    </div>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {([
        [Users,"SitGuru accepted",total,"bg-blue-50 text-blue-950"],
        [GraduationCap,"School approved",verified,"bg-emerald-50 text-emerald-950"],
        [Hourglass,"School pending",pending,"bg-amber-50 text-amber-950"],
        [CalendarDays,"Start date on file",people.filter(i=>i.academicStartDate).length,"bg-violet-50 text-violet-950"]
      ] as const).map(([Icon,label,count,color])=><div key={label} className={"rounded-2xl p-3 "+color}>
        <div className="flex items-center justify-between"><strong className="text-2xl tabular-nums">{count}</strong><Icon size={20} aria-hidden/></div>
        <div className="text-sm font-semibold">{label}</div></div>)}
    </div>
    <div className="mt-3 grid gap-2 md:grid-cols-2">
      {people.map(i=>{
        const decision=universityDecision(i.universityVerificationStatus);
        const photo=files.includes(i.id+".png");
        const resume=files.includes(i.id+".pdf");
        const path="/api/internship/records/"+i.id;
        const start=i.academicStartDate ? new Date(i.academicStartDate+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}) : "Date pending";
        return <article key={i.id} className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 p-3 text-sm text-slate-800">
          <PersonFace name={i.fullName} size="lg" src={i.avatarUrl || (photo?path+"/headshot":"")}/>
          <div className="min-w-0 break-words">
            {admin?<a className="font-black text-blue-800 underline underline-offset-4" href={"/admin/internship/interns/"+i.id+"#profile"}>{i.fullName}</a>:<strong>{i.fullName}</strong>}
            <div className="mt-1 font-bold">{decision==="verified"?"School approved":decision==="rejected"?"School declined":"School pending"} · {start}</div>
            <div>{i.academicProgram || "Program pending"} · {i.plannedWeeklyHours ? i.plannedWeeklyHours+" hrs/week planned":"Schedule pending"}</div>
            <div className="text-slate-600">{i.portalEnabled?"Portal enabled":"Portal off"}</div>
            {resume?<a className="inline-block py-2 font-bold text-blue-800 underline" target="_blank" rel="noopener noreferrer" href={path+"/resume"}>View résumé</a>:null}
          </div>
        </article>
      })}
    </div>
  </section>;
}
