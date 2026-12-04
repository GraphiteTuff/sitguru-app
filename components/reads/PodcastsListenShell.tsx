import Link from "next/link";
import {Headphones,ArrowRight} from "lucide-react";
import ReadsPageHero from "@/components/reads/ReadsPageHero";
import ReadsBrowseControls from "@/components/reads/ReadsBrowseControls";
import ReadsPodcastSpotlight from "@/components/reads/ReadsPodcastSpotlight";
import ReadsListenButton from "@/components/reads/ReadsListenButton";
import ReadsArtwork from "@/components/reads/ReadsArtwork";
import ReadsNewsletterCta from "@/components/reads/ReadsNewsletterCta";
import TrackPageView from "@/components/reads/TrackPageView";
import DisclosureBadge from "@/components/reads/DisclosureBadge";
import {READS_CATEGORY_CONFIG} from "@/lib/reads/category-config";
import {orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {PODCAST_RECRUITMENT_TOPICS,podcastRecruitmentHref} from "@/lib/reads/podcast-recruitment-topics";
import type {ReadsContentDetail,ReadsTopic} from "@/lib/reads/types";
export default function PodcastsListenShell({items,topics,searchParams,featured,spotlight}:{items:ReadsContentDetail[];topics:ReadsTopic[];searchParams?:Record<string,string|undefined>;featured:ReadsContentDetail[];spotlight:ReadsContentDetail|null}){
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(items));
 const coach=episodes.find(x=>x.coachT);
 const featuredIds=new Set(featured.map(x=>x.id));
 const main=coach||episodes.find(x=>x.id===spotlight?.id)||episodes.find(x=>featuredIds.has(x.id))||episodes[0];
 const filtered=Object.values(searchParams||{}).some(Boolean);
 const config={...READS_CATEGORY_CONFIG.podcasts,filters:[{label:"New Episodes",param:"new",value:"1"},...READS_CATEGORY_CONFIG.podcasts.filters]};
 return <>
  <TrackPageView eventName="page_view" contentType="podcast" metadata={{surface:"podcasts_listen"}}/>
  <ReadsPageHero kind="podcasts" title="On the Mic with SitGuru" eyebrow="Podcasts" description="Real voices. Inspiring stories. Meaningful connections."/>
  <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6 lg:px-8">
   <ReadsBrowseControls config={config} searchParams={searchParams} podcast/>
   {!filtered&&<section><h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Headphones className="h-5 w-5 text-[#7C3AED]"/>Featured Creator</h2><ReadsPodcastSpotlight episode={coach||null}/>{main&&!coach&&<div className="mt-2"><ReadsPodcastSpotlight episode={main}/></div>}</section>}
   <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold !text-[#0F2744]">{filtered?"Podcast results":"Latest Episodes"}</h2><span className="text-xs text-slate-500">{episodes.length} episodes</span></div>
   {episodes.length?<div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">{episodes.map(episode=>{
    const item=items.find(x=>x.id===episode.id);if(!item)return null;
    return <article key={episode.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"><ReadsArtwork item={item} className="h-20 w-20"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5">{episode.newEpisode&&<span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800">NEW</span>}<DisclosureBadge label={item.disclosure_label}/></div><Link href={episode.href} className="line-clamp-2 text-sm font-extrabold !text-[#0F2744]">{episode.title}</Link><p className="mt-1 text-xs font-medium text-slate-600">{episode.show}{episode.duration?" · "+Math.max(1,Math.round(episode.duration/60))+" min":""}</p></div><ReadsListenButton episode={episode} compact/></article>;
   })}</div>:<div className="rounded-xl border border-dashed border-violet-200 bg-white p-5 text-sm text-slate-600">{filtered?"No published episodes match these filters.":"New episodes will appear after our creator partners connect approved public content."}</div>}
   </section>
   {topics.length>0&&<section><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">Listen by Topic</h2><div className="flex flex-wrap gap-2">{topics.slice(0,8).map(t=><Link key={t.id} href={"/reads/podcasts?topic="+encodeURIComponent(t.slug)} className="rounded-full border border-violet-200 bg-white px-3 py-2 text-xs font-bold !text-violet-800">{t.name}</Link>)}</div></section>}
   <section aria-labelledby="creator-topic-heading" className="rounded-xl border border-violet-200 bg-[#FAF8FF] p-4"><h2 id="creator-topic-heading" className="text-lg font-extrabold !text-[#0F2744]">Find a home for your podcast</h2><p className="mt-1 text-sm text-slate-600">We welcome creators in these topics. Choose a category to share your show for editorial review.</p><div className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{PODCAST_RECRUITMENT_TOPICS.map(topic=><Link key={topic.slug} href={podcastRecruitmentHref(topic)} aria-label={"Submit a podcast in "+topic.label} className="flex items-center gap-3 rounded-xl border border-violet-200 bg-white p-3 hover:border-violet-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Headphones className="h-5 w-5 shrink-0 text-violet-700" aria-hidden="true"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold !text-[#0F2744]">{topic.label}</span><span className="mt-1 block text-xs leading-4 text-slate-600">{topic.description}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-violet-700" aria-hidden="true"/></Link>)}</div></section>
   <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#E6F3EA] p-4"><div><h2 className="font-extrabold !text-[#102417]">Host a podcast?</h2><p className="mt-1 text-sm text-[#0F2744]">Share your show or public RSS feed for editorial review.</p></div><Link href="/reads/partner?type=podcast" className="inline-flex items-center gap-2 rounded-full bg-[#166534] px-4 py-2.5 text-xs font-bold !text-white">Share Your Podcast <ArrowRight className="h-4 w-4"/></Link></section>
   <ReadsNewsletterCta/>
  </div>
 </>;
}
