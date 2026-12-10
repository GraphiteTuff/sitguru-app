import Link from "next/link";
import {Headphones,ShoppingBag,BookOpen,Video,CalendarDays,HeartHandshake,Globe,ArrowRight} from "lucide-react";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {publicCreatorItems,verifiedUser} from "@/lib/creators/server";
import {CREATOR_SECTIONS,creatorProfileUrl,publicAvatar,publicHttps,type CreatorProfile,type CreatorItem} from "@/lib/creators/model";
import {COACH_T} from "@/lib/reads/featured-creator";
import {fetchPublishedContent} from "@/lib/reads/queries";
import {orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import ReadsListenButton from "@/components/reads/ReadsListenButton";
import TrackPageView from "@/components/reads/TrackPageView";
import CreatorShare from "./CreatorShare";
import CreatorEpisodeList from "./CreatorEpisodeList";
import {toggleCreatorFollow} from "@/app/reads/creators/actions";
const icons={episode:Headphones,product:ShoppingBag,book:BookOpen,video:Video,event:CalendarDays,donation:HeartHandshake};
const outbound=(id:string)=>"/api/creators/out/"+id;
function ItemCard({item}:{item:CreatorItem}){
 const photo=publicHttps(item.image_url);const date=item.event_date?new Date(item.event_date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):null;
 return <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
  {photo&&<img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full object-contain bg-slate-50"/>}
  <div className="space-y-2 p-4"><h3 className="break-words font-extrabold !text-[#0F2744]">{item.title}</h3>{item.description&&<p className="whitespace-pre-wrap break-words text-sm text-slate-700">{item.description}</p>}{item.price_label&&<p className="text-sm font-bold text-emerald-800">{item.price_label}</p>}{date&&<p className="text-xs font-semibold text-slate-600">{date}</p>}
  <a href={outbound(item.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#166534] px-4 py-2 text-xs font-bold !text-white">{item.kind==="product"||item.kind==="book"?"Visit seller":item.kind==="donation"?"Support on official site":item.kind==="event"?"Event details":item.kind==="episode"?"Listen at source":"Watch at source"}<ArrowRight className="h-3.5 w-3.5"/></a>
  {(item.kind==="product"||item.kind==="book"||item.kind==="donation")&&<p className="text-xs text-slate-500">External website · handled by the creator or seller.</p>}</div>
 </article>;
}
export default async function CreatorPublicPage({profile:p}:{profile:CreatorProfile}){
 const [items,user,allPodcasts]=await Promise.all([publicCreatorItems(p.slug).catch(()=>null),verifiedUser().catch(()=>null),fetchPublishedContent({format:"podcast",limit:100})]);
 const follow=user?await db.from("creator_network_follows").select("user_id").eq("creator_slug",p.slug).eq("user_id",user.id).maybeSingle():null;
 const ids=new Set((items||[]).filter(i=>i.kind==="episode").map(i=>i.id));
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(allPodcasts)).filter(x=>ids.has(x.id)||(p.slug==="coach-t"&&x.coachT&&!x.id.startsWith("demo-")));
 const episodeIds=new Set(episodes.filter(e=>e.audioUrl||e.player).map(e=>e.id));
 const photo=publicAvatar(p.avatar_url);const website=publicHttps(p.website);const coach=p.slug==="coach-t";
 return <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
  <TrackPageView eventName="page_view" metadata={{surface:"creator_profile",creator:p.slug}}/>
  <div className="flex flex-wrap justify-between gap-2"><Link href="/reads/creators" className="text-sm font-bold !text-[#166534]">← Creator Network</Link><Link href={"/reads/creators/brand-kit/"+p.slug} className="text-sm font-bold !text-[#166534]">Share &amp; media kit →</Link></div>
  <header className="flex flex-col gap-4 rounded-2xl bg-[#102417] p-5 sm:flex-row sm:items-center sm:p-7">
   {photo?<img src={photo} alt={p.public_name} referrerPolicy="no-referrer" className="h-28 w-28 shrink-0 rounded-full border-4 border-white object-cover"/>:<div className="grid h-28 w-28 place-items-center rounded-full bg-emerald-100 text-4xl font-black text-emerald-900">{p.public_name[0]}</div>}
   <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide !text-emerald-200">{p.founding?"Founding Creator Partner":"Creator Partner"}</p><h1 className="mt-1 break-words text-3xl font-black !text-white sm:text-4xl">{p.public_name}</h1><p className="mt-1 !text-white">{p.organization}</p>{coach&&<p className="text-sm !text-emerald-200">{COACH_T.name} · {COACH_T.credentials}</p>}
    <div className="mt-4 flex flex-wrap items-start gap-2"><form action={toggleCreatorFollow}><input type="hidden" name="slug" value={p.slug}/><input type="hidden" name="action" value={follow?.data?"unfollow":"follow"}/><button className="rounded-full bg-white px-4 py-2 text-sm font-bold !text-emerald-800">{follow?.data?"Following · Unfollow":"Follow creator"}</button></form><CreatorShare url={creatorProfileUrl(p.slug)} title={p.public_name}/>{website&&<a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/60 px-4 py-2 text-sm font-bold !text-white"><Globe className="h-4 w-4"/> Website</a>}</div></div>
  </header>
  <section className="rounded-xl border border-emerald-200 bg-white p-5"><h2 className="font-extrabold !text-[#0F2744]">The mission</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{p.bio||"Learn more from the creator's official website."}</p>{coach&&<div className="mt-3 flex flex-wrap gap-3">{COACH_T.socials.map(s=><a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="text-sm font-bold !text-emerald-800">{s.label} ↗</a>)}</div>}</section>
  {items===null&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Creator listings are temporarily unavailable. Please check back.</p>}
  <div className="grid items-start gap-4 lg:grid-cols-2">{CREATOR_SECTIONS.map(s=>{const Icon=icons[s.kind];const list=(items||[]).filter(i=>i.kind===s.kind&&!(s.kind==="episode"&&episodeIds.has(i.id)));const label=coach&&s.kind==="product"?"Shop WAVE":coach&&s.kind==="donation"?"Support WAVE":s.label;return <section key={s.kind} id={s.kind} className={"min-w-0 rounded-2xl border p-4 "+s.tone}><h2 className="flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Icon className="h-5 w-5"/>{label}</h2><p className="mt-1 text-xs text-slate-700">{s.description}</p>
   {s.kind==="episode"?<><CreatorEpisodeList entries={[
     ...episodes.filter(e=>episodeIds.has(e.id)||!ids.has(e.id)).map(e=><article key={e.id} className="flex items-center gap-2 rounded-xl bg-white p-3"><Link href={e.href} className="min-w-0 flex-1 break-words text-sm font-bold !text-[#0F2744]">{e.title}</Link><ReadsListenButton episode={e} compact/></article>),
     ...list.map(i=><ItemCard item={i} key={i.id}/>)
   ]}/>{!episodes.length&&!list.length&&items!==null&&<p className="mt-3 text-sm text-slate-600">Approved episodes will appear here when available.</p>}</>:list.length>0?<div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{list.map(i=><ItemCard item={i} key={i.id}/>)}</div>:items!==null?<p className="mt-3 text-sm text-slate-600">Approved {s.kind==="donation"?"support links":"listings"} will appear here when available.</p>:null}
  </section>})}</div>
  <section className="rounded-xl border border-emerald-200 bg-white p-4"><h2 className="font-bold !text-[#0F2744]">Discover SitGuru</h2><p className="mt-1 text-sm text-slate-700">Find pet care and connect with our community. Creator membership and paid exclusives are not active.</p><Link href="/find-care" className="mt-3 inline-flex rounded-full bg-[#166534] px-4 py-2 text-sm font-bold !text-white">Explore pet care</Link></section>
 </main>;
}
