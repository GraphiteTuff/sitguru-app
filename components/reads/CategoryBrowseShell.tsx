import Link from "next/link";
import {publicExternalUrl} from "@/lib/reads/public-presentation";
import type { ReactNode } from "react";
import ContentCard from "@/components/reads/ContentCard";
import ReadsPageHero from "@/components/reads/ReadsPageHero";
import ReadsBrowseControls from "@/components/reads/ReadsBrowseControls";
import ReadsArtwork from "@/components/reads/ReadsArtwork";
import ReadsNewsletterCta from "@/components/reads/ReadsNewsletterCta";
import TeamPickCard from "@/components/reads/TeamPickCard";
import TrackPageView from "@/components/reads/TrackPageView";
import DisclosureBadge from "@/components/reads/DisclosureBadge";
import type {ReadsCategoryConfig} from "@/lib/reads/category-config";
import type {ReadsContentDetail,ReadsTeamPick,ReadsTopic} from "@/lib/reads/types";
function hrefForContent(item:ReadsContentDetail){const map:Record<string,string>={book:"books",magazine:"magazines",publication:"magazines",podcast:"podcasts",video:"videos",author:"authors",expert:"authors"};return "/reads/"+(map[item.content_type]||"books")+"/"+encodeURIComponent(item.slug);}
function publisherUrl(item:ReadsContentDetail){return ["book","magazine","publication"].includes(item.content_type)?publicExternalUrl(item.book?.purchase_url||item.publication?.website_url||item.external_url):null;}
const descriptions:Record<string,string>={books:"Trusted reads for Pet Parents, Pet Gurus and animal lovers.",magazines:"Curated publications for pet care, wellness and the animal community.",videos:"Watch, learn and grow with expert tips and real stories.",authors:"Meet the writers, creators and pet professionals who share their knowledge with SitGuru."};
export default function CategoryBrowseShell({config,items,featured,topics=[],teamPicks=[],spotlight=null,searchParams,cardVariant="default",extras}:{
 config:ReadsCategoryConfig;items:ReadsContentDetail[];featured:ReadsContentDetail[];topics?:ReadsTopic[];teamPicks?:ReadsTeamPick[];spotlight?:ReadsContentDetail|null;searchParams?:Record<string,string|undefined>;cardVariant?:"default"|"cover"|"episode";heroImage?:string;heroImageClassName?:string;extras?:ReactNode;
}){
 const key=config.key;
 const featuredRest=featured.filter(item=>item.id!==spotlight?.id&&item.featured);
 const featuredIds=new Set(featuredRest.slice(0,5).map(item=>item.id));
 const rest=items.filter(item=>item.id!==spotlight?.id&&!featuredIds.has(item.id));
 return <>
  <TrackPageView eventName="page_view" contentType={config.format} metadata={{surface:"category_browse",category:key}}/>
  <ReadsPageHero kind={key} title={key==="authors"?"Authors, Experts & Creators":config.label} description={descriptions[key]||config.description}/>
  <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 px-4 py-4 sm:px-6 lg:px-8">
   <ReadsBrowseControls config={config} searchParams={searchParams}/>
   {extras}
   {spotlight&&<section>
    <h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">{key==="books"?"Featured Book":key==="magazines"?"Featured Magazine":key==="videos"?"Featured Video":"Featured Contributor"}</h2>
    <article className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
     <ReadsArtwork item={spotlight} className={key==="videos"?"aspect-video w-full sm:w-64":key==="authors"?"h-28 w-28 rounded-full":"h-40 w-28"}/>
     <div className="min-w-0 flex-1"><DisclosureBadge label={spotlight.disclosure_label}/><h3 className="mt-1 text-xl font-extrabold !text-[#0F2744]">{spotlight.title}</h3>
      <p className="mt-1 text-xs font-semibold text-slate-600">{spotlight.book?.author_name||spotlight.publication?.publication_name||spotlight.person?.credentials||spotlight.video?.guest_name}</p>
      <p className="mt-2 max-w-3xl line-clamp-3 text-sm leading-6 text-slate-600">{spotlight.editorial_summary||spotlight.description||spotlight.why_recommended}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Link href={hrefForContent(spotlight)} className="rounded-full bg-[#166534] px-4 py-2 text-xs font-bold !text-white">{key==="videos"?"Watch video":key==="authors"?"View profile":"View details"} →</Link>{publisherUrl(spotlight)&&<a href={publisherUrl(spotlight)!} target="_blank" rel="noreferrer" className="rounded-full border border-[#CFE6D5] px-4 py-2 text-xs font-bold !text-[#166534]">Visit publisher</a>}</div>
     </div>
    </article>
   </section>}
   {featuredRest.length>0&&<section><h2 className="mb-3 text-lg font-extrabold !text-[#0F2744]">{config.featuredHeading}</h2><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{featuredRest.slice(0,5).map(item=><ContentCard key={item.id} item={item} variant={cardVariant} compact/>)}</div></section>}
   <section><div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-lg font-extrabold !text-[#0F2744]">{key==="authors"?"Meet Our Contributors":key==="magazines"?"Browse Magazines":key==="videos"?"Popular Videos":"Browse Books"}</h2><span className="text-xs font-semibold text-slate-500">{items.length} result{items.length===1?"":"s"}</span></div>
    {rest.length?<div className={"grid grid-cols-2 gap-3 "+(key==="videos"?"lg:grid-cols-3 xl:grid-cols-4":"sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5")}>{rest.map(item=><ContentCard key={item.id} item={item} variant={cardVariant} compact/>)}</div>:<p className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-600">{spotlight?"More resources will appear here as they are published.":config.emptyHint}</p>}
   </section>
   {topics.length>0&&<section><h2 className="mb-3 text-lg font-extrabold !text-[#0F2744]">Explore by Topic</h2><div className="flex flex-wrap gap-2">{topics.slice(0,8).map(topic=><Link key={topic.id} href={"/reads/topics/"+encodeURIComponent(topic.slug)} className="rounded-full border border-[#CFE6D5] bg-white px-3 py-2 text-xs font-bold !text-[#166534]">{topic.name}</Link>)}</div></section>}
   <section><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">Our Picks</h2><div className="mb-3 flex flex-wrap gap-2">{[["Team Picks","/reads/team-picks"],["Guru Picks","/reads/guru-picks"],["Pet Parent Picks","/reads/pet-parent-picks"]].map(([label,href])=><Link key={href} href={href} className="rounded-full border border-[#CFE6D5] bg-white px-4 py-2 text-xs font-bold !text-[#166534]">{label}</Link>)}</div>{teamPicks.length>0&&<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{teamPicks.slice(0,3).map(pick=><TeamPickCard key={pick.id} pick={pick} facing/>)}</div>}</section>
   <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#E6F3EA] p-4"><div><h2 className="font-extrabold !text-[#102417]">Share your expertise with our community</h2><p className="mt-1 text-sm text-[#0F2744]">Become a featured SitGuru partner.</p></div><Link href="/reads/partner" className="rounded-full bg-[#166534] px-4 py-2.5 text-xs font-bold !text-white">Partner With Us →</Link></section>
   <ReadsNewsletterCta/>
  </div>
 </>;
}
