import Link from "next/link";
import {verifiedUser} from "@/lib/creators/server";
import {isReadingItem,readingStates,type ReadingStates} from "@/lib/reads/reading-engagement";
import {publicExternalUrl} from "@/lib/reads/public-presentation";
import type {ReadsContentDetail} from "@/lib/reads/types";
import ReadingEngagement from "./ReadingEngagement";
import ReadingShare from "./ReadingShare";
import ReadingSuggestionForm from "./ReadingSuggestionForm";
import ReadsArtwork from "./ReadsArtwork";
export default async function MediaDetailActions({item}:{item:ReadsContentDetail}){
 if(!isReadingItem(item)||!["video","author","expert"].includes(item.content_type))return null;
 const user=await verifiedUser().catch(()=>null);
 const states=await readingStates([item],user?.id).catch(()=>({} as Record<string,ReadingStates>));
 const video=item.content_type==="video",path="/reads/"+(video?"videos":"authors")+"/"+encodeURIComponent(item.slug);
 const official=publicExternalUrl(item.person?.website_url);
 return <section className="mt-5 min-w-0 space-y-3 rounded-2xl border border-violet-100 bg-[#faf7ff] p-4">
 {!video&&<div className="grid min-w-0 grid-cols-[80px_minmax(0,1fr)] items-center gap-3"><ReadsArtwork item={item} className="h-24 w-20 rounded-[2.5rem]"/><div><h2 className="font-black !text-[#201a2d]">Meet {item.title}</h2><p className="mt-1 text-sm !text-slate-700">{item.person?.credentials||item.person?.organization}</p></div></div>}
 <h2 className="text-lg font-black !text-[#201a2d]">{video?"Enjoy this video? Share it.":"Stay connected with this contributor"}</h2>
 <ReadingEngagement format={item.content_type} slug={item.slug} initial={states[item.slug]}/><ReadingShare title={item.title} path={path} format={item.content_type}/>
 {!video&&item.person?.biography&&<p className="whitespace-pre-wrap text-sm leading-7 !text-slate-700">{item.person.biography}</p>}
 {video&&item.video?.youtube_channel_id&&/^UC[A-Za-z0-9_-]{22}$/.test(item.video.youtube_channel_id)&&<a href={"https://www.youtube.com/channel/"+item.video.youtube_channel_id} target="_blank" rel="noopener noreferrer" className="block text-sm font-bold !text-violet-700">Original YouTube channel ↗</a>}{official&&<a href={official} target="_blank" rel="noopener noreferrer" className="block text-sm font-bold !text-violet-700">Official website ↗</a>}
 {video?<details id="recommend" className="rounded-xl border border-violet-200 bg-white p-3"><summary className="cursor-pointer text-sm font-bold !text-violet-800">Recommend this video to the pack</summary><ReadingSuggestionForm format="video" signedIn={Boolean(user)} slug={item.slug} title={item.title}/></details>:<Link href="/reads/authors?library=following" className="block text-sm font-bold !text-violet-700">View contributors I follow →</Link>}
 </section>;
}
