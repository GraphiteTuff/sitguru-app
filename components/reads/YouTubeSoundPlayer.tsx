"use client";
import EpisodeTitleTicker from "./EpisodeTitleTicker";
import {setVideoAudioSession} from "@/lib/media/ambient-audio-session";
import {useEffect,useRef,useState} from "react";

type Player={getPlayerState():number;unMute():void;getVolume():number;setVolume(volume:number):void;playVideo():void;destroy():void};
type YouTubeWindow=Window & {YT?:{Player?:new (frame:HTMLIFrameElement,options:object)=>Player}};
export default function YouTubeSoundPlayer({id,title,autoPlay=false,showTitle=true,onPlaybackStart}:{id:string;title:string;autoPlay?:boolean;showTitle?:boolean;onPlaybackStart?:()=>void}){
 const playbackStart=useRef(onPlaybackStart);
 useEffect(()=>{playbackStart.current=onPlaybackStart;},[onPlaybackStart]);
 const owner=useRef(Symbol("podcast video"));
 const host=useRef<HTMLDivElement>(null);
 const player=useRef<Player|null>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const key=owner.current;
  const root=host.current;
  if(!root)return;
  const frame=document.createElement("iframe");
  const params=new URLSearchParams({playsinline:"1",controls:"1",enablejsapi:"1",origin:window.location.origin,autoplay:autoPlay?"1":"0"});
  frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?"+params;
  frame.title=title;frame.allow="autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.className="absolute inset-0 h-full w-full border-0";
  root.replaceChildren(frame);
  const api="https://www.youtube.com/iframe_api";
  if(!document.querySelector('script[src="'+api+'"]')){
   const script=document.createElement("script");script.src=api;script.async=true;document.head.appendChild(script);
  }
  let active=true;
  function started(){setVideoAudioSession(key,true);playbackStart.current?.();}
  const timer=window.setInterval(()=>{
   const Constructor=(window as YouTubeWindow).YT?.Player;
   if(!Constructor)return;
   clearInterval(timer);
   player.current=new Constructor(frame,{events:{onReady:({target}:{target:Player})=>{if(!active)return;setReady(true);if(target.getPlayerState()===1)started();},
    onStateChange:({data}:{data:number})=>{
     if(!active)return;
     if(data===1)started();
     if(data===0||data===2)setVideoAudioSession(key,false);
    },
    onError:()=>{if(active)setVideoAudioSession(key,false);}}});
  },150);
  const timeout=window.setTimeout(()=>clearInterval(timer),15000);
  return ()=>{active=false;setVideoAudioSession(key,false);clearTimeout(timeout);clearInterval(timer);player.current?.destroy();player.current=null;root.replaceChildren();setReady(false);};
 },[id,title,autoPlay]);
 return <div data-sitguru-video>{showTitle&&<div className="mb-2 text-sm font-bold"><EpisodeTitleTicker title={title}/></div>}<div ref={host} className="relative aspect-video w-full overflow-hidden rounded-xl bg-black"/>
 {ready&&<button type="button" className="my-2 rounded-full bg-violet-700 px-4 py-2 text-sm font-bold !text-white" onClick={()=>{
  const p=player.current;if(!p)return;setVideoAudioSession(owner.current,true);p.unMute();if(p.getVolume()===0)p.setVolume(100);p.playVideo();
 }}>Play with sound</button>}</div>;
}
