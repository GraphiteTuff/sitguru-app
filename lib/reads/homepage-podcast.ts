import type { ReadsContentDetail } from "./types";
import { COACH_T } from "./featured-creator";
import { resolvePodcastRecruitmentTopic, type PodcastRecruitmentTopic } from "./podcast-recruitment-topics";
export type HomepageEpisode = {
  id: string;
  title: string;
  show: string;
  image: string | null;
  duration: number | null;
  player: string | null;
  audioUrl?: string | null;
  summary?: string | null;
  href: string;
  sponsored: boolean;
  featured: boolean;
  newEpisode: boolean;
  coachT: boolean;
  creatorSlug?: string;
  releasedAt?: string | null;
  topicSlug?: PodcastRecruitmentTopic["slug"] | null;
};
export function isCoachTShow(show: string | null | undefined) {
  const normalized=(show || "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  return /^(women achieving victory|coach t|tanikwa (s )?matthews|war2wisdom|war 2 wisdom|war to wisdom)( |$)/.test(normalized);
}
export function isNewEpisode(published: string | null | undefined, now=Date.now()) {
  if (!published) return false;
  const age=now-Date.parse(published);
  return Number.isFinite(age) && age>=0 && age<72*60*60*1000;
}
export function orderHomepageEpisodes(episodes: HomepageEpisode[]) {
  return [...episodes].sort((a,b)=>Number(b.coachT)-Number(a.coachT)||Number(b.featured)-Number(a.featured)||Number(b.newEpisode)-Number(a.newEpisode));
}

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

/** Only approved public episode metadata may be mapped here. No server fetch
 * or private feed resolution occurs in this function. */
export function publicDirectAudioUrl(value:string|null|undefined){
  try{
    const url=new URL(value||"");
    const host=url.hostname.toLowerCase();
    if(url.protocol!=="https:"||url.username||url.password||url.port||!host.includes(".")||
       /^\d+(\.\d+){3}$/.test(host)||/\.(local|internal|localhost|lan|test)$/.test(host)||
       !/\.(mp3|m4a|aac|ogg|opus|wav)$/i.test(url.pathname))return null;
    if([...url.searchParams.keys()].some(key=>/^(token|auth|authorization|signature|sig|key|expires|policy|x-amz-.*|x-goog-.*)$/i.test(key)))return null;
    return url.href;
  }catch{return null;}
}
export function canPlayEpisode(item:HomepageEpisode){return Boolean(item.audioUrl||item.player);}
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


export function toHomepageEpisodes(podcasts:ReadsContentDetail[]):HomepageEpisode[] {
  return podcasts.filter(item=>isPublic(item) && item.content_type==="podcast" && item.podcast).map(item=>({
      id:item.id,title:item.title,show:item.podcast?.show_name || "Reads & Listens",
      image:imageUrl(item.podcast?.episode_artwork_url || item.thumbnail_url || item.image_url) || (isCoachTShow(item.podcast?.show_name)?COACH_T.avatar:null),
      duration:typeof item.podcast?.duration_seconds==="number" && item.podcast.duration_seconds>0 ? item.podcast.duration_seconds : null,
      audioUrl:publicDirectAudioUrl(item.podcast?.audio_embed_url),
      summary:item.editorial_summary||item.description||null,
      player:playerUrl(item),href:"/reads/podcasts/"+encodeURIComponent(item.slug),
      creatorSlug:item.tags?.find(t=>/^creator-network:[a-z0-9-]+$/.test(t))?.slice("creator-network:".length),
      releasedAt:item.podcast?.publish_date || item.published_at,
      sponsored:item.disclosure_label==="sponsored",
      featured:item.featured,
      coachT:isCoachTShow(item.podcast?.show_name),
      topicSlug:resolvePodcastRecruitmentTopic(item.tags,item.topics?.map(topic=>topic.slug)),
      newEpisode:isNewEpisode(item.podcast?.publish_date || item.published_at),
    }));
}

/** The homepage is a show-discovery rail, not an episode catalog. */
export function selectHomepageShows(episodes:HomepageEpisode[], limit=16, picks:ReadonlyMap<string,string> = new Map()):HomepageEpisode[] {
  const shows = new Map<string,HomepageEpisode>();
  for (const episode of episodes) {
    const key = episode.creatorSlug || (episode.coachT ? "coach-t" : episode.show.trim().toLowerCase());
    const previous = shows.get(key);
    const rank = (item:HomepageEpisode) => canPlayEpisode(item) ? (picks.get(key) === item.id ? 2 : 1) : 0;
    const date = (item:HomepageEpisode) => Date.parse(item.releasedAt || "") || 0;
    if (!previous || rank(episode) > rank(previous) ||
        (rank(episode) === rank(previous) && date(episode) > date(previous))) shows.set(key,episode);
  }
  return orderHomepageEpisodes([...shows.values()].sort((a,b)=>(Date.parse(b.releasedAt || "")||0)-(Date.parse(a.releasedAt || "")||0))).slice(0,limit);
}
