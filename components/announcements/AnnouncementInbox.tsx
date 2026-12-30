import Link from "next/link";
import { acknowledgeAnnouncement } from "@/lib/announcements/actions";
import type { InboxItem } from "@/lib/announcements/server";
const date=(v:string)=>new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"short",timeZone:"America/New_York"}).format(new Date(v))+" ET";
export default function AnnouncementInbox({items,error,kind,preview=false}:{items:InboxItem[];error:boolean;kind:"intern"|"member";preview?:boolean}){
 const unread=items.filter(i=>!i.read_at).length,actions=items.filter(i=>i.announcement.requires_ack&&!i.acknowledged_at).length,acknowledged=items.filter(i=>i.acknowledged_at).length;
 return <section className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
  <header className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-6 !text-white"><h1 className="text-3xl font-black !text-white">Announcement Center</h1><p className="mt-2 text-emerald-50">Updates, deadlines and recognition from the SitGuru team.</p>{preview&&<p className="mt-2 text-sm text-amber-100">Staff preview · read-only</p>}</header>
  <div className="grid grid-cols-3 gap-2 sm:gap-4">{[["Unread",unread,"bg-blue-50 text-blue-800"],["Action required",actions,"bg-amber-50 text-amber-900"],["Acknowledged",acknowledged,"bg-emerald-50 text-emerald-800"]].map(([label,count,style])=><div key={label} className={`rounded-2xl p-3 sm:p-5 ${style}`}><p className="text-xs font-semibold sm:text-sm">{label}</p><p className="mt-1 text-3xl font-black">{count}</p></div>)}</div>
  {error&&<p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-900">Some announcements are temporarily unavailable. Please try again later.</p>}
  {!items.length&&!error&&<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">You&apos;re all caught up. New announcements will appear here.</div>}
  {items.map(({announcement:a,read_at,acknowledged_at,legacy})=><article key={a.id} className={`space-y-3 rounded-2xl border bg-white p-5 shadow-sm ${a.pinned?"border-emerald-400":"border-slate-200"}`}>
   <div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">{a.category}</span>{a.pinned&&<span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">Pinned</span>}{a.requires_ack&&!acknowledged_at&&<span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">Action required</span>}{!read_at&&<span className="rounded-full bg-sky-100 px-3 py-1 text-sky-900">New</span>}</div>
   <h2 className="break-words text-xl font-black text-slate-950">{a.title}</h2><p className="text-sm font-medium text-slate-600">{a.sender_name} · {a.publisher_role==="manager"?"Internship Instructor":"SitGuru Leadership"} · {date(a.publish_at)}</p><p className="whitespace-pre-wrap break-words leading-relaxed text-slate-800">{a.body}</p>
   {a.due_at&&<p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Due {date(a.due_at)}</p>}{a.resource_href&&<Link className="inline-block font-bold text-emerald-800 underline" href={a.resource_href}>Open related resource</Link>}
   {!legacy&&!preview&&(!read_at||a.requires_ack&&!acknowledged_at)&&<form action={acknowledgeAnnouncement} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={a.id}/><input type="hidden" name="kind" value={kind}/>{!read_at&&<button className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-900">Mark as read</button>}{a.requires_ack&&!acknowledged_at&&<button name="acknowledge" value="yes" className="rounded-xl bg-emerald-800 px-4 py-2 font-bold !text-white">Acknowledge announcement</button>}</form>}
   {acknowledged_at&&<p className="text-sm font-bold text-emerald-800">✓ Acknowledged {date(acknowledged_at)}</p>}
  </article>)}
 </section>;
}
