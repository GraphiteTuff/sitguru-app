import Link from "next/link";
import {notFound} from "next/navigation";
import type {Metadata} from "next";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import type {ReadingSuggestion} from "@/lib/reads/reading-suggestions";
import {publicExternalUrl} from "@/lib/reads/public-presentation";
import ReadingShare from "@/components/reads/ReadingShare";
import TrackPageView from "@/components/reads/TrackPageView";
export const dynamic="force-dynamic";
type Props={params:Promise<{id:string}>};
async function getPick(id:string){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
 const {data,error}=await db.from("reads_reading_suggestions").select("id,content_type,member_source,title,author_publisher,source_url,content_slug,display_name,recommendation,status,created_at").eq("id",id).eq("status","published").maybeSingle();
 return error?null:data as ReadingSuggestion|null;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const pick=await getPick((await params).id);if(!pick)return {title:"Recommendation not available",robots:{index:false,follow:false}};
 const title=pick.title+" · SitGuru community recommendation";
 return {title,description:pick.recommendation.slice(0,200),alternates:{canonical:"https://www.sitguru.com/reads/community/"+pick.id},openGraph:{title,description:pick.recommendation.slice(0,200),type:"website",url:"https://www.sitguru.com/reads/community/"+pick.id}};
}
export default async function Page({params}:Props){
 const p=await getPick((await params).id);if(!p)notFound();
 const back="/reads/"+({book:"books",magazine:"magazines",video:"videos",podcast:"podcasts"}[p.content_type]),url=publicExternalUrl(p.source_url);
 return <main className="mx-auto max-w-3xl space-y-4 px-4 py-8"><TrackPageView eventName="page_view" contentType={p.content_type} metadata={{surface:"community_reading",recommendation:p.id}}/><Link href={back} className="text-sm font-bold !text-violet-700">← Discover more {{book:"books",magazine:"magazines",video:"videos",podcast:"podcasts"}[p.content_type]}</Link><article className="space-y-4 rounded-2xl border border-violet-100 bg-white p-6"><p className="text-xs font-bold uppercase tracking-wider !text-violet-700">SitGuru community recommendation</p><h1 className="break-words text-3xl font-black !text-[#201a2d]">{p.title}</h1><p className="text-sm !text-slate-600">{p.author_publisher}</p><p className="whitespace-pre-wrap break-words leading-7 !text-slate-700">{p.recommendation}</p><p className="text-sm font-semibold !text-slate-700">Shared by {p.display_name}</p><ReadingShare title={p.title} path={"/reads/community/"+p.id} format={p.content_type}/>{p.content_slug&&<Link href={back+"/"+encodeURIComponent(p.content_slug)} className="block text-sm font-bold !text-violet-700">View title in SitGuru →</Link>}{url&&<a href={url} target="_blank" rel="noopener noreferrer" className="block text-sm font-bold !text-violet-700">Visit recommended source ↗</a>}<p className="text-xs !text-slate-500">A member&apos;s recommendation, not a sponsored feature or official SitGuru endorsement.</p></article><Link href={p.member_source==="guru"?"/reads/guru-picks#recommend":p.member_source==="pet_parent"?"/reads/pet-parent-picks#recommend":p.content_type==="podcast"?"/reads/podcasts":back+"#share-a-read"} className="inline-flex rounded-full bg-violet-700 px-5 py-3 text-sm font-bold !text-white">Share your own favorite</Link></main>;
}
