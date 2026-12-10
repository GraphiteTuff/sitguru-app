"use client";
import {useState,useTransition} from "react";
import {usePathname,useRouter} from "next/navigation";
import Link from "next/link";
import {Bookmark,Heart,Bell,Check} from "lucide-react";
import {setReadingEngagement} from "@/app/reads/reading-actions";
import type {ReadingFormat,ReadingKind,ReadingState,ReadingStates} from "@/lib/reads/reading-engagement";
const canFollow=(format:ReadingFormat)=>["magazine","author","expert"].includes(format);
const unknown:ReadingState={count:null,active:false};
export default function ReadingEngagement({format,slug,initial,dark=false}:{format:ReadingFormat;slug:string;initial?:ReadingStates;dark?:boolean}){
 const [states,setStates]=useState<ReadingStates>(initial||{like:unknown,save:unknown,follow:canFollow(format)?unknown:null});
 const [pending,startTransition]=useTransition();const [message,setMessage]=useState("");const [login,setLogin]=useState(false);
 const router=useRouter(),path=usePathname()||"/reads";
 const initialKey=JSON.stringify([format,slug,initial]);
 const [previousKey,setPreviousKey]=useState(initialKey);
 if(previousKey!==initialKey){setPreviousKey(initialKey);setStates(initial||{like:unknown,save:unknown,follow:canFollow(format)?unknown:null});}
 const actions:ReadingKind[]=canFollow(format)?["like","save","follow"]:["like","save"];
 function toggle(kind:ReadingKind){
  const current=states[kind];if(!current||pending)return;
  startTransition(async()=>{setMessage("");setLogin(false);try{
   const result=await setReadingEngagement(format,slug,kind,!current.active);
   if(result.ok){setStates(old=>({...old,[kind]:result.state}));router.refresh();}
   else if(result.reason==="login"){setLogin(true);setMessage("Sign in to save content and support your favorites.");}
   else setMessage("Could not update. Please try again.");
  }catch{setMessage("Could not update. Please try again.");}});
 }
 return <div className="min-w-0 space-y-2">
  <div className="flex min-w-0 flex-wrap gap-1.5">
   {actions.map(kind=>{const state=states[kind]||unknown;const Icon=kind==="like"?Heart:kind==="save"?Bookmark:state.active?Check:Bell;const label=kind==="like"?(state.active?"Unlike":"Like"):kind==="save"?(state.active?"Saved":format==="video"?"Watch later":"Save"):(state.active?"Following":format==="magazine"?"Follow publication":"Follow");const count=kind!=="save"&&state.count!==null?state.count.toLocaleString():null;
    const tone=dark?(state.active?"border-violet-400 bg-violet-900/50 !text-violet-100":"border-white/25 !text-white hover:bg-white/10"):(state.active?"border-violet-300 bg-violet-100 !text-violet-900":"border-slate-200 bg-white !text-slate-700 hover:border-violet-400");
    return <button key={kind} type="button" aria-pressed={state.active} aria-label={label+(count!==null?", "+count+(kind==="like"?" likes":" followers"):"")} disabled={pending} onClick={()=>toggle(kind)} className={"inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 disabled:opacity-60 "+tone}><Icon aria-hidden="true" className={"h-4 w-4 shrink-0 "+(state.active&&kind!=="follow"?"fill-current":"")}/><span>{kind==="like"&&count!==null?count:label}{kind==="follow"&&count!==null?" · "+count:""}</span></button>;
   })}
  </div>
  {message&&<p role="status" className={"text-xs "+(dark?"!text-slate-200":"!text-slate-700")}>{message} {login&&<Link className={"font-bold underline "+(dark?"!text-violet-200":"!text-violet-700")} href={"/login?next="+encodeURIComponent(path)}>Sign in</Link>}</p>}
 </div>;
}
