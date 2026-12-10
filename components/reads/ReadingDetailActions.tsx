import {verifiedUser} from "@/lib/creators/server";
import {isReadingItem,readingStates,type ReadingStates} from "@/lib/reads/reading-engagement";
import type {ReadsContentDetail} from "@/lib/reads/types";
import ReadingEngagement from "./ReadingEngagement";
import ReadingShare from "./ReadingShare";
import ReadingSuggestionForm from "./ReadingSuggestionForm";
import ReadsArtwork from "./ReadsArtwork";
export default async function ReadingDetailActions({item}:{item:ReadsContentDetail}){
 if(!isReadingItem(item)||!(item.content_type==="book"||item.content_type==="magazine"))return null;
 const user=await verifiedUser().catch(()=>null);
 const states=await readingStates([item],user?.id).catch(()=>({} as Record<string,ReadingStates>));
 const format=item.content_type,path="/reads/"+(format==="book"?"books":"magazines")+"/"+encodeURIComponent(item.slug);
 return <section className="mt-5 grid min-w-0 gap-4 rounded-2xl border border-violet-100 bg-[#faf7ff] p-4 sm:grid-cols-[112px_minmax(0,1fr)]"><ReadsArtwork item={item} className="mx-auto aspect-[3/4] w-28"/><div className="min-w-0 space-y-3"><h2 className="text-lg font-black !text-[#201a2d]">Enjoy it? Share it.</h2><ReadingEngagement format={format} slug={item.slug} initial={states[item.slug]}/><ReadingShare title={item.title} path={path} format={format}/><details id="recommend" className="scroll-mt-24 rounded-xl border border-violet-200 bg-white p-3" open><summary className="cursor-pointer text-sm font-bold !text-violet-800">Recommend to the SitGuru community</summary><div className="mt-2"><ReadingSuggestionForm format={format} signedIn={Boolean(user)} slug={item.slug} title={item.title}/></div></details></div></section>;
}
