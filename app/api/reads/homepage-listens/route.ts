import {NextResponse} from "next/server";
import {fetchPublishedContent} from "@/lib/reads/queries";
import {selectHomepageShows,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
export const dynamic="force-dynamic";
export async function GET(){
 try {
  const podcasts=await fetchPublishedContent({format:"podcast",limit:100});
  return NextResponse.json({episodes:selectHomepageShows(toHomepageEpisodes(podcasts),16)},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
 }catch{return NextResponse.json({episodes:[]},{status:503,headers:{"Cache-Control":"no-store"}});}
}
