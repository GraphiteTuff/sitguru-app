import { sitguruSocialPreview } from "@/lib/seo/social-preview";
import Link from "next/link";
import type {Metadata} from "next";
import {BookOpen,Headphones,Heart,Search,ArrowRight,Users,PawPrint,Newspaper,Video,Sparkles} from "lucide-react";
import StudioEpisodeRail from "@/components/reads/StudioEpisodeRail";
import StudioEpisodeCard from "@/components/reads/StudioEpisodeCard";
import StudioEngagement from "@/components/reads/StudioEngagement";
import StudioCommunityBanner from "@/components/reads/StudioCommunityBanner";
import ReadsArtwork from "@/components/reads/ReadsArtwork";
import ServiceCtas from "@/components/reads/ServiceCtas";
import TeamPickCard from "@/components/reads/TeamPickCard";
import TrackPageView from "@/components/reads/TrackPageView";
import {COACH_T} from "@/lib/reads/featured-creator";
import {READS_HERO_IMAGE,READS_FORMAT_NAV,READS_DISCLOSURE_COPY,READS_SUPPORTING} from "@/lib/reads/constants";
import {verifiedUser,publicCreator} from "@/lib/creators/server";
import {episodeLikeStates,creatorSubscriberState} from "@/lib/reads/studio-engagement";
import {fetchLandingBundle,fetchPublishedContent} from "@/lib/reads/queries";
import {buildTeamPickRoster} from "@/lib/reads/team-roster";
import {orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {READS_DEMO_BANNER} from "@/lib/reads/demo-data";
import {COMMUNITY_SPOTLIGHTS,spotlightHref} from "@/lib/reads/community-spotlights";
import type {ReadsContentDetail} from "@/lib/reads/types";

export const dynamic="force-dynamic";
export const metadata:Metadata={
  title:"SitGuru Reads & Listens | Overview",
  description:READS_SUPPORTING,
  alternates:{canonical:"https://www.sitguru.com/reads"},
  ...sitguruSocialPreview("https://www.sitguru.com/reads",READS_SUPPORTING),
};
const formatIcons={book:BookOpen,magazine:Newspaper,podcast:Headphones,video:Video,author:Users,expert:Users,publication:Newspaper,team:Sparkles,guru:PawPrint,pet_parent:Heart};
const formatTones={book:"#1f6051",magazine:"#884f32",podcast:"#674096",video:"#315b8c",author:"#455d8c",expert:"#455d8c",publication:"#884f32",team:"#8b3c72",guru:"#326e65",pet_parent:"#94485d"};
const outline="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2 text-center text-sm font-bold !text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-violet-300";
const detailRoutes={book:"books",magazine:"magazines",publication:"magazines",podcast:"podcasts",video:"videos",author:"authors",expert:"authors"};
function SectionHeading({title,href,label="View all"}:{title:string;href?:string;label?:string}){
 return <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-l-4 border-[#ff747e] pl-3"><h2 className="min-w-0 text-xl font-extrabold !text-white sm:text-2xl">{title}</h2>{href&&<Link href={href} className="inline-flex items-center gap-1 text-xs font-bold !text-violet-300">{label}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/></Link>}</div>;
}
function FeaturedTile({label,item,href,format}:{label:string;item:ReadsContentDetail|null;href:string;format:keyof typeof formatIcons}){
 const Icon=formatIcons[format];
 return <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-white/10 bg-[#242133] p-4">
  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider !text-violet-200"><Icon className="h-4 w-4 shrink-0"/>{label}</p>
  {item?<Link href={"/reads/"+detailRoutes[item.content_type]+"/"+encodeURIComponent(item.slug)} className="grid min-w-0 grid-cols-[64px_minmax(0,1fr)] items-start gap-3 focus-visible:outline focus-visible:outline-violet-300 sm:grid-cols-[88px_minmax(0,1fr)]">
   <ReadsArtwork item={item} className="h-24 w-16 sm:h-28 sm:w-[88px]"/>
   <div className="min-w-0"><h3 className="line-clamp-3 break-words text-base font-bold leading-snug !text-white">{item.title}</h3><p className="mt-1 line-clamp-1 text-xs !text-violet-200">{item.book?.author_name||item.publication?.publication_name||item.person?.credentials||item.podcast?.show_name||""}</p><p className="mt-1 line-clamp-2 text-xs leading-5 !text-slate-300">{item.editorial_summary||item.description}</p>{item.disclosure_label!=="none"&&<p className="mt-1 text-[10px] font-bold !text-amber-200">{READS_DISCLOSURE_COPY[item.disclosure_label]}</p>}</div>
  </Link>:<p className="text-sm leading-6 !text-slate-300">New recommendations will appear here after editorial review.</p>}
  <Link href={href} className="mt-auto inline-flex min-h-9 items-center gap-1 text-xs font-bold !text-violet-300">Explore {format==="book"?"books":format==="magazine"?"magazines":format==="video"?"videos":"authors & experts"} <ArrowRight className="h-4 w-4 shrink-0"/></Link>
 </article>;
}
export default async function ReadsLandingPage(){
 const [data,books,magazines,videos,authors,experts,podcasts,user,coach]=await Promise.all([
  fetchLandingBundle(),fetchPublishedContent({format:"book",limit:8}),fetchPublishedContent({format:"magazine",limit:8}),fetchPublishedContent({format:"video",limit:8}),fetchPublishedContent({format:"author",limit:4}),fetchPublishedContent({format:"expert",limit:4}),fetchPublishedContent({format:"podcast",limit:12}),verifiedUser().catch(()=>null),publicCreator(COACH_T.slug).catch(()=>null)
 ]);
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(podcasts)).slice(0,4);
 const [likes,subscription]:[Record<string,{count:number|null;active:boolean}>,{count:number|null;active:boolean}]=await Promise.all([episodeLikeStates(episodes.map(e=>e.id),user?.id).catch(()=>({})),coach?creatorSubscriberState(coach.slug,user?.id).catch(()=>({count:null,active:false})):Promise.resolve({count:null,active:false})]);
 const book=books.find(b=>b.feature_type==="book_of_the_month")||data.bookOfTheMonth||books[0]||null;
 const magazine=magazines.find(m=>m.feature_type==="magazine_spotlight")||data.magazineSpotlight||magazines[0]||null;
 const video=videos.find(v=>v.feature_type==="featured_video")||videos[0]||null;
 const people=[...authors,...experts];
 const author=people.find(a=>a.feature_type==="featured_author")||data.featuredAuthor||people[0]||null;
 const roster=buildTeamPickRoster(data.team,data.teamPicks).slice(0,5);
 const formats=[...READS_FORMAT_NAV,{href:"/reads/creators",label:"Creator Network",description:"Meet and subscribe to our creator partners.",format:"creator" as const}];
 const cardById=new Map(podcasts.map(p=>[p.id,p]));
 return <div className="bg-[#10101b] !text-white">
  <TrackPageView eventName="page_view" metadata={{surface:"landing"}}/>
  {data.isDemo&&<p className="bg-amber-50 p-2 text-center text-xs !text-amber-900">{READS_DEMO_BANNER}</p>}
  <div className="mx-auto w-full min-w-0 max-w-7xl space-y-7 px-4 py-5 sm:px-6 lg:px-8">
   <section className="relative isolate overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#1b152e]">
    <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_35%,#783bb1_0%,#342148_44%,#141320_80%)]"/>
    <div className="grid min-w-0 items-center lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
     <div className="min-w-0 px-5 py-7 sm:p-9">
      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider !text-violet-300"><PawPrint className="h-5 w-5 shrink-0"/>Your pet learning &amp; discovery hub</p>
      <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight !text-white sm:text-5xl">SitGuru <span className="!text-[#ff747e]">Reads &amp; Listens</span></h1>
      <p className="mt-3 text-lg font-bold !text-white">Read. Listen. Watch. Learn.</p>
      <p className="mt-3 max-w-xl text-sm leading-6 !text-slate-200 sm:text-base">Discover curated books, magazines, podcasts, videos, authors and community recommendations for happier pets, informed Pet Parents and confident Gurus.</p>
      <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap"><Link href="#explore-reads" className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full bg-[#c83d50] px-5 py-2.5 text-center text-sm font-bold !text-white"><BookOpen className="h-4 w-4 shrink-0"/>Explore Reads &amp; Listens</Link><Link href="/reads/creators" className={outline}><Users className="h-4 w-4 shrink-0"/>Meet our creators</Link></div>
     </div>
     <div className="relative isolate min-h-[190px] overflow-hidden sm:min-h-[240px] lg:self-stretch">
      <img src={READS_HERO_IMAGE} alt="SitGuru pet care community" className="absolute inset-0 -z-20 h-full w-full object-cover object-center"/>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171321] via-transparent to-[#241735]/10 lg:bg-gradient-to-r lg:from-[#21172e] lg:via-transparent lg:to-[#21172e]/10"/>
      <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">{[{Icon:BookOpen,label:"Read"},{Icon:Headphones,label:"Listen"},{Icon:Video,label:"Watch"}].map(({Icon,label})=>{return <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#242033]/95 px-3 py-2 text-xs font-bold !text-white"><Icon className="h-4 w-4 text-violet-300"/>{label}</span>})}</div>
     </div>
    </div>
   </section>
   <form action="/reads/search" className="flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-[#242334] p-1.5 pl-4"><Search className="h-5 w-5 shrink-0 text-violet-300"/><label htmlFor="reads-hub-search" className="sr-only">Search Reads &amp; Listens</label><input id="reads-hub-search" name="q" className="min-w-0 flex-1 bg-transparent text-sm !text-white outline-none placeholder:!text-slate-400" placeholder="Find books, podcasts, videos and more…"/><button type="submit" className="shrink-0 rounded-full bg-violet-700 px-4 py-2 text-sm font-bold !text-white">Search</button></form>
   {COMMUNITY_SPOTLIGHTS[0]&&<section aria-labelledby="community-spotlight-heading" className="overflow-hidden rounded-[24px] border border-emerald-300/25 bg-gradient-to-br from-[#1c3956] via-[#1b3545] to-[#17372f] p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="community-spotlight-heading" className="flex items-center gap-2 text-xl font-black !text-white"><Heart className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true"/>Community Spotlight</h2><Link href="/reads/community-spotlight" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold !text-emerald-200">All stories <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link></div>
    <div className="mt-4 rounded-2xl border border-white/10 bg-black/15 p-4 sm:p-5">
     <p className="text-xs font-bold !text-emerald-200">{COMMUNITY_SPOTLIGHTS[0].organization}</p>
     <h3 className="mt-2 text-2xl font-black !text-white sm:text-3xl">{COMMUNITY_SPOTLIGHTS[0].name}: {COMMUNITY_SPOTLIGHTS[0].title}</h3>
     <p className="mt-3 max-w-2xl text-sm leading-6 !text-slate-200">{COMMUNITY_SPOTLIGHTS[0].summary}</p>
     <Link href={spotlightHref(COMMUNITY_SPOTLIGHTS[0])} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0D5C3A] px-5 text-sm font-bold !text-white hover:bg-[#09462C] focus-visible:outline focus-visible:outline-emerald-300">Read the story <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
    </div>
   </section>}
   <section id="explore-reads" className="scroll-mt-24">
    <SectionHeading title="Explore Reads & Listens"/>
    <nav aria-label="Explore Reads and Listens formats" className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
     {formats.map(item=>{const Icon=item.format==="creator"?Users:formatIcons[item.format];const tone=item.format==="creator"?"#634192":formatTones[item.format];return <Link key={item.href} href={item.href} className="flex min-w-0 flex-col items-start gap-2 rounded-2xl border border-white/10 p-3 hover:border-violet-300 focus-visible:outline focus-visible:outline-violet-300 sm:p-4" style={{backgroundColor:tone}}><span className="grid h-10 w-10 place-items-center rounded-xl bg-black/20"><Icon aria-hidden="true" className="h-5 w-5 !text-white"/></span><span className="text-sm font-extrabold !text-white">{item.format==="author"?"Authors & Experts":item.label}</span><span className="text-xs leading-5 !text-white">{item.description}</span><ArrowRight aria-hidden="true" className="mt-auto h-4 w-4 !text-white"/></Link>})}
    </nav>
   </section>
   <section>
    <SectionHeading title="Featured Reading & Learning"/>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4"><FeaturedTile label={book?.feature_type==="book_of_the_month"?"Book of the Month":"Featured Book"} item={book} href="/reads/books" format="book"/><FeaturedTile label="Magazine Spotlight" item={magazine} href="/reads/magazines" format="magazine"/><FeaturedTile label="Watch & Learn" item={video} href="/reads/videos" format="video"/><FeaturedTile label="Authors & Experts" item={author} href="/reads/authors" format="author"/></div>
   </section>
   <StudioEpisodeRail title="On the Mic — Podcasts" description="A few featured listens. Explore the podcast directory for every show, episode and category." entries={episodes.map(episode=><StudioEpisodeCard key={episode.id} episode={episode} likes={likes[episode.id]} disclosureLabel={cardById.get(episode.id)?.disclosure_label}/>)} href="/reads/podcasts"/>
   <section>
    <SectionHeading title="Community Picks" href="/reads/team-picks" label="All Team Picks"/>
    <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
     <div className="min-w-0 rounded-2xl border border-white/10 bg-[#242133] p-4"><h3 className="text-base font-bold !text-white">Meet the SitGuru team&apos;s picks</h3><p className="mt-1 text-xs !text-slate-300">Personal recommendations from the people behind the pack.</p><div data-reads-team-grid className="mt-3 grid min-w-0 w-full grid-cols-5 gap-1 rounded-xl bg-white p-2 sm:gap-3 sm:p-4">{roster.map(x=><div key={x.member.id} data-reads-team-card className="min-w-0"><TeamPickCard member={x.member} pick={x.pick} compact facing/></div>)}</div></div>
     <div className="grid min-w-0 gap-3"><Link href="/reads/guru-picks" className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#242133] p-4"><PawPrint className="h-6 w-6 shrink-0 text-emerald-300"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold !text-white">Guru Picks</span><span className="block text-xs !text-slate-300">Recommendations from Pet Gurus</span></span><ArrowRight className="h-4 w-4 shrink-0 text-violet-300"/></Link><Link href="/reads/pet-parent-picks" className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#242133] p-4"><Heart className="h-6 w-6 shrink-0 text-rose-300"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold !text-white">Pet Parent Picks</span><span className="block text-xs !text-slate-300">Discover community favorites</span></span><ArrowRight className="h-4 w-4 shrink-0 text-violet-300"/></Link></div>
    </div>
   </section>
   {coach&&<section className="grid min-w-0 gap-4 rounded-2xl border border-violet-300/20 bg-[radial-gradient(ellipse_at_0%_50%,#59338d_0%,#2d223c_35%,#1c1929_78%)] p-5 sm:grid-cols-[112px_minmax(0,1fr)] sm:items-center sm:gap-6">
    <img src={COACH_T.avatar} alt="Coach T / WAVE official creator artwork" className="mx-auto h-28 w-28 rounded-2xl border border-violet-300/40 bg-[#2d223c] object-contain"/>
    <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider !text-violet-300">Creator spotlight · Founding partner</p><h2 className="mt-1 text-2xl font-black !text-white">{coach.public_name}</h2><p className="mt-1 text-xs font-bold !text-violet-200">{coach.organization}</p><p className="mt-2 line-clamp-2 text-sm leading-6 !text-slate-300">{coach.bio||COACH_T.mission}</p><div className="mt-3 flex flex-wrap items-center gap-3"><StudioEngagement kind="subscribe" id={coach.slug} initial={subscription}/><Link href={COACH_T.href} className={outline}>View creator</Link><Link href="/reads/creators" className="text-xs font-bold !text-violet-300">All creators →</Link></div></div>
   </section>}
   <section><SectionHeading title="Explore by Topic"/><div className="flex flex-wrap gap-2">{data.topics.map(topic=><Link key={topic.id} href={"/reads/topics/"+encodeURIComponent(topic.slug)} className="rounded-full border border-white/20 bg-[#242133] px-3 py-2 text-xs font-bold !text-violet-200 hover:border-violet-300">{topic.name}</Link>)}</div></section>
   <StudioCommunityBanner title="Share your passion with our pack" description="Authors, publishers, podcasters and pet experts — become a SitGuru Reads & Listens partner." href="/reads/partner" label="Become a featured partner" secondary={{href:"/reads/creators",label:"Creator Network"}}/>
   <ServiceCtas source="reads_landing"/>
  </div>
 </div>;
}
