import Link from "next/link";
import {ArrowRight,BookOpen,Newspaper,Bookmark,Heart,Users,PawPrint,ExternalLink,Bell,Sparkles} from "lucide-react";
import ReadsBrowseControls from "./ReadsBrowseControls";
import ReadsArtwork from "./ReadsArtwork";
import DisclosureBadge from "./DisclosureBadge";
import ReadingEngagement from "./ReadingEngagement";
import ReadingShare from "./ReadingShare";
import ReadingShelf from "./ReadingShelf";
import ReadingSuggestionForm from "./ReadingSuggestionForm";
import TeamPickCard from "./TeamPickCard";
import TrackPageView from "./TrackPageView";
import {READS_HERO_IMAGE} from "@/lib/reads/constants";
import {verifiedUser} from "@/lib/creators/server";
import {isReadingItem,readingStates,readingLibrary,type ReadingFormat,type ReadingStates} from "@/lib/reads/reading-engagement";
import {publishedReadingSuggestions} from "@/lib/reads/reading-suggestions";
import {publicExternalUrl} from "@/lib/reads/public-presentation";
import type {ReadsCategoryConfig} from "@/lib/reads/category-config";
import type {ReadsContentDetail,ReadsTopic,ReadsTeamPick} from "@/lib/reads/types";
const button="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-center text-sm font-bold !text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-violet-400";
const outline="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-center text-sm font-bold !text-violet-800 hover:bg-violet-50";
const detail=(item:ReadsContentDetail)=>"/reads/"+(item.content_type==="book"?"books":"magazines")+"/"+encodeURIComponent(item.slug);
const publisher=(item:ReadsContentDetail)=>publicExternalUrl(item.book?.purchase_url||item.publication?.website_url||item.external_url);
function Card({item,state,format}:{item:ReadsContentDetail;state?:ReadingStates;format:ReadingFormat}){
 const url=publisher(item);
 return <article className="flex h-full min-w-0 flex-col rounded-2xl border border-violet-100 bg-white p-3 shadow-sm">
  <Link href={detail(item)} className="block rounded-xl focus-visible:outline focus-visible:outline-violet-600">
   <ReadsArtwork item={item} className="aspect-[3/4] w-full !bg-[#f4f0f8]"/>
   <h3 className="mt-3 break-words text-sm font-black leading-snug !text-[#201a2d]">{item.title}</h3>
   <p className="mt-1 line-clamp-2 text-xs !text-slate-600">{item.book?.author_name||item.publication?.publication_name||""}</p>
   {item.publication?.issue_label&&<p className="mt-1 text-xs font-semibold !text-violet-700">{item.publication.issue_label}</p>}
  </Link>
  <div className="mt-2"><DisclosureBadge label={item.disclosure_label}/></div>
  <div className="mt-auto space-y-2 pt-3"><ReadingEngagement format={format} slug={item.slug} initial={state}/><ReadingShare title={item.title} path={detail(item)} format={format}/><Link href={detail(item)+"#recommend"} className="inline-flex min-h-9 items-center text-xs font-bold !text-violet-700">Recommend to the pack →</Link>{url&&<a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-bold !text-violet-700">{format==="book"?"Purchase / publisher":"Read / subscribe at publisher"} <ExternalLink className="h-3.5 w-3.5 shrink-0"/></a>}</div>
 </article>;
}
function Heading({title,description}:{title:string;description?:string}){
 return <div className="border-l-4 border-violet-500 pl-3"><h2 className="text-xl font-black !text-[#201a2d] sm:text-2xl">{title}</h2>{description&&<p className="mt-1 text-sm !text-slate-600">{description}</p>}</div>;
}
export default async function ReadingBrowseShell({config,items,featured,topics,teamPicks,spotlight,searchParams}:{config:ReadsCategoryConfig;items:ReadsContentDetail[];featured:ReadsContentDetail[];topics:ReadsTopic[];teamPicks:ReadsTeamPick[];spotlight:ReadsContentDetail|null;searchParams?:Record<string,string|undefined>}){
 const format:ReadingFormat=config.key==="books"?"book":"magazine";
 const books=format==="book",Icon=books?BookOpen:Newspaper;
 const user=await verifiedUser().catch(()=>null);
 const view=searchParams?.library==="saved"?"saved":!books&&searchParams?.library==="following"?"following":null;
 const [community,library]=await Promise.all([publishedReadingSuggestions(format).catch(()=>null),view&&user?readingLibrary(format,view==="saved"?"save":"follow",user.id).catch(()=>null):Promise.resolve([])]);
 const filtered=Object.entries(searchParams||{}).some(([key,value])=>key!=="library"&&Boolean(value));
 const available=(view?(library||[]):items).filter(isReadingItem);
 const hero=!view&&!filtered&&spotlight&&isReadingItem(spotlight)?spotlight:null;
 const featuredSet=new Set(featured.filter(isReadingItem).map(item=>item.id));
 const shelf=available.filter(item=>item.id!==hero?.id).sort((a,b)=>Number(featuredSet.has(b.id))-Number(featuredSet.has(a.id)));
 const states=await readingStates([...available,...(hero?[hero]:[])],user?.id).catch(()=>({} as Record<string,ReadingStates>));
 const popular=available.filter(item=>(states[item.slug]?.like.count||0)>0).sort((a,b)=>(states[b.slug]?.like.count||0)-(states[a.slug]?.like.count||0)).slice(0,8);
 const cards=(rows:ReadsContentDetail[])=>rows.map(item=><Card key={item.id} item={item} format={format} state={states[item.slug]}/>);
 const title=books?"The SitGuru Bookshelf":"The SitGuru Newsstand";
 const accent=books?"!text-amber-200":"!text-teal-200";
 const filters={...searchParams};delete filters.library;
 const nav=config.filters;
 return <div data-reading-library className={books?"bg-[#faf7f1]":"bg-[#f4faf9]"}>
  <TrackPageView eventName="page_view" contentType={format} metadata={{surface:"reading_library"}}/>
  <header className="relative isolate overflow-hidden bg-[#151421]">
   <div className={"absolute inset-0 -z-10 "+(books?"bg-[radial-gradient(ellipse_at_85%_20%,#73542d_0%,#32223e_40%,#151421_82%)]":"bg-[radial-gradient(ellipse_at_85%_20%,#235f66_0%,#302447_42%,#151421_82%)]")}/>
   <div className="mx-auto grid min-w-0 max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:px-10 lg:py-12">
    <div className="min-w-0"><p className={"flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest "+accent}><PawPrint className="h-5 w-5 shrink-0"/>SitGuru Reads &amp; Listens</p><h1 className="mt-3 font-serif text-4xl font-black tracking-tight !text-white sm:text-5xl">{title}</h1><p className="mt-3 text-lg font-semibold !text-white">{books?"Good reads. Better pet care.":"Fresh perspectives for pet lovers."}</p><p className="mt-3 max-w-xl text-sm leading-6 !text-slate-200">{books?"Discover trusted pet books, save your favorites and share the stories that make life with pets even better.":"Explore pet publications, follow your favorite magazines, and share inspiring reads with the SitGuru community."}</p>
     <div className="mt-5 grid min-w-0 gap-2 sm:flex sm:flex-wrap"><Link href="#share-a-read" className={button}>Share your favorite <Heart className="h-4 w-4 shrink-0"/></Link><Link href="#browse-reading" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-bold !text-white">Explore {books?"books":"magazines"} <ArrowRight className="h-4 w-4 shrink-0"/></Link></div>
    </div>
    {hero?<article className="grid min-w-0 items-center gap-4 rounded-2xl border border-white/15 bg-[#242133]/90 p-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:p-5"><Link href={detail(hero)} className="mx-auto block w-28 sm:w-full"><ReadsArtwork item={hero} className="aspect-[3/4] w-full !bg-[#3b3445]"/></Link><div className="min-w-0"><p className={"text-xs font-extrabold uppercase tracking-wider "+accent}>{books?(hero.feature_type==="book_of_the_month"?"Book of the Month":"Featured Book"):"Magazine Spotlight"}</p><Link href={detail(hero)} className="mt-1 block break-words text-xl font-black !text-white">{hero.title}</Link><p className="mt-1 text-xs !text-violet-200">{hero.book?.author_name||hero.publication?.publication_name}</p><p className="mt-2 line-clamp-3 text-sm leading-6 !text-slate-200">{hero.why_recommended||hero.editorial_summary||hero.description}</p><div className="mt-2"><DisclosureBadge label={hero.disclosure_label}/></div><div className="mt-3 space-y-2"><ReadingEngagement format={format} slug={hero.slug} initial={states[hero.slug]} dark/><ReadingShare title={hero.title} path={detail(hero)} format={format} dark/><Link href={detail(hero)} className="inline-flex min-h-9 items-center text-xs font-bold !text-violet-200">Read more →</Link>{publisher(hero)&&<a href={publisher(hero)!} target="_blank" rel="noopener noreferrer" className="block text-xs font-bold !text-violet-200">{books?"Purchase / publisher":"Read / subscribe at publisher"} ↗</a>}</div></div></article>:<div className="relative isolate min-h-[190px] overflow-hidden rounded-2xl border border-white/20 sm:min-h-[240px]"><img src={READS_HERO_IMAGE} alt="SitGuru pet care community" className="absolute inset-0 -z-20 h-full w-full object-cover"/><div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#151421]/80 to-transparent"/><div className="absolute bottom-3 left-3 right-3 flex items-center gap-3 rounded-xl bg-[#242133]/95 p-3"><Icon className="h-7 w-7 shrink-0 text-violet-200"/><p className="text-sm font-bold !text-white">Find a new favorite. Share it with the pack.</p></div></div>}
   </div>
  </header>
  <main className="mx-auto w-full min-w-0 max-w-7xl space-y-7 px-4 py-6 sm:px-6 lg:px-10">
   <div className="grid min-w-0 gap-2 sm:flex sm:flex-wrap"><Link href={config.href} className={!view?button:outline}><Icon className="h-4 w-4 shrink-0"/>Discover</Link><Link href={config.href+"?library=saved"} className={view==="saved"?button:outline}><Bookmark className="h-4 w-4 shrink-0"/>My reading list</Link>{!books&&<Link href={config.href+"?library=following"} className={view==="following"?button:outline}><Bell className="h-4 w-4 shrink-0"/>Following</Link>}<Link href="#community-reading" className={outline}><Users className="h-4 w-4 shrink-0"/>Community picks</Link></div>
   {!view&&<section id="browse-reading" className="scroll-mt-24 space-y-3"><Heading title={books?"Browse the bookshelf":"Browse the newsstand"}/><ReadsBrowseControls config={{...config,filters:nav}} searchParams={filters}/></section>}
   <section id={view?"browse-reading":undefined} className="scroll-mt-24 space-y-3">
    {view?<Heading title={view==="saved"?"My reading list":"Publications I follow"}/>:null}
    {view&&!user?<div className="rounded-xl border border-violet-100 bg-white p-5"><p className="text-sm !text-slate-700">Sign in to see your personal reading list and followed publications.</p><Link href={"/login?next="+encodeURIComponent(config.href+"?library="+view)} className={button+" mt-3"}>Sign in</Link></div>:view&&library===null?<p role="status" className="rounded-xl bg-white p-4 text-sm !text-slate-700">Your library is temporarily unavailable.</p>:shelf.length?<ReadingShelf title={view==="following"?"Followed publications":view?"Saved favorites":filtered?"Search results":books?"Discover more books":"Discover magazines & issues"}>{cards(shelf)}</ReadingShelf>:<div className="rounded-xl border border-dashed border-violet-200 bg-white p-5"><p className="text-sm !text-slate-700">{view?"Your list is ready for new favorites.":filtered?"No titles match these filters.":hero?"More handpicked reads are on the way.":books?"Help us build the bookshelf by recommending your favorite pet book.":"Help us build the newsstand by recommending your favorite pet magazine."}</p><Link href={view||filtered?config.href:"#share-a-read"} className="mt-2 inline-flex min-h-9 items-center text-sm font-bold !text-violet-700">{view||filtered?"Browse all":"Share a favorite"} →</Link></div>}
   </section>
   {!view&&popular.length>0&&<ReadingShelf title="Most liked by the pack">{cards(popular)}</ReadingShelf>}
   <section id="share-a-read" className="scroll-mt-24 grid min-w-0 gap-4 rounded-2xl border border-violet-100 bg-[#eee8f8] p-4 sm:p-6 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
    <div className="min-w-0"><span className="inline-flex rounded-full bg-white p-3 text-violet-700"><Heart className="h-6 w-6"/></span><h2 className="mt-3 text-2xl font-black !text-[#201a2d]">Share a favorite with the pack</h2><p className="mt-2 text-sm leading-6 !text-slate-700">Every SitGuru member can recommend a {format}. Tell us what you loved and help another pet lover discover something new. Approved recommendations are credited to you.</p><p className="mt-3 text-xs font-semibold !text-violet-800">Community recommendations are reviewed before they are published.</p></div>
    <ReadingSuggestionForm format={format} signedIn={Boolean(user)}/>
   </section>
   <section id="community-reading" className="scroll-mt-24 space-y-3"><Heading title="Community favorites" description="Real recommendations from the SitGuru community."/>
    {community===null?<p role="status" className="rounded-xl bg-white p-4 text-sm !text-slate-700">Community recommendations are temporarily unavailable.</p>:community.length?<div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">{community.map(p=><article key={p.id} className="min-w-0 space-y-2 rounded-2xl border border-violet-100 bg-white p-4"><p className="text-xs font-bold !text-violet-700">Community recommendation</p><h3 className="break-words font-black !text-[#201a2d]">{p.title}</h3><p className="text-xs !text-slate-600">{p.author_publisher}</p><p className="text-sm leading-6 !text-slate-700 line-clamp-3">{p.recommendation}</p><div className="flex items-center gap-2 text-xs font-semibold !text-slate-700"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-800"><Users className="h-4 w-4"/></span>{p.display_name}</div><Link href={"/reads/community/"+p.id} className="inline-flex min-h-9 text-sm font-bold !text-violet-700">Read recommendation →</Link><ReadingShare title={p.title} path={"/reads/community/"+p.id} format={format}/></article>)}</div>:<p className="rounded-xl border border-violet-100 bg-white p-4 text-sm !text-slate-700">Be the first to recommend a {format}. Your next favorite could come from someone in our pack.</p>}
    <div className="flex flex-wrap gap-2"><Link href={"/reads/team-picks?format="+format} className={outline}>Team Picks</Link><Link href={"/reads/guru-picks?format="+format} className={outline}>Guru Picks</Link><Link href={"/reads/pet-parent-picks?format="+format} className={outline}>Pet Parent Picks</Link></div>
    {teamPicks.length>0&&<div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">{teamPicks.slice(0,3).map(pick=><TeamPickCard key={pick.id} pick={pick} facing/>)}</div>}
   </section>
   {topics.length>0&&<section className="space-y-3"><Heading title="Explore by interest"/><div className="flex flex-wrap gap-2">{topics.map(t=><Link key={t.id} href={config.href+"?topic="+encodeURIComponent(t.slug)} className={outline}>{t.name}</Link>)}</div></section>}
   <section className="grid min-w-0 gap-4 rounded-2xl bg-[#242133] p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h2 className="flex items-center gap-2 text-xl font-black !text-white"><Sparkles className="h-5 w-5 shrink-0 text-violet-200"/>{books?"Authors & publishers":"Magazine publishers"}</h2><p className="mt-2 text-sm !text-slate-200">Bring your work to the SitGuru community. Submit your publication for editorial review.</p></div><Link href="/reads/partner" className={button}>Become a partner <ArrowRight className="h-4 w-4 shrink-0"/></Link></section>
  </main>
 </div>;
}
