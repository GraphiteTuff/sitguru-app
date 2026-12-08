import Link from "next/link";
import PersonFace, { InternName } from "@/components/portal/PersonFace";
import { Clock3, Wallet, Users, CalendarDays } from "lucide-react";
import { GrowthCard } from "@/components/admin/growth/GrowthPageFrame";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { formatPeriodLabel } from "@/lib/staff-time/periods";
import { staffCategoryLabel } from "@/lib/staff-time/categories";
import type { PaidTeamTracking } from "@/lib/staff-time/team-tracking";
import type { StaffPaymentQueueItem } from "@/lib/staff-time/queries";

const desk = "/admin/hr/people/payments";
const readyStatuses = new Set(["approved","ready_for_payment","processing"]);
export default function TeamHoursTracking({team,items,person,avatars = {}}: {team:PaidTeamTracking;items:StaffPaymentQueueItem[];person:string;avatars?:Record<string,string>}) {
  const names = new Map(team.map(p=>[p.engagement.userId,p.engagement.displayName]));
  for(const item of items) names.set(item.engagement.userId,item.engagement.displayName);
  const visible = team.filter(p=>!person||p.engagement.userId===person);
  const active = visible.filter(p=>p.drafts.length||p.latePeriods.length||items.some(item=>item.engagement.userId===p.engagement.userId));
  const drafts=visible.flatMap(p=>p.drafts);
  const sum=(status:string[])=>items.filter(item=>status.includes(item.period.status)).reduce((n,item)=>n+item.period.amountCents,0);
  const draftHours=drafts.reduce((n,p)=>n+p.hours,0);
  const draftCents=drafts.reduce((n,p)=>n+p.amountCents,0);
  const cards=[
    {label:"Draft hours",value:formatHours(draftHours)+" hrs",detail:formatUsdFromCents(draftCents)+" estimated, not approved",icon:Clock3,tone:"bg-blue-50 text-blue-900 border-blue-100",href:"#draft-hours"},
    {label:"Awaiting approval",value:formatUsdFromCents(sum(["submitted","manager_approved"])),detail:items.filter(p=>["submitted","manager_approved"].includes(p.period.status)).length+" submitted periods",icon:CalendarDays,tone:"bg-amber-50 text-amber-950 border-amber-200",href:"#approvals"},
    {label:"Ready to pay",value:formatUsdFromCents(sum([...readyStatuses])),detail:"Approved amounts; bank transfer separate",icon:Wallet,tone:"bg-violet-50 text-violet-900 border-violet-100",href:"#payment-queue"},
    {label:"Confirmed paid",value:formatUsdFromCents(items.filter(item=>item.period.status==="paid"&&item.payment?.status==="paid").reduce((n,item)=>n+(item.payment?.amountCents||0),0)),detail:"Recorded bank settlements · all loaded history",icon:Users,tone:"bg-emerald-50 text-emerald-900 border-emerald-100",href:"#paid-history"},
  ];
  return <>
    <GrowthCard>
      <div className="flex flex-wrap items-center justify-between gap-3"><div>
        <h2 className="text-xl font-black text-[#0F2744]">One team. One payment desk.</h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">Managers and paid or unpaid interns appear together. Review draft work, approve submitted periods and track confirmed payments without switching workspaces.</p>
      </div><form action={desk} method="get" className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="paid-person-filter">Team member</label><select id="paid-person-filter" name="person" defaultValue={person} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold">
          <option value="">All team members</option>{[...names].sort((a,b)=>a[1].localeCompare(b[1])).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select><button className="min-h-11 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">View</button>
        {person?<Link href={desk} className="text-sm font-bold text-blue-700">Clear</Link>:null}
      </form></div>
    </GrowthCard>
    <section aria-label="Team compensation totals" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({icon:Icon,...card})=><Link key={card.label} href={card.href} className={"rounded-2xl border p-4 "+card.tone}>
        <Icon size={19}/><p className="mt-2 text-2xl font-black tabular-nums">{card.value}</p><p className="text-sm font-black">{card.label}</p><p className="text-xs font-semibold">{card.detail}</p>
      </Link>)}
    </section>
    <GrowthCard id="draft-hours">
      <h2 className="text-lg font-black text-[#0F2744]">Team Hours &amp; Draft Timesheets</h2>
      <p className="mt-1 text-sm font-semibold text-slate-600">Recorded but unsubmitted work is visible here, including past pay periods. Draft estimates are not approved payables. The worker must confirm and submit hours before approval.</p>
      <div className="mt-4 grid gap-3">
        {active.map(member=>{
          const e=member.engagement;
          const ledger=items.filter(item=>item.engagement.userId===e.userId);
          const submitted=ledger.filter(item=>["submitted","manager_approved"].includes(item.period.status));
          const ready=ledger.filter(item=>readyStatuses.has(item.period.status));
          const paid=ledger.filter(item=>item.period.status==="paid"&&item.payment?.status==="paid");
          return <article key={e.id} className="rounded-2xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3"><PersonFace name={e.displayName} src={avatars[e.userId]} size="lg" /><div className="min-w-0"><p className="text-lg font-black text-[#0F2744]">{e.displayName}</p><p className="text-xs font-semibold text-slate-600">{e.title} · {member.isIntern?(e.classification==="unpaid_intern"?"Unpaid internship":"Paid internship"):"Staff engagement"} · {member.rateCents==null?"Rate not set":formatUsdFromCents(member.rateCents)+"/hr"} · {e.cadence}</p></div></div>
              <span className={"rounded-full px-3 py-1 text-xs font-bold "+(e.classification==="contractor"?"bg-emerald-50 text-emerald-900":"bg-amber-50 text-amber-900")}>{e.classification==="contractor"?"Contractor":e.classification==="pending_review"?"Classification review required":e.classification.replaceAll("_"," ")}</span>
            </div>
            {!["contractor","unpaid_intern"].includes(e.classification)?<p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">Worker classification must be confirmed before contractor payment submission. <Link className="underline" href={"/admin/hr/onboarding?person="+encodeURIComponent(e.userId)}>Review HR setup</Link></p>:null}
            <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-slate-500">Draft hours</dt><dd className="font-black">{formatHours(member.drafts.reduce((n,p)=>n+p.hours,0))}</dd></div>
              <div><dt className="text-xs text-slate-500">Submitted</dt><dd className="font-black">{formatUsdFromCents(submitted.reduce((n,p)=>n+p.period.amountCents,0))}</dd></div>
              <div><dt className="text-xs text-slate-500">Ready to pay</dt><dd className="font-black">{formatUsdFromCents(ready.reduce((n,p)=>n+p.period.amountCents,0))}</dd></div>
              <div><dt className="text-xs text-slate-500">Paid history</dt><dd className="font-black">{formatUsdFromCents(paid.reduce((n,p)=>n+(p.payment?.amountCents||0),0))}</dd></div>
            </dl>
            <div className="mt-3 space-y-2">{member.drafts.map(p=><details key={p.start} className="rounded-xl border border-slate-200 p-3">
              <summary className="cursor-pointer text-sm font-black text-slate-800">{formatPeriodLabel({start:p.start,end:p.end})} · {formatHours(p.hours)} hrs · {formatUsdFromCents(p.amountCents)} estimated · Draft</summary>
              {p.running?<p className="mt-2 text-xs font-bold text-amber-900">Unfinished timer — worker must correct actual hours.</p>:null}
              {p.missingRate||p.outsideDates?<p className="mt-2 text-xs font-bold text-amber-900">Rate or employment dates require review.</p>:null}
              <ul className="mt-2 divide-y divide-slate-100">{p.entries.map(entry=><li key={entry.id} className="py-2 text-xs text-slate-700"><strong>{entry.workedOn} · {formatHours(entry.hours)} hrs · {staffCategoryLabel(entry.categorySlug)}</strong><p>{entry.description} · {entry.status.replaceAll("_"," ")}</p></li>)}</ul>
              <p className="mt-2 text-xs font-medium text-slate-500">Awaiting the worker&apos;s submission. No approval or payment has been recorded.</p>
            </details>)}</div>
            {member.latePeriods.map(p=><p key={p.start} className="mt-2 rounded-xl bg-amber-50 p-2 text-xs font-semibold text-amber-950">Hours changed after submission: {formatPeriodLabel({start:p.start,end:p.end})}. Reconcile before additional payment.</p>)}
            <div className="mt-3 flex flex-wrap gap-3 text-sm font-bold text-blue-700"><Link href={"/admin/growth/preview/"+encodeURIComponent(e.userId)}>View full workspace →</Link>{!person?<Link href={desk+"?person="+encodeURIComponent(e.userId)}>Filter to this member →</Link>:null}{submitted.length?<Link href={"#period-"+submitted[0].period.id}>Review submission ↓</Link>:null}{ready.length?<Link href={"#period-"+ready[0].period.id}>Record payment ↓</Link>:null}</div>
          </article>;
        })}
        {!active.length?<p className="text-sm font-semibold text-slate-500">No recorded draft or ledger activity for this selection.</p>:null}
      </div>
      {visible.filter(p=>!active.includes(p)).length?<details className="mt-3 rounded-xl bg-slate-50 p-3"><summary className="cursor-pointer text-sm font-bold text-slate-600">Other registered engagements with no recorded payment activity ({visible.filter(p=>!active.includes(p)).length})</summary><ul className="mt-2 space-y-1 text-sm text-slate-600">{visible.filter(p=>!active.includes(p)).map(p=><li key={p.engagement.id} className="flex flex-wrap items-center gap-2"><InternName name={p.engagement.displayName} src={avatars[p.engagement.userId]} /> <span>· {p.engagement.title}</span></li>)}</ul></details>:null}
    </GrowthCard>
  </>;
}
