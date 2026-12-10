"use client";
import {useRef,type ReactNode} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
export default function ReadingShelf({title,children}:{title:string;children:ReactNode[]}){
 const rail=useRef<HTMLDivElement>(null);
 function move(n:number){const el=rail.current;if(el)el.scrollBy({left:n*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
 return <section className="min-w-0 space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="border-l-4 border-violet-500 pl-3 text-xl font-black !text-[#201a2d] sm:text-2xl">{title}</h2>{children.length>1&&<div className="flex gap-2">{[-1,1].map(n=><button key={n} type="button" aria-label={n<0?"Previous titles":"Next titles"} onClick={()=>move(n)} className="grid h-10 w-10 place-items-center rounded-full border border-violet-200 bg-white !text-violet-800 hover:bg-violet-100">{n<0?<ChevronLeft className="h-5 w-5"/>:<ChevronRight className="h-5 w-5"/>}</button>)}</div>}</div>
  <div ref={rail} data-reads-scroll-rail role="region" tabIndex={0} aria-label={title} className="flex min-w-0 max-w-full snap-x snap-mandatory gap-3 overflow-x-auto pb-3 focus-visible:outline focus-visible:outline-violet-500">{children.map((child,i)=><div key={i} className="w-[72%] max-w-[250px] shrink-0 snap-start sm:w-[calc((100%_-_1.5rem)/3)] lg:w-[calc((100%_-_3rem)/5)]">{child}</div>)}</div>
 </section>;
}
