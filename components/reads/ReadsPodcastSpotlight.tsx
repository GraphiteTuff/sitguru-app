import Link from "next/link";
import {Headphones,ArrowRight} from "lucide-react";
import ReadsListenButton from "@/components/reads/ReadsListenButton";
import {COACH_T} from "@/lib/reads/featured-creator";
import Image from "next/image";
import type {HomepageEpisode} from "@/lib/reads/homepage-podcast";
export default function ReadsPodcastSpotlight({episode}:{episode?:HomepageEpisode|null}){
 const founding=!episode||episode.coachT;
 return <article className="rounded-xl border border-violet-200 bg-gradient-to-br from-[#F3E8FF] to-[#FAF8FF] p-4 shadow-sm">
  <div className="flex items-center gap-3">
   <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-violet-300 bg-violet-100 text-violet-800">
    {founding?<Image src={COACH_T.avatar} alt="Coach T profile photo" width={64} height={64} className="h-full w-full object-cover"/>:episode?.image?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={episode.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer"/>:
      <span className="text-xl font-extrabold">{!episode||episode.coachT?"CT":<Headphones className="h-7 w-7"/>}</span>}
   </div>
   <div className="min-w-0 flex-1">
    <p className="text-[10px] font-extrabold uppercase tracking-wide !text-violet-800">{episode?.sponsored?"Sponsored":founding?"Founding creator spotlight":episode?.newEpisode?"New episode":"Featured listen"}</p>
    <h3 className="mt-1 text-base font-extrabold leading-tight !text-[#0F2744] sm:text-lg">{founding?COACH_T.displayName:episode?.show}</h3>
    <p className="mt-1 text-xs font-semibold !text-slate-700">{episode?episode.title:COACH_T.featureLabel+" · Coming soon"}</p>
    {!episode&&<p className="mt-1 text-xs leading-5 !text-slate-600">From war to wisdom: encouragement, empowerment and personal growth.</p>}
   </div>
   {episode&&<ReadsListenButton episode={episode} compact/>}
  </div>
  {!episode&&<p className="mt-3 text-xs !text-violet-800">Episodes will be available after creator-approved content is connected.</p>}
  <div className="mt-3 flex flex-wrap items-center gap-2">
   {founding&&<><Link href={COACH_T.href} className="inline-flex items-center gap-1 rounded-full bg-[#166534] px-3 py-2 text-xs font-bold !text-white">Meet Coach T <ArrowRight className="h-3.5 w-3.5"/></Link><span className="rounded-full border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700">Membership coming soon</span></>}
   <Link href="/reads/podcasts" className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-white px-3 py-2 text-xs font-bold !text-violet-800">Explore podcasts <ArrowRight className="h-3.5 w-3.5"/></Link>
   <Link href="/reads/partner?type=podcast" className="inline-flex rounded-full bg-[#7C3AED] px-3 py-2 text-xs font-bold !text-white">Share Your Podcast</Link>
  </div>
 </article>;
}
