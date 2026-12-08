"use client";

import {createContext,useContext,useEffect,useRef,useState,type CSSProperties,type ReactNode} from "react";
import YouTubeSoundPlayer from "./YouTubeSoundPlayer";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ChevronDown,ChevronUp,Headphones,LoaderCircle,Pause,Play,RotateCcw,RotateCw,Share2,X} from "lucide-react";
import {isPetParentBottomNavPath} from "@/lib/customer/pet-parent-chrome";
import {isPublicGuruProfilePath} from "@/lib/companions/scout-routes";
import {canPlayEpisode,type HomepageEpisode} from "@/lib/reads/homepage-podcast";
import {trackEvent} from "@/lib/analytics/track";

type PlayerContext={episode:HomepageEpisode|null;open:(item:HomepageEpisode)=>void};
const Context=createContext<PlayerContext>({episode:null,open:()=>{}});
export const useHomepagePodcast=()=>useContext(Context);
function allowsPlayer(path:string){
 return path==="/"||["/search","/find-care","/pet-gurus","/reads"].some(root=>path===root||path.startsWith(root+"/"))||isPublicGuruProfilePath(path)||/^\/(g|sitter|p)\/[^/]+\/?$/.test(path);
}
function clock(value:number){if(!Number.isFinite(value)||value<0)return "0:00";const n=Math.floor(value);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
function savedPosition(id:string){
 try{const value=Number(localStorage.getItem("sg-podcast-progress:"+id)||"0");return Number.isFinite(value)&&value>0?value:0;}catch{return 0;}
}
function savePosition(id:string,value:number){try{if(Number.isFinite(value)&&value>=0)localStorage.setItem("sg-podcast-progress:"+id,String(value));}catch{/* Storage may be disabled. */}}
function MarqueeTitle({title}:{title:string}){
 const clip=useRef<HTMLSpanElement>(null),text=useRef<HTMLSpanElement>(null);
 const [shift,setShift]=useState(0);
 useEffect(()=>{
  const measure=()=>{if(clip.current&&text.current)setShift(Math.max(0,text.current.scrollWidth-clip.current.clientWidth));};
  measure();if(typeof ResizeObserver==="undefined")return;
  const observer=new ResizeObserver(measure);if(clip.current)observer.observe(clip.current);if(text.current)observer.observe(text.current);return()=>observer.disconnect();
 },[title]);
 return <span ref={clip} className="block overflow-hidden" title={title}><span ref={text} style={{"--sg-title-shift":-shift+"px"} as CSSProperties} className={"inline-block whitespace-nowrap "+(shift>0?"sg-podcast-marquee":"")}>{title}</span></span>;
}
const control="grid h-10 w-9 shrink-0 place-items-center rounded-full !text-violet-800 hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700";
export default function HomepagePodcastPlayer({children}:{children:ReactNode}){
 const path=usePathname()||"/";
 const allowed=allowsPlayer(path);
 const dock=isPetParentBottomNavPath(path);
 const audio=useRef<HTMLAudioElement>(null),bar=useRef<HTMLElement>(null),current=useRef<HomepageEpisode|null>(null);
 const tracked=useRef<string|null>(null),lastSave=useRef(0),resume=useRef(0);
 const [episode,setEpisode]=useState<HomepageEpisode|null>(null);
 const [expanded,setExpanded]=useState(false),[playing,setPlaying]=useState(false),[buffering,setBuffering]=useState(false);
 const [position,setPosition]=useState(0),[duration,setDuration]=useState(0),[speed,setSpeed]=useState(1),[volume,setVolume]=useState(1);
 const [error,setError]=useState(""),[shareMessage,setShareMessage]=useState(""),[manualUrl,setManualUrl]=useState(""),[height,setHeight]=useState(0);
 const visible=Boolean(allowed&&episode);
 const native=Boolean(episode?.audioUrl);
 function stop(){
  const item=current.current;const el=audio.current;
  if(el){if(item?.audioUrl&&el.currentTime>0)savePosition(item.id,el.currentTime);el.pause();el.removeAttribute("src");el.load();}
  current.current=null;setEpisode(null);setPlaying(false);setBuffering(false);setError("");setExpanded(false);
 }
 useEffect(()=>{if(!allowed&&current.current)stop();},[allowed]);
 useEffect(()=>{
  if(!visible){document.documentElement.style.removeProperty("--sg-podcast-player-lift");return;}
  const measure=()=>{const value=bar.current?.getBoundingClientRect().height||64;setHeight(value);document.documentElement.style.setProperty("--sg-podcast-player-lift",Math.ceil(value+12)+"px");};
  measure();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
  if(bar.current)observer?.observe(bar.current);
  return()=>{observer?.disconnect();document.documentElement.style.removeProperty("--sg-podcast-player-lift");};
 },[visible,expanded,native,episode?.id]);
 function startAudio(el:HTMLAudioElement,itemId:string){
  setError("");setBuffering(true);
  void el.play().catch(()=>{
    if(current.current?.id!==itemId)return;
    setBuffering(false);setPlaying(false);setError("Tap play to try again. You can also open the episode.");
  });
 }
 function open(item:HomepageEpisode){
  if(!allowed||!canPlayEpisode(item))return;
  const el=audio.current;
  if(current.current?.id===item.id&&current.current.audioUrl===item.audioUrl){
    if(item.audioUrl&&el&&el.paused)startAudio(el,item.id);
    else if(!item.audioUrl)setExpanded(true);
    return;
  }
  const previous=current.current;
  if(el){if(previous?.audioUrl&&el.currentTime>0)savePosition(previous.id,el.currentTime);el.pause();el.removeAttribute("src");el.load();}
  current.current=item;tracked.current=null;lastSave.current=0;resume.current=item.audioUrl?savedPosition(item.id):0;
  setEpisode(item);setExpanded(!item.audioUrl);setPlaying(false);setBuffering(false);setPosition(0);setDuration(0);setSpeed(1);setError("");setShareMessage("");setManualUrl("");
  if(item.audioUrl&&el){el.src=item.audioUrl;el.playbackRate=1;el.volume=volume;startAudio(el,item.id);}
 }
 function toggle(){const el=audio.current,item=current.current;if(!el||!item?.audioUrl)return;if(el.paused)startAudio(el,item.id);else el.pause();}
 function seek(value:number){const el=audio.current;if(!el||!Number.isFinite(el.duration)||el.duration<=0)return;const next=Math.max(0,Math.min(value,el.duration));try{el.currentTime=next;setPosition(next);}catch{/* Some streams are not seekable. */}}
 function skip(seconds:number){const el=audio.current;if(el)seek(el.currentTime+seconds);}
 function onTime(){const el=audio.current,item=current.current;if(!el||!item?.audioUrl)return;setPosition(el.currentTime);if(Math.abs(el.currentTime-lastSave.current)>=10){lastSave.current=el.currentTime;savePosition(item.id,el.currentTime);}}
 function onMetadata(){const el=audio.current,item=current.current;if(!el||!item?.audioUrl||!Number.isFinite(el.duration)||el.duration<=0)return;setDuration(el.duration);if(resume.current>0&&resume.current<el.duration-2){try{el.currentTime=resume.current;}catch{/* Provider may not support seeking. */}}resume.current=0;}
 function onPlaying(){const item=current.current;if(!item?.audioUrl)return;setPlaying(true);setBuffering(false);setError("");if(tracked.current===item.id)return;tracked.current=item.id;
  const metadata={surface:"global_audio_player",source:"native_public_audio"};
  void fetch("/api/reads/analytics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventName:"podcast_play",contentId:item.id,contentType:"podcast",pagePath:window.location.pathname,metadata})}).catch(()=>{});
  void trackEvent({eventName:"reads_podcast_play",eventType:"reads",source:"reads_listen",metadata:{...metadata,contentId:item.id,contentType:"podcast"}});
 }
 async function share(){
  const item=current.current;if(!item)return;
  const url=new URL(item.href,"https://www.sitguru.com").href;
  setShareMessage("");setManualUrl("");
  if(typeof navigator.share==="function"){try{await navigator.share({title:item.title,text:"Listen on SitGuru",url});return;}catch(e){if(e instanceof Error&&e.name==="AbortError")return;}}
  try{await navigator.clipboard.writeText(url);setShareMessage("Link copied!");}catch{setManualUrl(url);setShareMessage("Copy the episode link below.");}
 }
 useEffect(()=>{
  if(!native||!episode||!("mediaSession" in navigator))return;
  const session=navigator.mediaSession;
  if(typeof MediaMetadata!=="undefined")session.metadata=new MediaMetadata({title:episode.title,artist:episode.show,...(episode.image?{artwork:[{src:new URL(episode.image,window.location.origin).href}]}:{})});
  const handlers:Array<[MediaSessionAction,MediaSessionActionHandler]>=[["play",()=>{const el=audio.current;if(el)startAudio(el,episode.id);}],["pause",()=>audio.current?.pause()],["seekbackward",e=>skip(-(e.seekOffset||15))],["seekforward",e=>skip(e.seekOffset||15)],["seekto",e=>{if(typeof e.seekTime==="number")seek(e.seekTime);}]];
  for(const [action,handler] of handlers){try{session.setActionHandler(action,handler);}catch{/* Browser-dependent. */}}
  return()=>{for(const [action] of handlers){try{session.setActionHandler(action,null);}catch{}}session.metadata=null;};
 },[native,episode?.id]);
 const progress=duration>0?Math.min(100,position/duration*100):0;
 const spotify=episode?.player?.startsWith("https://open.spotify.com/");
 const youtubeId=episode?.player?.match(/^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})(?:\?|$)/)?.[1];
 const providerSrc=youtubeId
   ? `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&controls=1`
   : episode?.player;
 const canSeek=duration>0;
 return <Context.Provider value={{episode:allowed?episode:null,open}}>
  {children}
  {/* Always mounted: play() is invoked directly by the customer's click. */}
  <audio ref={audio} preload="none" onTimeUpdate={onTime} onLoadedMetadata={onMetadata} onDurationChange={onMetadata}
    onPlaying={onPlaying} onWaiting={()=>{if(current.current?.audioUrl)setBuffering(true);}}
    onPause={()=>{setPlaying(false);setBuffering(false);const item=current.current;if(item?.audioUrl&&audio.current&&audio.current.currentTime>0)savePosition(item.id,audio.current.currentTime);}}
    onEnded={()=>{setPlaying(false);setBuffering(false);if(current.current)savePosition(current.current.id,0);}}
    onError={()=>{if(current.current?.audioUrl){setBuffering(false);setPlaying(false);setError("This audio could not be loaded. Try again or open episode details.");}}}/>
  {visible&&episode&&<>
   {expanded&&youtubeId&&<style>{`[data-floating-action-stack]{display:none}`}</style>}
   <style>{`@keyframes sg-podcast-title-scroll{0%,20%{transform:translateX(0)}80%,100%{transform:translateX(var(--sg-title-shift,0px))}} .sg-podcast-marquee{animation:sg-podcast-title-scroll 7s ease-in-out infinite alternate;} @media(prefers-reduced-motion:reduce){.sg-podcast-marquee{animation:none;}}`}</style>
   <div aria-hidden="true" style={{height:height||64}}/>
   <aside data-video-expanded={Boolean(expanded&&youtubeId)} ref={bar} aria-label="SitGuru podcast player" className={"fixed left-0 right-0 z-[60] border-t border-[#DDD6FE] bg-[#FAF8FF] shadow-[0_-4px_20px_rgba(76,29,149,.12)] "+(dock?"bottom-[calc(6rem+env(safe-area-inset-bottom,0px)+var(--sg-chrome-bottom,0px))] md:bottom-0":"bottom-[var(--sg-chrome-bottom,0px)] md:bottom-0")} style={{paddingBottom:dock?undefined:"env(safe-area-inset-bottom,0px)"}}>
    {native&&<div className="relative h-3"><div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-violet-200"><div className="h-full bg-[#7C3AED]" style={{width:progress+"%"}}/></div><input aria-label="Seek through episode" aria-valuetext={clock(position)+" of "+clock(duration)} type="range" min={0} max={duration||1} step={0.1} value={Math.min(position,duration||1)} disabled={!canSeek} onChange={e=>seek(Number(e.target.value))} className="absolute inset-x-0 top-0 h-3 w-full cursor-pointer opacity-0 focus-visible:opacity-100"/></div>}
    <div className="mx-auto flex min-h-[52px] max-w-7xl items-center gap-2 px-3 pb-1 sm:gap-3 sm:px-6">
     <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-100 text-violet-800">
      {episode.image?
       // eslint-disable-next-line @next/next/no-img-element
       <img src={episode.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer"/>:<Headphones className="h-5 w-5"/>}
     </span>
     <button type="button" onClick={()=>setExpanded(x=>!x)} aria-expanded={expanded} className="min-w-0 flex-1 text-left">
      <span className="block text-[13px] font-extrabold leading-4 !text-[#0F2744]"><MarqueeTitle title={episode.title}/></span>
      <span className="block truncate text-[11px] leading-4 !text-slate-600">{episode.show}{native?" · "+clock(position)+" / "+(duration?clock(duration):"--:--"):" · Provider playback"}</span>
     </button>
     {native?<><button type="button" className={control} aria-label="Rewind 15 seconds" disabled={!canSeek} onClick={()=>skip(-15)}><span className="relative"><RotateCcw className="h-5 w-5"/><span className="absolute inset-0 grid place-items-center text-[7px] font-bold">15</span></span></button>
       <button type="button" onClick={toggle} aria-label={playing?"Pause episode":"Play episode"} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#7C3AED] !text-white">{buffering?<LoaderCircle className="h-5 w-5 animate-spin"/>:playing?<Pause className="h-5 w-5 fill-current"/>:<Play className="h-5 w-5 fill-current"/>}</button>
       <button type="button" className={control+" hidden sm:grid"} aria-label="Skip forward 15 seconds" disabled={!canSeek} onClick={()=>skip(15)}><RotateCw className="h-5 w-5"/></button></>:<button type="button" aria-label={expanded?"Minimize provider player":"Open provider controls"} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#7C3AED] !text-white" onClick={()=>setExpanded(v=>!v)}>{expanded?<ChevronDown className="h-5 w-5"/>:<ChevronUp className="h-5 w-5"/>}</button>}
     <button type="button" className={control+" hidden sm:grid"} aria-label="Share episode" onClick={share}><Share2 className="h-4 w-4"/></button>
     <button type="button" className={control} aria-label="Close and stop podcast" onClick={stop}><X className="h-5 w-5"/></button>
    </div>
    {error&&<div role="alert" className="mx-auto max-w-7xl px-3 pb-2 text-xs text-red-700">{error} <Link href={episode.href} className="font-bold underline">Episode details</Link></div>}
    {/* Keep embed mounted on minimization to preserve provider playback. */}
    <div className={expanded?"mx-auto max-h-[45dvh] max-w-3xl overflow-y-auto border-t border-violet-100 p-3":"h-0 overflow-hidden"} inert={!expanded}>
     {!native&&youtubeId&&<div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
       <span>If playback pauses, tap Play in the video.</span>
       <a className="font-bold text-violet-800 underline" href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
     </div>}
     {!native&&youtubeId&&<YouTubeSoundPlayer key={episode.id} id={youtubeId} title={episode.title} autoPlay/>}
     {!native&&!youtubeId&&providerSrc&&<iframe key={episode.id} title={episode.title+" provider playback controls"} src={providerSrc} className={"block w-full rounded-xl border-0 "+(spotify?"h-[152px]":youtubeId?"aspect-video max-h-[240px]":"h-[180px]")} allow={youtubeId?"autoplay; encrypted-media; fullscreen; picture-in-picture":"encrypted-media; fullscreen; picture-in-picture"} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
     {native&&<div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#0F2744]"><label>Speed <select value={speed} onChange={e=>{const v=Number(e.target.value);if(audio.current)audio.current.playbackRate=v;setSpeed(v);}} className="rounded-lg border border-violet-200 bg-white p-2">{[.75,1,1.25,1.5,1.75,2].map(v=><option key={v} value={v}>{v}×</option>)}</select></label><label className="flex items-center gap-2">Volume <input aria-label="Volume" type="range" min={0} max={1} step={.05} value={volume} onChange={e=>{const v=Number(e.target.value);if(audio.current)audio.current.volume=v;setVolume(v);}} className="w-24 accent-violet-700"/></label></div>}
     <h2 className="mt-2 text-sm font-extrabold !text-[#0F2744]">{episode.title}</h2>
     {episode.summary&&<p className="mt-1 text-xs leading-5 text-slate-700">{episode.summary}</p>}
     <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full bg-[#7C3AED] px-3 py-2 text-xs font-bold !text-white"><Share2 className="h-4 w-4"/>Share episode</button><Link href={episode.href} className="rounded-full border border-violet-300 bg-white px-3 py-2 text-xs font-bold !text-violet-800">View episode on Reads &amp; Listens →</Link></div>
     {shareMessage&&<p role="status" className="mt-2 text-xs text-violet-800">{shareMessage}</p>}
     {manualUrl&&<input readOnly aria-label="Copy episode link" value={manualUrl} onFocus={e=>e.currentTarget.select()} className="mt-2 w-full rounded-lg border p-2 text-xs"/>}
    </div>
   </aside>
  </>}
 </Context.Provider>;
}
