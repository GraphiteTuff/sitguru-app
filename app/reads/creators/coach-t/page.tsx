import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Headphones, BookOpen, Video, Globe, Users } from "lucide-react";
import { COACH_T } from "@/lib/reads/featured-creator";
import { fetchPublishedContent } from "@/lib/reads/queries";
import { orderHomepageEpisodes, toHomepageEpisodes } from "@/lib/reads/homepage-podcast";
import ReadsListenButton from "@/components/reads/ReadsListenButton";
import TrackPageView from "@/components/reads/TrackPageView";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Coach T Official | SitGuru Creator Network",description:COACH_T.mission,alternates:{canonical:"https://www.sitguru.com"+COACH_T.href}};
export default async function CoachTCreator(){
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(await fetchPublishedContent({format:"podcast",limit:100}))).filter(x=>x.coachT);
 return <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
  <TrackPageView eventName="page_view" metadata={{surface:"creator_profile",creator:COACH_T.slug}}/>
  <Link href="/reads/podcasts" className="inline-flex items-center gap-2 text-sm font-bold !text-[#166534]"><ArrowLeft className="h-4 w-4"/> Back to On the Mic</Link>
  <header className="flex flex-col gap-4 rounded-2xl bg-[#102417] p-5 sm:flex-row sm:items-center sm:p-7">
   <Image src={COACH_T.avatar} alt="Coach T profile photo" width={192} height={192} className="h-28 w-28 shrink-0 rounded-full border-4 border-white/80 object-cover"/>
   <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide !text-[#CFE6D5]">Founding Creator Partner</p><h1 className="mt-1 text-3xl font-extrabold !text-white sm:text-4xl">{COACH_T.displayName}</h1><p className="mt-1 text-sm font-bold !text-white">{COACH_T.name} · {COACH_T.organization}</p><p className="mt-2 text-sm !text-[#CFE6D5]">{COACH_T.credentials}</p></div>
   <span className="self-start rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold !text-white sm:self-center">Membership coming soon</span>
  </header>
  <section className="rounded-xl border border-[#CFE6D5] bg-white p-5"><h2 className="font-extrabold !text-[#0F2744]">Her mission</h2><p className="mt-2 text-sm leading-6 text-slate-700">{COACH_T.mission}</p></section>
  <section className="rounded-xl border border-violet-200 bg-[#FAF8FF] p-5"><h2 className="flex items-center gap-2 font-extrabold !text-[#0F2744]"><Headphones className="h-5 w-5 text-[#7C3AED]"/> On the Mic</h2>{episodes.length? <div className="mt-3 grid gap-2 sm:grid-cols-2">{episodes.map(ep=><article key={ep.id} className="flex items-center gap-3 rounded-xl border border-violet-100 bg-white p-3"><div className="min-w-0 flex-1"><Link href={ep.href} className="line-clamp-2 text-sm font-bold !text-[#0F2744]">{ep.title}</Link><p className="text-xs text-slate-600">{ep.show}</p></div><ReadsListenButton episode={ep} compact/></article>)}</div>:<p className="mt-2 text-sm text-slate-600">Coach T's first approved episodes are coming soon.</p>}</section>
  <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="flex items-center gap-2 font-extrabold !text-[#0F2744]"><BookOpen className="h-5 w-5 text-[#166534]"/> Books</h2><p className="mt-2 text-sm text-slate-600">Book titles and details will appear once confirmed.</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="flex items-center gap-2 font-extrabold !text-[#0F2744]"><Video className="h-5 w-5 text-[#2563EB]"/> Videos</h2><p className="mt-2 text-sm text-slate-600">Approved videos will appear here.</p></div></section>
  <section className="rounded-xl border border-[#CFE6D5] bg-white p-5">
   <h2 className="flex items-center gap-2 font-extrabold !text-[#0F2744]"><Users className="h-5 w-5 text-[#166534]"/> Connect with WAVE</h2>
   <p className="mt-2 text-sm leading-6 text-slate-700">{COACH_T.organization} · Empowerment, encouragement and community.</p>
   <div className="mt-4 grid gap-2 sm:grid-cols-2">
    <a href={COACH_T.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl border border-[#CFE6D5] p-3 text-sm font-bold !text-[#166534]"><Globe className="h-4 w-4 shrink-0"/> Visit WAVE&apos;s website <ArrowRight className="ml-auto h-4 w-4 shrink-0"/></a>
    {COACH_T.socials.map(social=><a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 rounded-xl border border-[#CFE6D5] p-3"><span className="min-w-0 flex-1"><span className="block text-sm font-bold !text-[#166534]">{social.label}</span><span className="block break-words text-xs text-slate-600">{social.handle}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-[#166534]"/></a>)}
   </div>
  </section>
  <section className="rounded-xl bg-[#E6F3EA] p-4"><p className="text-sm font-bold !text-[#0F2744]">Share your passion with the SitGuru community.</p><Link href="/reads/partner?type=podcast" className="mt-2 inline-flex rounded-full bg-[#166534] px-4 py-2 text-xs font-bold !text-white">Become a creator partner</Link></section>
 </div>;
}
