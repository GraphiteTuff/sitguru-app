import {NextResponse} from "next/server";
import {homepagePodcastCatalog} from "@/lib/reads/queries";
import {selectHomepageShows,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {podcastCategoryMembers} from "@/lib/creators/podcast-categories";
export const dynamic="force-dynamic";
export async function GET(){
 try {
  const [podcasts, profiles, members] = await Promise.all([
    homepagePodcastCatalog(),
    db.from("creator_network_profiles").select("slug,homepage_episode_id").eq("active",true),
    podcastCategoryMembers(),
  ]);
  const picks = new Map<string,string>((profiles.data || []).map(p=>[p.slug,p.homepage_episode_id]));
  const episodes = toHomepageEpisodes(podcasts).filter(e=>!e.creatorSlug || !profiles.data || picks.has(e.creatorSlug));
  const shows=selectHomepageShows(episodes,episodes.length,picks);
  const features=members.filter(m=>m.featured).map(m=>({...m,episode:shows.find(e=>e.creatorSlug===m.slug)||null}));
  return NextResponse.json({episodes:shows.filter(e=>e.coachT || !members.some(m=>m.slug===e.creatorSlug)).slice(0,16),features},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
 }catch{return NextResponse.json({episodes:[]},{status:503,headers:{"Cache-Control":"no-store"}});}
}
