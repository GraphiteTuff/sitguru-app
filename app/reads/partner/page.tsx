import type {Metadata} from "next";
import Link from "next/link";
import {BookOpen,Newspaper,Headphones,Users,CheckCircle2} from "lucide-react";
import ReadsPageHero from "@/components/reads/ReadsPageHero";
import PartnerForm from "@/components/reads/PartnerForm";
import PodcastPartnerForm from "@/components/reads/PodcastPartnerForm";
import TrackPageView from "@/components/reads/TrackPageView";
import {getPodcastRecruitmentTopic} from "@/lib/reads/podcast-recruitment-topics";
export const metadata:Metadata={title:"Partner with SitGuru | Reads & Listens",description:"Share your work with the SitGuru community.",alternates:{canonical:"https://www.sitguru.com/reads/partner"}};
export default async function ReadsPartnerPage({searchParams}:{searchParams:Promise<{type?:string|string[];topic?:string|string[]}>}){
 const params=await searchParams;
 const podcast=params.type==="podcast";
 const topic=podcast?getPodcastRecruitmentTopic(params.topic):undefined;
 const roles=[{label:"Authors",Icon:BookOpen},{label:"Publishers",Icon:Newspaper},{label:"Podcasters",Icon:Headphones},{label:"Experts & Creators",Icon:Users}];
 return <>
  <TrackPageView eventName="partner_cta_click" metadata={{surface:"form",...(topic?{topic:topic.slug}:{})}}/>
  <ReadsPageHero kind="partner" title={podcast?"Share Your Podcast":"Become a Featured Partner"} description="Share your knowledge and creativity with the SitGuru community."/>
  <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6 lg:px-8">
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{roles.map(({label,Icon})=><div key={label} className="flex items-center justify-center gap-2 rounded-xl border border-[#CFE6D5] bg-white p-3 text-xs font-bold !text-[#166534]"><Icon className="h-5 w-5"/>{label}</div>)}</div>
   <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
    <aside className="min-w-0 space-y-4"><div className="rounded-xl border border-[#CFE6D5] bg-white p-5"><h2 className="text-xl font-extrabold !text-[#0F2744]">Partner With SitGuru</h2><p className="mt-2 text-sm leading-6 text-slate-600">Bring your expertise to Pet Parents, Gurus and animal lovers. We review all submissions before publication.</p>
     <div className="mt-4 space-y-3">{["Share approved books, publications, podcasts and videos","Connect with the SitGuru community","Explore editorial features and collaboration","Keep private contact information out of public listings"].map(label=><p key={label} className="flex gap-2 text-sm text-[#0F2744]"><CheckCircle2 className="h-5 w-5 shrink-0 text-[#166534]"/>{label}</p>)}</div></div>
     <div className="rounded-xl bg-[#F3E8FF] p-4"><Headphones className="mb-2 h-6 w-6 text-[#7C3AED]"/><h3 className="font-extrabold !text-[#0F2744]">Podcast creators</h3><p className="mt-1 text-sm text-slate-700">Submit a public RSS feed or starter episode for editorial review.</p><Link href={podcast?"/reads/partner":"/reads/partner?type=podcast"} className="mt-3 inline-flex rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-bold !text-white">{podcast?"Other partnership types":"Share Your Podcast"} →</Link></div>
    </aside>
    <section className="min-w-0"><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">{podcast?"Podcast submission":"Partnership submission"}</h2>{podcast?<PodcastPartnerForm key={topic?.slug||"general"} initialTopic={topic?.slug}/>:<PartnerForm/>}</section>
   </div>
  </div>
 </>;
}
