import { NextResponse } from "next/server";
import { fetchPublishedContent } from "@/lib/reads/queries";
import type { ReadsContentDetail } from "@/lib/reads/types";

export const dynamic = "force-dynamic";

function isPublic(item: ReadsContentDetail) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id) &&
    item.status === "published" && item.visibility === "public" &&
    (!item.published_at || Date.parse(item.published_at) <= Date.now());
}

function imageUrl(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function playerUrl(item: ReadsContentDetail) {
  const video = item.podcast?.youtube_video_id;
  if (video && /^[A-Za-z0-9_-]{11}$/.test(video)) {
    return "https://www.youtube-nocookie.com/embed/" + video;
  }
  try {
    const url = new URL(item.podcast?.audio_embed_url || "");
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const spotify = url.hostname === "open.spotify.com" && /^\/embed\/episode\/[A-Za-z0-9]+\/?$/.test(url.pathname);
    const apple = url.hostname === "embed.podcasts.apple.com" && url.pathname.includes("/podcast/");
    const youtube = ["www.youtube.com","www.youtube-nocookie.com"].includes(url.hostname) && /^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname);
    if (spotify || apple || youtube) return url.origin + url.pathname + (apple && url.searchParams.has("i") ? "?i=" + encodeURIComponent(url.searchParams.get("i") || "") : "");
  } catch { /* Unsupported embed: open the episode detail instead. */ }
  return null;
}

export async function GET() {
  try {
    const [podcasts,authors,experts] = await Promise.all([
      fetchPublishedContent({format:"podcast",limit:16}),
      fetchPublishedContent({format:"author",limit:16}),
      fetchPublishedContent({format:"expert",limit:16}),
    ]);
    const episodes = podcasts.filter(item=>isPublic(item) && item.content_type==="podcast" && item.podcast).map(item=>({
      id:item.id,title:item.title,show:item.podcast?.show_name || "Reads & Listens",
      image:imageUrl(item.podcast?.episode_artwork_url || item.thumbnail_url || item.image_url),
      duration:typeof item.podcast?.duration_seconds==="number" && item.podcast.duration_seconds>0 ? item.podcast.duration_seconds : null,
      player:playerUrl(item),href:"/reads/podcasts/"+encodeURIComponent(item.slug),
      sponsored:item.disclosure_label==="sponsored",
    }));
    const creators = [...authors,...experts].filter(item=>isPublic(item) && item.person?.partnership_status==="active").map(item=>({
      id:item.id,name:item.title,role:item.person?.credentials || item.person?.person_type.replaceAll("_"," ") || "Creator",
      image:imageUrl(item.person?.headshot_url || item.thumbnail_url || item.image_url),
      href:"/reads/authors/"+encodeURIComponent(item.slug),
    }));
    return NextResponse.json({episodes,creators:[...new Map(creators.map(item=>[item.id,item])).values()].slice(0,16)},
      {headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
  } catch {
    return NextResponse.json({episodes:[],creators:[]},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
