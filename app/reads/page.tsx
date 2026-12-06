import Link from "next/link";
import {BookOpen,Headphones,Heart,Search,ArrowRight,Users} from "lucide-react";
import ReadsPageHero from "@/components/reads/ReadsPageHero";
import FormatNavCards from "@/components/reads/FormatNavCards";
import ReadsPodcastSpotlight from "@/components/reads/ReadsPodcastSpotlight";
import ReadsArtwork from "@/components/reads/ReadsArtwork";
import ContentCard from "@/components/reads/ContentCard";
import ServiceCtas from "@/components/reads/ServiceCtas";
import TeamPickCard from "@/components/reads/TeamPickCard";
import TrackPageView from "@/components/reads/TrackPageView";
import {fetchLandingBundle,fetchPublishedContent} from "@/lib/reads/queries";
import {buildTeamPickRoster} from "@/lib/reads/team-roster";
import {orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {READS_DEMO_BANNER} from "@/lib/reads/demo-data";
export const dynamic="force-dynamic";
export default async function ReadsLandingPage(){
 const [data,books,podcasts]=await Promise.all([fetchLandingBundle(),fetchPublishedContent({format:"book",limit:8}),fetchPublishedContent({format:"podcast",limit:100})]);
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(podcasts));
 const book=data.bookOfTheMonth||books[0]||null;
 const roster=buildTeamPickRoster(data.team,data.teamPicks).slice(0,5);
 return <>
  <TrackPageView eventName="page_view" metadata={{surface:"landing"}}/>
  {data.isDemo&&<p className="bg-amber-50 p-2 text-center text-xs text-amber-900">{READS_DEMO_BANNER}</p>}
  <ReadsPageHero kind="overview" title="Reads & Listens" eyebrow="The SitGuru community" description="Discover. Learn. Listen. Connect. Trusted resources and inspiring conversations from our pack."/>
  <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 px-4 py-4 sm:px-6 lg:px-8">
   <form action="/reads/search" className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pl-3 shadow-sm">
    <Search className="h-5 w-5 shrink-0 text-[#166534]"/>
    <label htmlFor="reads-hub-search" className="sr-only">Search Reads &amp; Listens</label>
    <input id="reads-hub-search" name="q" className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="Search books, podcasts, videos and more…"/>
    <button type="submit" className="rounded-full bg-[#166534] px-5 py-2 text-sm font-bold !text-white">Search</button>
   </form>
   <section aria-label="SitGuru Creator Network" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-emerald-50 via-white to-violet-100 p-4 shadow-sm sm:p-5">
    <div className="flex min-w-0 flex-1 items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-700 !text-white"><Users className="h-5 w-5" aria-hidden="true"/></span><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wide !text-violet-800">SitGuru Creator Network</p><h2 className="mt-1 text-lg font-extrabold !text-[#0F2744]">Meet our creators</h2><p className="mt-1 text-sm leading-5 !text-slate-700">Discover inspiring people, podcasts, books, products and community experiences.</p></div></div>
    <Link href="/reads/creators" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#166534] px-4 py-2.5 text-sm font-bold !text-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">Explore creators <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
   </section>
   <FormatNavCards/>
   <section>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Headphones className="h-5 w-5 text-[#7C3AED]"/>On the Mic — Featured Creator</h2><Link href="/reads/podcasts" className="text-xs font-bold !text-[#166534]">View all podcasts →</Link></div>
    <ReadsPodcastSpotlight episode={episodes.find(x=>x.coachT)||null}/>
    {episodes.length>0&&!episodes.some(x=>x.coachT)&&<div className="mt-2"><ReadsPodcastSpotlight episode={episodes[0]}/></div>}
   </section>
   <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
    <section className="min-w-0"><h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><BookOpen className="h-5 w-5 text-[#166534]"/>Featured Reading</h2>
     {book?<article className="flex min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4"><ReadsArtwork item={book} className="h-32 w-20 sm:h-36 sm:w-24"/><div className="min-w-0 flex-1"><h3 className="font-extrabold !text-[#0F2744]">{book.title}</h3><p className="mt-1 text-xs font-semibold text-slate-600">{book.book?.author_name}</p><p className="mt-2 line-clamp-3 text-sm leading-5 text-slate-600">{book.editorial_summary||book.description}</p><Link href={"/reads/books/"+encodeURIComponent(book.slug)} className="mt-3 inline-flex text-xs font-bold !text-[#166534]">View recommendation →</Link></div></article>:<p className="rounded-xl border bg-white p-4 text-sm text-slate-600">New books appear after editorial review.</p>}
    </section>
    <section className="min-w-0"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex min-w-0 items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Heart className="h-5 w-5 text-[#166534]"/>Our Team Picks</h2><Link href="/reads/team-picks" className="text-xs font-bold !text-[#166534]">View all →</Link></div><div data-reads-team-grid className="grid min-w-0 w-full grid-cols-5 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:gap-3 sm:p-4">{roster.map(x=><div key={x.member.id} data-reads-team-card className="min-w-0"><TeamPickCard member={x.member} pick={x.pick} compact facing/></div>)}</div></section>
   </div>
   {([["More Reading",books.filter(x=>x.id!==book?.id),"/reads/books"],["Magazines",data.magazines,"/reads/magazines"],["Watch & Learn",data.videos,"/reads/videos"]] as const).filter(([,rows])=>rows.length>0).map(([heading,rows,href])=><section key={href}><div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-extrabold !text-[#0F2744]">{heading}</h2><Link href={href} className="text-xs font-bold !text-[#166534]">View all →</Link></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{rows.slice(0,4).map(item=><ContentCard key={item.id} item={item} compact variant={item.content_type==="video"?"episode":"cover"}/>)}</div></section>)}
   <section><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">Explore by Topic</h2><div className="flex flex-wrap gap-2">{data.topics.map(topic=><Link key={topic.id} href={"/reads/topics/"+encodeURIComponent(topic.slug)} className="rounded-full border border-[#CFE6D5] bg-white px-3 py-2 text-xs font-bold !text-[#166534]">{topic.name}</Link>)}</div></section>
   <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#166534] p-4 text-white"><div><h2 className="text-lg font-extrabold !text-white">Share your passion with our pack.</h2><p className="mt-1 text-sm !text-[#E6F3EA]">Authors, publishers, podcasters and pet experts — grow with our community.</p></div><Link href="/reads/partner" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold !text-[#166534]">Become a Featured Partner <ArrowRight className="h-4 w-4"/></Link></section>
   <ServiceCtas source="reads_landing"/>
  </div>
 </>;
}
