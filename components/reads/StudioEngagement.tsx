"use client";
import {useState,useTransition} from "react";
import {usePathname,useRouter} from "next/navigation";
import Link from "next/link";
import {Heart,UserRoundPlus,Check} from "lucide-react";
import {setCreatorSubscribed,setEpisodeLiked} from "@/app/reads/studio-actions";

export default function StudioEngagement({kind,id,initial,theme="dark"}:{kind:"like"|"subscribe";id:string;initial:{count:number|null;active:boolean};theme?:"dark"|"light"}){
 const [state,setState]=useState(initial);
 const [pending,startTransition]=useTransition();
 const [message,setMessage]=useState("");
 const [login,setLogin]=useState(false);
 const path=usePathname()||"/reads";
 const router=useRouter();
 const initialKey=JSON.stringify([id,kind,initial.count,initial.active]);
 const [previousKey,setPreviousKey]=useState(initialKey);
 if(previousKey!==initialKey){setPreviousKey(initialKey);setState(initial);}
 const label=kind==="like"?(state.active?"Unlike episode":"Like episode"):(state.active?"Subscribed":"Subscribe free");
 const Icon=kind==="like"?Heart:state.active?Check:UserRoundPlus;
 const light=theme==="light";
 const cls=kind==="like"?"inline-flex min-h-8 items-center gap-1.5 rounded-full px-2 text-xs font-semibold !text-rose-200 hover:bg-rose-400/15":"inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold !text-white "+(light?"bg-violet-700 hover:bg-violet-800":"bg-[#c83d50] hover:bg-[#aa3044]");
 return <div className={kind==="like"?"min-w-0":"flex min-w-0 flex-wrap items-center gap-2"}>
  <button type="button" aria-label={label+(state.count===null?"":", "+state.count+(kind==="like"?" likes":" subscribers"))} aria-pressed={state.active} disabled={pending} className={cls+" focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300 disabled:opacity-60"} onClick={()=>startTransition(async()=>{setMessage("");setLogin(false);try{const result=kind==="like"?await setEpisodeLiked(id,!state.active):await setCreatorSubscribed(id,!state.active);if(result.ok){setState(result.state);router.refresh();}else if(result.reason==="login"){setLogin(true);setMessage("Sign in to "+(kind==="like"?"like episodes.":"subscribe free."));}else setMessage("Couldn't update. Please try again.");}catch{setMessage("Couldn't update. Please try again.");}})}>
   <Icon aria-hidden="true" className={"h-4 w-4 "+(kind==="like"&&state.active?"fill-current":"")}/>{kind==="like"?(state.count===null?"Like":state.count.toLocaleString()):label}
  </button>
  {kind==="subscribe"&&<span className={"text-xs "+(light?"!text-slate-700":"!text-slate-300")}>{state.count===null?"Subscriber count unavailable":state.count.toLocaleString()+" "+(state.count===1?"subscriber":"subscribers")}</span>}
  {message&&<p role="status" className={"w-full text-xs "+(light?"!text-slate-700":"!text-slate-200")}>{message} {login&&<Link className={"font-bold underline "+(light?"!text-violet-700":"!text-violet-300")} href={"/login?next="+encodeURIComponent(path)}>Sign in</Link>}</p>}
 </div>;
}
